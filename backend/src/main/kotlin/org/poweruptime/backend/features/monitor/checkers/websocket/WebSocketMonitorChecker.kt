package org.poweruptime.backend.features.monitor.checkers.websocket

import org.poweruptime.backend.features.monitor.checkers.CHECK_TIMEOUT_MS
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorChecker
import org.poweruptime.backend.features.monitor.checkers.MonitoringResultHandler
import org.poweruptime.backend.features.monitor.checkers.explainFailures
import org.poweruptime.backend.features.monitor.checkers.ssl.createSslContext
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import java.net.ConnectException
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpTimeoutException
import java.net.http.WebSocket
import java.net.http.WebSocketHandshakeException
import java.time.Duration
import java.util.concurrent.ExecutionException
import java.util.concurrent.TimeUnit
import java.util.concurrent.TimeoutException

/** Opens a WebSocket and closes it again */
class WebSocketMonitorChecker : MonitorChecker(MonitorType.WEBSOCKET) {
    private val timeout = Duration.ofMillis(CHECK_TIMEOUT_MS.toLong())

    override fun execute(monitor: MonitorRecord, data: MonitorData): CheckResultDto {
        data as WebSocketMonitorDataRecord

        val result = MonitoringResultHandler()
        val client = HttpClient
            .newBuilder()
            .connectTimeout(timeout)
            .sslContext(createSslContext(data.ignoreTLS))
            .build()

        return result.explainFailures {
            try {
                val builder = client.newWebSocketBuilder().connectTimeout(timeout)
                data.headers.forEach { builder.header(it.name, it.value) }
                val webSocket = builder
                    .buildAsync(URI(data.url), object : WebSocket.Listener {})
                    .get(CHECK_TIMEOUT_MS * 2L, TimeUnit.MILLISECONDS)

                result.success("Connection established").also {
                    runCatching {
                        webSocket.sendClose(WebSocket.NORMAL_CLOSURE, "").get(1, TimeUnit.SECONDS)
                    }
                    webSocket.abort()
                }
            } catch (_: TimeoutException) {
                result.error("Timed out")
            } catch (e: ExecutionException) {
                when (val cause = e.cause) {
                    is WebSocketHandshakeException -> result.error(
                        "No WebSocket",
                        "The server answered with status code ${cause.response.statusCode()}",
                    )

                    is HttpTimeoutException -> result.error("Timed out", cause.message)

                    // Java hides unknown hosts in it, without a message
                    is ConnectException -> throw cause.takeIf { it.message != null } ?: ConnectException(
                        "Could not connect to ${URI(data.url).authority}",
                    )

                    else -> throw cause ?: e
                }
            } finally {
                client.shutdownNow()
            }
        }
    }
}
