package org.poweruptime.backend.monitor.checker

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.io.TempDir
import org.mockito.Mockito.mock
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.core.createTestSslContext
import org.poweruptime.backend.core.readTestLine
import org.poweruptime.backend.core.startTestTls
import org.poweruptime.backend.core.withTestServer
import org.poweruptime.backend.core.writeTest
import org.poweruptime.backend.features.monitor.checkers.smtp.SmtpMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.smtp.SmtpMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.smtp.SmtpMonitorDataSecurity
import org.poweruptime.backend.features.monitor.model.MonitorType
import org.poweruptime.backend.features.team.service.TeamSettingService
import java.net.Socket
import java.nio.file.Path
import java.time.ZoneId
import javax.net.ssl.SSLContext

class SmtpMonitorCheckerTest {
    private val checker = SmtpMonitorChecker(mock(TeamSettingService::class.java) { ZoneId.of("UTC") })

    private fun check(
        port: Int,
        security: SmtpMonitorDataSecurity = SmtpMonitorDataSecurity.NONE,
        ignoreTLS: Boolean = false,
        validDaysLeft: Long? = null,
    ) = checker.execute(
        ModelFactory.getTestMonitor(MonitorType.SMTP),
        SmtpMonitorDataRecord("localhost", port, security, ignoreTLS, validDaysLeft),
    )

    /** Answers like a mail server that supports STARTTLS */
    private fun serve(socket: Socket, sslContext: SSLContext?) {
        socket.writeTest("220-mail.example.com\r\n220 ready\r\n")
        var current = socket
        while (true) {
            val command = current.readTestLine()
            when {
                command.isEmpty() -> return

                command.startsWith("EHLO [127.0.0.1]") -> current.writeTest(
                    "250-mail.example.com\r\n" +
                        if (sslContext != null) "250-STARTTLS\r\n250 8BITMIME\r\n" else "250 8BITMIME\r\n",
                )

                command == "STARTTLS" -> {
                    current.writeTest("220 go ahead\r\n")
                    current = current.startTestTls(sslContext!!)
                }

                command == "QUIT" -> return current.writeTest("221 bye\r\n")

                else -> current.writeTest("500 unknown command\r\n")
            }
        }
    }

    @Test
    fun `greeting works`(): Unit = withTestServer({ serve(it, null) }) { port ->
        check(port).let {
            assertThat(it.isUp).describedAs("${it.title} ${it.message}").isTrue()
            assertThat(it.message).isEqualTo("220 mail.example.com\nready")
        }
    }

    @Test
    fun `server that is not ready fails`(): Unit = withTestServer({ it.writeTest("554 go away\r\n") }) { port ->
        check(port).let {
            assertThat(it.isUp).isFalse()
            assertThat(it.title).isEqualTo("Mail server not ready")
            assertThat(it.message).isEqualTo("554 go away")
        }
        withTestServer({ it.writeTest("221 closing\r\n") }) { other ->
            assertThat(check(other).title).isEqualTo("Mail server not ready")
        }
    }

    @Test
    fun `other servers fail`() {
        withTestServer({ it.writeTest("HTTP/1.1 400 Bad Request\r\n") }) { port ->
            assertThat(check(port).message).startsWith("The answer is not from a mail server")
        }
        withTestServer({ it.writeTest("550-rejected\r\n220 ready\r\n") }) { port ->
            assertThat(check(port).isUp).isFalse()
        }
        withTestServer({}) { port -> assertThat(check(port).title).isEqualTo("Connection error") }
    }

    @Test
    fun `missing STARTTLS fails`(): Unit = withTestServer({ serve(it, null) }) { port ->
        assertThat(check(port, SmtpMonitorDataSecurity.STARTTLS).title).isEqualTo("STARTTLS not supported")
    }

    @Test
    fun `certificates are checked`(@TempDir directory: Path) {
        val context = createTestSslContext(directory, validDays = 60)
        fun starttls(ignoreTLS: Boolean, days: Long? = null) = withTestServer({ serve(it, context) }) { port ->
            check(port, SmtpMonitorDataSecurity.STARTTLS, ignoreTLS, days)
        }

        assertThat(starttls(ignoreTLS = false).title).isEqualTo("TLS error")
        assertThat(starttls(ignoreTLS = true).title).isEqualTo("Mail server ready")
        assertThat(starttls(ignoreTLS = true, days = 30).isUp).isTrue()
        assertThat(starttls(ignoreTLS = true, days = 70).title).isEqualTo("Certificate valid, but expiry check failed")
    }

    @Test
    fun `encryption from the start works`(@TempDir directory: Path) {
        val context = createTestSslContext(directory)
        withTestServer({ serve(it.startTestTls(context), null) }) { port ->
            assertThat(check(port, SmtpMonitorDataSecurity.TLS, ignoreTLS = true).title).isEqualTo("Mail server ready")
        }
    }
}
