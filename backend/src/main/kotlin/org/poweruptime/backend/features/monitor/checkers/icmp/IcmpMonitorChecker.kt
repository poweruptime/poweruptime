package org.poweruptime.backend.features.monitor.checkers.icmp

import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorChecker
import org.poweruptime.backend.features.monitor.checkers.MonitoringResultHandler
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import java.net.InetAddress
import java.net.UnknownHostException
import java.time.Duration

private const val ATTEMPTS = 3
private val attemptTimeout = Duration.ofSeconds(1)

class IcmpMonitorChecker : MonitorChecker(MonitorType.ICMP) {
    override fun execute(monitor: MonitorRecord, data: MonitorData): CheckResultDto {
        data as IcmpMonitorDataRecord

        val result = MonitoringResultHandler()
        return try {
            val address = InetAddress.getByName(data.host)
            // A single lost packet is common and doesn't mean that the host is down
            val time = (1..ATTEMPTS).firstNotNullOfOrNull { IcmpEcho.ping(address, attemptTimeout) }

            if (time == null) {
                result.error("No reply", "${address.hostAddress} did not reply to $ATTEMPTS pings")
            } else {
                result.success("Ping successful", "Reply from ${address.hostAddress}", time.toMillis())
            }
        } catch (_: UnknownHostException) {
            result.error("Host not found", "'${data.host}' could not be resolved")
        } catch (e: Exception) {
            result.error("Could not ping host", e.message)
        }
    }
}
