package org.poweruptime.backend.features.monitor.checkers.rabbitmq

import com.rabbitmq.client.AMQP
import com.rabbitmq.client.AuthenticationFailureException
import com.rabbitmq.client.ConnectionFactory
import com.rabbitmq.client.ShutdownSignalException
import org.poweruptime.backend.features.monitor.checkers.CHECK_TIMEOUT_MS
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorChecker
import org.poweruptime.backend.features.monitor.checkers.MonitoringResultHandler
import org.poweruptime.backend.features.monitor.checkers.explainFailures
import org.poweruptime.backend.features.monitor.checkers.ssl.createSslContext
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import java.io.IOException
import java.util.concurrent.TimeoutException

/** Signs in to a virtual host and opens a channel */
class RabbitMQMonitorChecker : MonitorChecker(MonitorType.RABBITMQ) {
    override fun execute(monitor: MonitorRecord, data: MonitorData): CheckResultDto {
        data as RabbitMQMonitorDataRecord

        val factory = ConnectionFactory().apply {
            host = data.host
            port = data.port
            virtualHost = data.virtualHost
            username = data.username
            password = data.password.orEmpty()
            connectionTimeout = CHECK_TIMEOUT_MS
            handshakeTimeout = CHECK_TIMEOUT_MS
            channelRpcTimeout = CHECK_TIMEOUT_MS
            isAutomaticRecoveryEnabled = false
            if (data.tls) {
                useSslProtocol(createSslContext(data.ignoreTLS))
                if (!data.ignoreTLS) enableHostnameVerification()
            }
        }

        val result = MonitoringResultHandler()
        return result.explainFailures {
            try {
                val connection = factory.newConnection("poweruptime")
                try {
                    connection.createChannel()
                    result.success("Connection established")
                } finally {
                    connection.abort(CHECK_TIMEOUT_MS)
                }
            } catch (e: AuthenticationFailureException) {
                result.error("Sign-in failed", e.message)
            } catch (_: TimeoutException) {
                result.error("Timed out")
            } catch (e: IOException) {
                // For example, an unknown virtual host
                val reason = (e.cause as? ShutdownSignalException)?.reason as? AMQP.Connection.Close ?: throw e
                result.error("Connection refused", reason.replyText)
            }
        }
    }
}
