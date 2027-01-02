package org.poweruptime.backend.monitor.checker

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.io.TempDir
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.core.createTestSslContext
import org.poweruptime.backend.core.readTestLine
import org.poweruptime.backend.core.startTestTls
import org.poweruptime.backend.core.withTestServer
import org.poweruptime.backend.core.writeTest
import org.poweruptime.backend.features.monitor.checkers.http.HttpHeader
import org.poweruptime.backend.features.monitor.checkers.websocket.WebSocketMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.websocket.WebSocketMonitorDataRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import java.net.Socket
import java.nio.file.Path
import java.security.MessageDigest
import java.util.Base64

class WebSocketMonitorCheckerTest {
    private fun check(url: String, ignoreTLS: Boolean = false, headers: List<HttpHeader> = emptyList()) =
        WebSocketMonitorChecker().execute(
            ModelFactory.getTestMonitor(MonitorType.WEBSOCKET),
            WebSocketMonitorDataRecord(url, headers, ignoreTLS),
        )

    /** Accepts the connection if the header `X-Token` is right */
    private fun serve(socket: Socket) {
        val headers = generateSequence { socket.readTestLine().takeIf { it.isNotEmpty() } }
            .drop(1)
            .associate { it.substringBefore(':').lowercase() to it.substringAfter(':').trim() }
        if (headers["x-token"] != "abc") {
            return socket.writeTestHead("HTTP/1.1 401 Unauthorized", "Content-Length: 0")
        }
        val key = headers["sec-websocket-key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
        val accept = Base64.getEncoder().encodeToString(MessageDigest.getInstance("SHA-1").digest(key.toByteArray()))
        socket.writeTestHead(
            "HTTP/1.1 101 Switching Protocols",
            "Upgrade: websocket",
            "Connection: Upgrade",
            "Sec-WebSocket-Accept: $accept",
        )
        // Until the client closes it
        while (socket.getInputStream().read() != -1) Unit
    }

    private val token = listOf(HttpHeader("X-Token", "abc"))

    @Test
    fun `connection works`(): Unit = withTestServer(::serve) { port ->
        check("ws://127.0.0.1:$port/chat", headers = token).let {
            assertThat(it.isUp).describedAs("${it.title} ${it.message}").isTrue()
        }
    }

    @Test
    fun `refused handshake fails`(): Unit = withTestServer(::serve) { port ->
        check("ws://127.0.0.1:$port").let {
            assertThat(it.title).isEqualTo("No WebSocket")
            assertThat(it.message).isEqualTo("The server answered with status code 401")
        }
    }

    @Test
    fun `missing server fails`() {
        val port = withTestServer({}) { it }
        check("ws://127.0.0.1:$port").let {
            assertThat(it.isUp).isFalse()
            assertThat(it.message).isNotBlank()
        }
    }

    @Test
    fun `certificates are checked`(@TempDir directory: Path) {
        val context = createTestSslContext(directory)
        fun connect(ignoreTLS: Boolean) = withTestServer({ serve(it.startTestTls(context)) }) { port ->
            // Not the name in the certificate
            check("wss://127.0.0.1:$port", ignoreTLS, token)
        }
        assertThat(connect(ignoreTLS = false).title).isEqualTo("TLS error")
        assertThat(connect(ignoreTLS = true).title).isEqualTo("Connection established")
    }

    private fun Socket.writeTestHead(vararg lines: String) = writeTest(lines.joinToString("") { "$it\r\n" } + "\r\n")
}
