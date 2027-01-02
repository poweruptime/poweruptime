package org.poweruptime.backend.features.monitor.checkers.tcp

import io.github.oshai.kotlinlogging.KotlinLogging
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorChecker
import org.poweruptime.backend.features.monitor.checkers.MonitoringResultHandler
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Socket
import java.net.UnknownHostException

private const val TIMEOUT_MS = 4000

class TcpMonitorChecker : MonitorChecker(MonitorType.TCP) {
    private final val logger = KotlinLogging.logger {}

    override fun execute(monitor: MonitorRecord, data: MonitorData): CheckResultDto {
        data as TcpMonitorDataRecord

        logger.debug {
            "Connecting to a port for monitor '${monitor.name}' with id '${monitor.id}', " +
                "host: '${data.host}', port: '${data.port}'"
        }

        val result = MonitoringResultHandler()
        return try {
            val address = InetAddress.getByName(data.host)
            Socket().use { it.connect(InetSocketAddress(address, data.port), TIMEOUT_MS) }
            result.success("Port is open")
        } catch (_: UnknownHostException) {
            result.error("Host not found", "'${data.host}' could not be resolved")
        } catch (e: Exception) {
            result.error("Could not connect to port", e.message)
        }
    }
}
