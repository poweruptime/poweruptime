package org.poweruptime.backend.notification

import com.sun.net.httpserver.HttpServer
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.poweruptime.backend.configuration.HttpClientConfiguration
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
import java.net.URI
import java.util.HexFormat
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

class WebhookSenderTest {
    private data class Received(val uri: URI, val headers: Map<String, List<String>>, val body: String) {
        fun header(name: String) = headers.entries.find { it.key.equals(name, ignoreCase = true) }?.value?.single()
    }

    private val received = mutableListOf<Received>()
    private var status = 200
    private val server = HttpServer.create(InetSocketAddress("localhost", 0), 0).apply {
        createContext("/") { exchange ->
            exchange.use {
                received += Received(it.requestURI, it.requestHeaders.toMap(), it.requestBody.reader().readText())
                it.responseHeaders["Location"] = "/elsewhere"
                it.sendResponseHeaders(status, -1)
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

    @Test
    fun `reports an error of the receiver`() {
        status = 500

        assertThat(send()).contains("500")
    }

    @Test
    fun `does not follow redirects`() {
        status = 307

        assertThat(send()).isEqualTo("Unexpected status 307")
        assertThat(received).hasSize(1)
    }

    @Test
    fun `reports an address that can't be reached`() {
        server.stop(0)

        assertThat(send()).isNotBlank()
    }
}
