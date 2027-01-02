package org.poweruptime.backend.features.monitor.checkers.ssl

import org.poweruptime.backend.core.utils.DateTimeUtils
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitoringResultHandler
import java.net.Socket
import java.security.KeyStore
import java.security.SecureRandom
import java.security.cert.CertPathValidatorException
import java.security.cert.CertificateException
import java.security.cert.CertificateExpiredException
import java.security.cert.CertificateNotYetValidException
import java.security.cert.X509Certificate
import java.time.Duration
import java.time.Instant
import java.time.ZoneId
import javax.net.ssl.SSLContext
import javax.net.ssl.SSLEngine
import javax.net.ssl.TrustManager
import javax.net.ssl.TrustManagerFactory
import javax.net.ssl.X509ExtendedTrustManager
import javax.net.ssl.X509TrustManager

/** Trusts the same certificates as the rest of the app, or all of them if [ignoreTLS] is set */
internal fun createSslContext(ignoreTLS: Boolean): SSLContext =
    if (ignoreTLS) sslContextOf(TrustAllManager) else SSLContext.getDefault()

/** Also accepts certificates that are only outdated, so that [checkExpiry] can tell which one and since when */
internal fun createDateTolerantSslContext(): SSLContext {
    val defaultTm = TrustManagerFactory
        .getInstance(TrustManagerFactory.getDefaultAlgorithm())
        .apply { init(null as KeyStore?) }
        .trustManagers
        .filterIsInstance<X509TrustManager>()
        .firstOrNull()
        ?: error("No X509TrustManager found")

    return sslContextOf(
        object : X509TrustManager {
            override fun getAcceptedIssuers(): Array<X509Certificate> = defaultTm.acceptedIssuers

            override fun checkClientTrusted(chain: Array<out X509Certificate>, authType: String) =
                defaultTm.checkClientTrusted(chain, authType)

            override fun checkServerTrusted(chain: Array<out X509Certificate>, authType: String) {
                try {
                    defaultTm.checkServerTrusted(chain, authType)
                } catch (e: CertificateException) {
                    // re-throw everything *except* expired / not-yet-valid
                    if (!isDateOnlyException(e)) throw e
                }
            }
        },
    )
}

/** Fails if one of [certificates] is expired, or has less than [validDaysLeft] days left */
internal fun MonitoringResultHandler.checkExpiry(
    certificates: List<X509Certificate>,
    validDaysLeft: Long?,
    timeZone: ZoneId,
): CheckResultDto {
    if (certificates.isEmpty()) return error("No certificates found")

    val now = Instant.now()
    val (valid, expiring) = certificates.partition { certificate ->
        val expiresAt = certificate.notAfter.toInstant()
        if (validDaysLeft != null) {
            Duration.between(now, expiresAt).toDays() >= validDaysLeft
        } else {
            // if no threshold given, just check “is it not yet expired?”
            now.isBefore(expiresAt)
        }
    }

    return if (expiring.isNotEmpty()) {
        error(
            title = "Certificate valid, but expiry check failed",
            message = expiring.toMessage(validDaysLeft, now, timeZone),
        )
    } else {
        success(title = "All certificates valid", message = valid.toMessage(validDaysLeft, now, timeZone))
    }
}

private fun sslContextOf(trustManager: TrustManager) = SSLContext.getInstance("TLS").apply {
    init(null, arrayOf(trustManager), SecureRandom())
}

/** An extended one, because Java checks the host name on its own for all others */
private object TrustAllManager : X509ExtendedTrustManager() {
    override fun getAcceptedIssuers(): Array<X509Certificate> = emptyArray()

    override fun checkClientTrusted(chain: Array<out X509Certificate>, authType: String) = Unit

    override fun checkClientTrusted(chain: Array<out X509Certificate>, authType: String, socket: Socket) = Unit

    override fun checkClientTrusted(chain: Array<out X509Certificate>, authType: String, engine: SSLEngine) = Unit

    override fun checkServerTrusted(chain: Array<out X509Certificate>, authType: String) = Unit

    override fun checkServerTrusted(chain: Array<out X509Certificate>, authType: String, socket: Socket) = Unit

    override fun checkServerTrusted(chain: Array<out X509Certificate>, authType: String, engine: SSLEngine) = Unit
}

/**
 * Walks the cause chain and returns true if the failure
 * is *only* due to expiry / not‐yet‐valid.
 */
private fun isDateOnlyException(e: CertificateException): Boolean {
    var curr: Throwable? = e
    while (curr != null) {
        when (curr) {
            is CertificateExpiredException,
            is CertificateNotYetValidException,
            -> return true

            is CertPathValidatorException -> {
                val reason = curr.reason
                // only swallow EXPIRED or NOT_YET_VALID
                if (reason == CertPathValidatorException.BasicReason.EXPIRED ||
                    reason == CertPathValidatorException.BasicReason.NOT_YET_VALID
                ) {
                    return true
                }
            }
        }
        curr = curr.cause
    }
    return false
}

private fun List<X509Certificate>.toMessage(validDaysLeft: Long?, currentTime: Instant, zoneId: ZoneId) = """
    |Minimum valid days: ${validDaysLeft ?: 0}
    |
    |${
    joinToString("\n") {
        // Calculate remaining days
        val notAfter = it.notAfter.toInstant()
        val duration = Duration.between(currentTime, notAfter)

        "${
            subjectNameRegex.find(it.subjectX500Principal.name)?.value ?: it.subjectX500Principal.name
        }: ${duration.abs().toDays()} day(s) ${
            if (duration.toDays() >= 0) {
                "remaining, expires on"
            } else {
                "overdue, expired on"
            }
        } ${it.notAfter
            .toInstant()
            .atZone(zoneId)
            .format(DateTimeUtils.simpleDateTimeFormatter)
        } - ${
            issuerNameRegex.find(it.issuerX500Principal.name)?.value ?: it.issuerX500Principal.name
        }"
    }
}
""".trimMargin()

private val issuerNameRegex = Regex("""(?<=O=)[^,]+""")
private val subjectNameRegex = Regex("""(?<=CN=)[^,]+""")
