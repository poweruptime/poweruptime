package org.poweruptime.backend.features.monitor.checkers.smtp

import io.github.oshai.kotlinlogging.KotlinLogging
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorChecker
import org.poweruptime.backend.features.monitor.checkers.MonitoringResultHandler
import org.poweruptime.backend.features.monitor.checkers.ServerConversation
import org.poweruptime.backend.features.monitor.checkers.explainFailures
import org.poweruptime.backend.features.monitor.checkers.ssl.checkExpiry
import org.poweruptime.backend.features.monitor.checkers.ssl.createDateTolerantSslContext
import org.poweruptime.backend.features.monitor.checkers.ssl.createSslContext
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import org.poweruptime.backend.features.team.service.TeamSettingService
import java.io.IOException
import java.net.Inet6Address
import java.security.cert.X509Certificate

/** Many servers let clients wait for some seconds to get rid of spammers */
private const val TIMEOUT_MS = 10_000
private const val MAX_REPLY_LINES = 100

/** Greets a mail server like another server would, without sending a mail */
class SmtpMonitorChecker(private val teamSettingService: TeamSettingService) : MonitorChecker(MonitorType.SMTP) {
    override fun execute(monitor: MonitorRecord, data: MonitorData): CheckResultDto {
        data as SmtpMonitorDataRecord

        val result = MonitoringResultHandler()
        return result.explainFailures {
            ServerConversation(data.host, data.port, TIMEOUT_MS).use { it.greet(monitor, data, result) }
        }
    }

    private fun ServerConversation.greet(
        monitor: MonitorRecord,
        data: SmtpMonitorDataRecord,
        result: MonitoringResultHandler,
    ): CheckResultDto {
        var certificates: List<X509Certificate>? = null
        if (data.security == SmtpMonitorDataSecurity.TLS) certificates = startTls(data)

        val greeting = readReply()
        if (greeting.code != READY) return result.error("Mail server not ready", greeting.text)

        var hello = sendHello()
        if (hello.code != OK) return result.error("Mail server refused the greeting", hello.text)

        if (data.security == SmtpMonitorDataSecurity.STARTTLS) {
            if (hello.lines.none { it.equals("STARTTLS", ignoreCase = true) }) {
                return result.error("STARTTLS not supported", hello.text)
            }
            val reply = send("STARTTLS")
            if (reply.code != READY) return result.error("STARTTLS failed", reply.text)

            certificates = startTls(data)
            hello = sendHello()
            if (hello.code != OK) return result.error("Mail server refused the greeting", hello.text)
        }

        try {
            send("QUIT")
        } catch (e: IOException) {
            logger.debug(e) { "${data.host} didn't say goodbye" }
        }

        // Certificates that are accepted anyway only need a check if it was asked for
        if (certificates != null && (!data.ignoreTLS || data.certificateValidDaysLeft != null)) {
            val timeZone = teamSettingService.getTimeZone(monitor.teamId)
            val expiry = result.checkExpiry(certificates, data.certificateValidDaysLeft, timeZone)
            if (!expiry.isUp) return expiry
        }
        return result.success("Mail server ready", greeting.text)
    }

    private fun ServerConversation.startTls(data: SmtpMonitorDataRecord) = startTls(
        if (data.ignoreTLS) createSslContext(ignoreTLS = true) else createDateTolerantSslContext(),
        verifyHost = !data.ignoreTLS,
    )

    private fun ServerConversation.sendHello(): Reply {
        val address = localAddress.hostAddress
        // The name of the interface is not part of the address
        val name = if (localAddress is Inet6Address) "IPv6:${address.substringBefore('%')}" else address
        return send("EHLO [$name]")
    }

    private fun ServerConversation.send(command: String): Reply {
        write("$command\r\n".toByteArray())
        return readReply()
    }

    /** All lines but the last one have a `-` after the code, e.g. `250-PIPELINING`, `250 STARTTLS` */
    private fun ServerConversation.readReply(): Reply {
        val lines = mutableListOf<String>()
        do {
            val line = readLine()
            lines += line
            val isSameCode = line.take(CODE_LENGTH) == lines.first().take(CODE_LENGTH)
            if (lines.size > MAX_REPLY_LINES || !replyRegex.matches(line) || !isSameCode) {
                throw IOException("The answer is not from a mail server: '$line'")
            }
        } while (line.getOrNull(CODE_LENGTH) == '-')
        return Reply(lines.last().take(CODE_LENGTH).toInt(), lines.map { it.drop(CODE_LENGTH + 1) })
    }

    private class Reply(val code: Int, val lines: List<String>) {
        val text get() = "$code ${lines.joinToString("\n")}"
    }

    companion object {
        private val logger = KotlinLogging.logger {}
        private const val CODE_LENGTH = 3
        private const val READY = 220
        private const val OK = 250
        private val replyRegex = Regex("""^\d{3}([ -].*)?$""")
    }
}
