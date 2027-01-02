package org.poweruptime.backend.features.monitor.checkers.redis

import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorChecker
import org.poweruptime.backend.features.monitor.checkers.MonitoringResultHandler
import org.poweruptime.backend.features.monitor.checkers.ServerConversation
import org.poweruptime.backend.features.monitor.checkers.explainFailures
import org.poweruptime.backend.features.monitor.checkers.ssl.createSslContext
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorType

/** Also for everything that speaks the same protocol, such as Valkey or KeyDB */
class RedisMonitorChecker : MonitorChecker(MonitorType.REDIS) {
    override fun execute(monitor: MonitorRecord, data: MonitorData): CheckResultDto {
        data as RedisMonitorDataRecord

        val result = MonitoringResultHandler()
        return result.explainFailures {
            ServerConversation(data.host, data.port).use { server ->
                if (data.tls) server.startTls(createSslContext(data.ignoreTLS), verifyHost = !data.ignoreTLS)

                if (data.password != null) {
                    val answer = server.send(listOfNotNull("AUTH", data.username, data.password))
                    if (answer != "+OK") return@use result.error("Sign-in failed", answer.removePrefix("-"))
                }

                val answer = server.send(listOf("PING"))
                when {
                    answer == "+PONG" -> result.success("Ping successful")
                    answer.startsWith("-NOAUTH") -> result.error("Sign-in required", answer.removePrefix("-"))
                    else -> result.error("Not ready", answer.removePrefix("-"))
                }
            }
        }
    }

    /** As an array of texts with their lengths, so that they may contain anything */
    private fun ServerConversation.send(command: List<String>): String {
        val request = command.joinToString("", prefix = "*${command.size}\r\n") {
            "$${it.toByteArray().size}\r\n$it\r\n"
        }
        write(request.toByteArray())
        return readLine()
    }
}
