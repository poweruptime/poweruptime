package org.poweruptime.backend.notification

import com.sun.net.httpserver.HttpServer
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertTimeoutPreemptively
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.ValueSource
import org.poweruptime.backend.configuration.HttpClientConfiguration
import org.poweruptime.backend.configuration.buildWebhookRestClient
import org.poweruptime.backend.configuration.puObjectMapper
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.features.HostService
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.notification.WEBHOOK_SIGNATURE_HEADER
import org.poweruptime.backend.features.notification.WEBHOOK_TIMESTAMP_HEADER
import org.poweruptime.backend.features.notification.WebhookPayload
import org.poweruptime.backend.features.notification.WebhookSender
import org.poweruptime.backend.features.notification.core.NotificationMethodType
import org.poweruptime.backend.features.notification.dto.NotificationTemplate
import org.poweruptime.backend.features.notification.model.SubNotificationJoinMethodNotificationCheckResultAndMonitorRecord
import org.poweruptime.backend.features.notification.notificationMethods.webhook.WebhookNotificationMethodDataRecord
import java.net.InetSocketAddress
import java.net.ServerSocket
import java.net.URI
import java.time.Duration
import java.util.HexFormat
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec
import kotlin.concurrent.thread

class WebhookSenderTest {
    private data class Received(val uri: URI, val headers: Map<String, List<String>>, val body: String) {
        fun header(name: String) = headers.entries.find { it.key.equals(name, ignoreCase = true) }?.value?.single()
    }

    private val received = mutableListOf<Received>()
    private var status = 200
    private var isEndless = false
    private val server = HttpServer.create(InetSocketAddress("localhost", 0), 0).apply {
        createContext("/") { exchange ->
            exchange.use {
                received += Received(it.requestURI, it.requestHeaders.toMap(), it.requestBody.reader().readText())
                it.responseHeaders["Location"] = "/elsewhere"
                it.responseHeaders["Set-Cookie"] = "session=1"
                val answer = "internal details".toByteArray()
                it.sendResponseHeaders(status, if (isEndless) 0 else answer.size.toLong())
                do it.responseBody.write(answer) while (isEndless)
            }
        }
    }
    private val sender = WebhookSender(HttpClientConfiguration().webhookRestClient(), HostService("status.test.at"))

    private val monitor = ModelFactory.getTestMonitor(name = "Shöp", status = MonitorStatus.DOWN)
    private val checkResult = ModelFactory.getTestCheckResult(monitorId = monitor.id, status = MonitorStatus.DOWN)
    private val subNotification = ModelFactory.getTestSubNotification()
    private val payload: WebhookPayload = sender.buildPayload(
        SubNotificationJoinMethodNotificationCheckResultAndMonitorRecord(
            subNotification = subNotification,
            method = ModelFactory.getTestNotificationMethod(type = NotificationMethodType.WEBHOOK),
            notification = ModelFactory.getTestNotification(status = MonitorStatus.DOWN),
            checkResult = checkResult,
            monitor = monitor,
        ),
        NotificationTemplate(title = "The title", body = "The text"),
    )

    @BeforeEach
    fun start() = server.start()

    @AfterEach
    fun stop() = server.stop(0)

    private fun send(secret: String? = null, headers: List<String>? = null, path: String = "/hook") = sender.send(
        WebhookNotificationMethodDataRecord("http://localhost:${server.address.port}$path", secret, headers),
        payload,
    )

    @Test
    fun `sends what happened as json`() {
        assertThat(send(path = "/hook?team=a%20b&x=1")).isNull()

        val request = received.single()
        assertThat(request.uri.rawQuery).isEqualTo("team=a%20b&x=1")
        assertThat(request.header("Content-Type")).isEqualTo("application/json")
        assertThat(request.header(WEBHOOK_SIGNATURE_HEADER)).isNull()

        val json = puObjectMapper.readTree(request.body)
        assertThat(json.path("version").asInt()).isEqualTo(1)
        assertThat(json.path("id").asString()).isEqualTo(subNotification.publicId)
        assertThat(json.path("sentAt").asString()).isEqualTo(payload.sentAt.toString())
        assertThat(json.path("status").asString()).isEqualTo("DOWN")
        assertThat(json.path("title").asString()).isEqualTo("The title")
        assertThat(json.path("text").asString()).isEqualTo("The text")
        assertThat(json.path("monitor").path("id").asString()).isEqualTo(monitor.publicId)
        assertThat(json.path("monitor").path("name").asString()).isEqualTo("Shöp")
        assertThat(json.path("monitor").path("type").asString()).isEqualTo("DNS")
        assertThat(json.path("checkResult").path("pingMs").asLong()).isEqualTo(1000)
        assertThat(json.path("checkResult").path("url").asString())
            .isEqualTo("https://status.test.at/m/${monitor.publicId}/c/${checkResult.publicId}/logs")
    }

