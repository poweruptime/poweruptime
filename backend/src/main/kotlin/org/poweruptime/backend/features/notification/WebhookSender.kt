package org.poweruptime.backend.features.notification

import org.poweruptime.backend.configuration.WEBHOOK_REST_CLIENT
import org.poweruptime.backend.configuration.toJSON
import org.poweruptime.backend.features.HostService
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.model.MonitorType
import org.poweruptime.backend.features.notification.dto.NotificationTemplate
import org.poweruptime.backend.features.notification.model.SubNotificationJoinMethodNotificationCheckResultAndMonitorRecord
import org.poweruptime.backend.features.notification.notificationMethods.webhook.WebhookNotificationMethodDataRecord
import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpStatusCode
import org.springframework.http.MediaType
import org.springframework.stereotype.Service
import org.springframework.web.client.ResourceAccessException
import org.springframework.web.client.RestClient
import org.springframework.web.client.RestClientResponseException
import java.io.InterruptedIOException
import java.net.ConnectException
import java.net.URI
import java.net.UnknownHostException
import java.time.Instant
import java.util.HexFormat
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec
import javax.net.ssl.SSLException

const val WEBHOOK_TIMESTAMP_HEADER = "X-Poweruptime-Timestamp"
const val WEBHOOK_SIGNATURE_HEADER = "X-Poweruptime-Signature"

private const val HMAC_ALGORITHM = "HmacSHA256"

/** What a webhook receives. Receivers depend on it, see docs/webhook-notifications.md before changing it. */
data class WebhookPayload(
    val version: Int = 1,
    /** The same if a notification is delivered more than once */
    val id: String,
    val sentAt: Instant,
    val status: MonitorStatus,
    val title: String,
    val text: String,
    val monitor: WebhookMonitor,
    val checkResult: WebhookCheckResult,
)

data class WebhookMonitor(val id: String, val name: String, val type: MonitorType)

data class WebhookCheckResult(
    val id: String,
    val status: MonitorStatus,
    val title: String?,
    val message: String?,
    val startedAt: Instant?,
    val pingMs: Long?,
    val url: String,
)

/** Calls the webhook itself instead of Apprise, which has no place for structured data or a signature */
@Service
class WebhookSender(
    @Qualifier(WEBHOOK_REST_CLIENT) private val restClient: RestClient,
    private val hostService: HostService,
) {
    fun buildPayload(
        join: SubNotificationJoinMethodNotificationCheckResultAndMonitorRecord,
        template: NotificationTemplate,
    ): WebhookPayload = WebhookPayload(
        id = join.subNotification.publicId,
        sentAt = Instant.now(),
        status = join.notification.status,
        title = template.title,
        text = template.body,
        monitor = WebhookMonitor(id = join.monitor.publicId, name = join.monitor.name, type = join.monitor.type),
        checkResult = WebhookCheckResult(
            id = join.checkResult.publicId,
            status = join.checkResult.status,
            title = join.checkResult.title,
            message = join.checkResult.message,
            startedAt = join.checkResult.pickedUpAt,
            pingMs = join.checkResult.pingMs,
            url = hostService.checkResultUrl(join.monitor.publicId, join.checkResult.publicId),
        ),
    )

    /** Returns what went wrong, or null if the receiver accepted the request */
    fun send(data: WebhookNotificationMethodDataRecord, payload: WebhookPayload): String? = try {
        val body = payload.toJSON().toByteArray()
        val status = restClient
            .post()
            .uri(URI.create(data.url))
            .headers { it.applyHeaders(data, body, payload.sentAt) }
            .body(body)
            .retrieve()
            .toBodilessEntity()
            .statusCode

        if (status.is2xxSuccessful) null else unexpectedStatus(status)
    } catch (e: RestClientResponseException) {
        unexpectedStatus(e.statusCode)
    } catch (e: ResourceAccessException) {
        connectionError(e.cause)
    } catch (_: Exception) {
        "The address or a header is invalid"
    }

    /** Members of the team read it, so it must not repeat the address or anything that the receiver sent */
    private fun connectionError(cause: Throwable?) = when (cause) {
        is UnknownHostException -> "The host of the address can't be found"
        is SSLException -> "A secure connection to the receiver is not possible, check its certificate"
        is InterruptedIOException -> "The receiver took too long to answer"
        is ConnectException -> "The receiver refused the connection"
        else -> "The receiver closed the connection or did not answer with valid HTTP"
    }

    private fun unexpectedStatus(status: HttpStatusCode) = "The receiver answered with status ${status.value()}"

    private fun HttpHeaders.applyHeaders(data: WebhookNotificationMethodDataRecord, body: ByteArray, sentAt: Instant) {
        contentType = MediaType.APPLICATION_JSON
        set(HttpHeaders.USER_AGENT, "poweruptime")
        data.headers?.forEach { set(it.substringBefore(":").trim(), it.substringAfter(":").trim()) }

        // Last, so that nothing overwrites the signature
        val timestamp = sentAt.epochSecond.toString()
        set(WEBHOOK_TIMESTAMP_HEADER, timestamp)
        data.secret?.takeIf { it.isNotBlank() }?.let {
            set(WEBHOOK_SIGNATURE_HEADER, "sha256=${sign(it, timestamp, body)}")
        }
    }

    private fun sign(secret: String, timestamp: String, body: ByteArray): String {
        val mac = Mac.getInstance(HMAC_ALGORITHM)
        mac.init(SecretKeySpec(secret.toByteArray(), HMAC_ALGORITHM))
        mac.update("$timestamp.".toByteArray())
        return HexFormat.of().formatHex(mac.doFinal(body))
    }
}
