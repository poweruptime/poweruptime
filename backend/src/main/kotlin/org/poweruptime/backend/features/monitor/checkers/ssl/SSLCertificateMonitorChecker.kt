package org.poweruptime.backend.features.monitor.checkers.ssl

import org.poweruptime.backend.features.monitor.checkers.CHECK_TIMEOUT_MS
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorChecker
import org.poweruptime.backend.features.monitor.checkers.MonitoringResultHandler
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import org.poweruptime.backend.features.team.service.TeamSettingService
import java.io.IOException
import java.net.URI
import java.security.cert.X509Certificate
import javax.net.ssl.HttpsURLConnection

class SSLCertificateMonitorChecker(private val teamSettingService: TeamSettingService) :
    MonitorChecker(MonitorType.SSL_CERTIFICATE) {
    override fun execute(monitor: MonitorRecord, data: MonitorData): CheckResultDto {
        data as SSLCertificateMonitorDataRecord

        val result = MonitoringResultHandler()

        return try {
            result.checkExpiry(
                fetchCertificates(data.url),
                data.validDaysLeft,
                teamSettingService.getTimeZone(monitor.teamId),
            )
        } catch (e: IOException) {
            // untrusted‐root, self‐signed, bad‐chain, etc.
            result.error("Certificate trust error", e.cause?.message ?: e.message)
        } catch (e: Exception) {
            result.error("Unexpected error", e.message)
        }
    }
}

private fun fetchCertificates(url: String): List<X509Certificate> {
    val connection = (URI(url).toURL().openConnection() as HttpsURLConnection).apply {
        sslSocketFactory = createDateTolerantSslContext().socketFactory
        connectTimeout = CHECK_TIMEOUT_MS
        readTimeout = CHECK_TIMEOUT_MS
        connect()
    }

    return connection.serverCertificates
        .filterIsInstance<X509Certificate>()
        .also { connection.disconnect() }
}