    @Test
    fun `signs the timestamp and the body`() {
        assertThat(send(secret = "geheim")).isNull()

        val request = received.single()
        val timestamp = request.header(WEBHOOK_TIMESTAMP_HEADER)
        val mac = Mac.getInstance("HmacSHA256").apply { init(SecretKeySpec("geheim".toByteArray(), "HmacSHA256")) }
        val signature = HexFormat.of().formatHex(mac.doFinal("$timestamp.${request.body}".toByteArray()))

        assertThat(timestamp).isEqualTo(payload.sentAt.epochSecond.toString())
        assertThat(request.header(WEBHOOK_SIGNATURE_HEADER)).isEqualTo("sha256=$signature")
    }

    @Test
    fun `sends own headers, but not a forged signature`() {
        send(
            secret = "geheim",
            headers = listOf("Authorization: Bearer a:b", "User-Agent:custom", "$WEBHOOK_SIGNATURE_HEADER: forged"),
        )

        val request = received.single()
        assertThat(request.header("Authorization")).isEqualTo("Bearer a:b")
        assertThat(request.header("User-Agent")).isEqualTo("custom")
        assertThat(request.header(WEBHOOK_SIGNATURE_HEADER)).startsWith("sha256=")
    }

    @ParameterizedTest
    @ValueSource(ints = [400, 429, 500, 503])
    fun `reports an error without the answer of the receiver and does not try again`(code: Int) {
        status = code

        assertThat(send(path = "/hook/geheim")).isEqualTo("The receiver answered with status $code")
        assertThat(received).hasSize(1)
    }

    @Test
    fun `does not keep cookies`() {
        send()
        send()

        assertThat(received.map { it.header("Cookie") }).containsExactly(null, null)
    }

    @Test
    fun `does not follow redirects`() {
        status = 307

        assertThat(send()).isEqualTo("The receiver answered with status 307")
        assertThat(received).hasSize(1)
    }

    @Test
    fun `reports an address that can't be reached`() {
        server.stop(0)

        assertThat(send(path = "/hook/geheim")).isEqualTo("The receiver refused the connection")
    }

    @Test
    fun `reports an unknown host without repeating it`() {
        val data = WebhookNotificationMethodDataRecord("http://geheim.invalid/hook", null, null)

        assertThat(sender.send(data, payload)).isEqualTo("The host of the address can't be found")
    }

    @Test
    fun `reports an invalid answer without repeating it`() {
        ServerSocket(0).use { socket ->
            thread {
                socket.accept().use {
                    it.getInputStream().read()
                    it.getOutputStream().write("geheim\r\n\r\n".toByteArray())
                }
            }
            val data = WebhookNotificationMethodDataRecord("http://localhost:${socket.localPort}", null, null)

            assertThat(sender.send(data, payload)).isNotBlank().doesNotContain("geheim")
        }
    }

    @Test
    fun `gives up on an answer that arrives too slowly`() {
        ServerSocket(0).use { socket ->
            thread {
                runCatching {
                    socket.accept().use {
                        it.getOutputStream().write("HTTP/1.1 200 OK\r\n".toByteArray())
                        while (true) {
                            it.getOutputStream().write("X-Slow: 1\r\n".toByteArray())
                            Thread.sleep(100)
                        }
                    }
                }
            }
            val data = WebhookNotificationMethodDataRecord("http://localhost:${socket.localPort}", null, null)
            val impatientSender =
                WebhookSender(buildWebhookRestClient(Duration.ofSeconds(1)), HostService("status.test.at"))

            val error = assertTimeoutPreemptively(Duration.ofSeconds(10)) { impatientSender.send(data, payload) }

            assertThat(error).isEqualTo("The receiver took too long to answer")
        }
    }

    @ParameterizedTest
    @ValueSource(ints = [200, 500])
    fun `does not read an endless answer`(code: Int) {
        status = code
        isEndless = true

        val error = assertTimeoutPreemptively(Duration.ofSeconds(10)) { send() }

        assertThat(error).isEqualTo(if (code == 200) null else "The receiver answered with status 500")
    }

    @Test
    fun `reports an invalid address without repeating it`() {
        assertThat(send(path = "/a b{geheim}")).isNotBlank().doesNotContain("geheim")
        assertThat(received).isEmpty()
    }
}
