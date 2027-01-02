package org.poweruptime.backend.features.notification

import io.github.oshai.kotlinlogging.KotlinLogging
import org.poweruptime.backend.configuration.toJSON
import org.poweruptime.backend.core.utils.Config
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.core.utils.abbreviate
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.service.CheckResultService
import org.poweruptime.backend.features.notification.dto.NotificationTemplate
import org.poweruptime.backend.features.notification.model.SubNotificationJoinMethodNotificationCheckResultAndMonitorRecord
import org.poweruptime.backend.features.notification.model.redactedUrl
import org.poweruptime.backend.features.notification.notificationMethods.webhook.WebhookNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.service.INotificationMethodDataService
import org.poweruptime.backend.features.notification.service.NotificationTemplateService
import org.poweruptime.backend.features.tempNotification.TempNotification
import org.poweruptime.backend.features.tempNotification.TempNotificationService
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Instant

/** Writes a notification and hands it to the sender that delivers it */
@Service
class NotificationSender(
    @Value(Config.NOTIFICATION_TEMP_ENABLED)
    private val tempNotificationsEnabled: Boolean = false,
    private val appriseSender: AppriseSender,
    private val webhookSender: WebhookSender,
    private val notificationMethodDataService: INotificationMethodDataService,
    private val notificationTemplateService: NotificationTemplateService,
    private val checkResultService: CheckResultService,
    private val tempNotificationService: TempNotificationService,
) {
    private val logger = KotlinLogging.logger {}

    @Transactional(readOnly = true)
    fun send(join: SubNotificationJoinMethodNotificationCheckResultAndMonitorRecord): SubNotificationUpdate {
        val template = renderTemplate(join)
        val error = deliver(join, template)

        return if (error != null) {
            logger.error { "${join.method.type} error: $error" }
            SubNotificationUpdate(
                title = template.title,
                message = template.body,
                error = error.abbreviate(Database.MAX_MESSAGE_LENGTH),
            )
        } else {
            SubNotificationUpdate(
                title = template.title,
                message = template.body,
                sentAt = Instant.now(),
            )
        }
    }

    private fun deliver(
        join: SubNotificationJoinMethodNotificationCheckResultAndMonitorRecord,
        template: NotificationTemplate,
    ): String? {
        val data = notificationMethodDataService.findByIdAndType(join.method.id, join.method.type)
        val tempNotification = TempNotification(
            to = join.method.type.name,
            subject = template.title,
            bodyHTML = template.body,
        )

        if (data is WebhookNotificationMethodDataRecord) {
            val payload = webhookSender.buildPayload(join, template)
            if (tempNotificationsEnabled) {
                tempNotificationService.addNotification(tempNotification.copy(body = payload.toJSON()))
                return null
            }
            return webhookSender.send(data, payload)
        }

        val request = appriseSender.buildRequest(data, join.notification.status, template)
        if (tempNotificationsEnabled) {
            // Everybody can read temporary notifications, and the addresses contain passwords and tokens
            val redacted = request.copy(urls = request.urls.map { it.redactedUrl() })
            tempNotificationService.addNotification(tempNotification.copy(appriseDto = redacted))
            return null
        }
        return appriseSender.send(request)
    }

    private fun renderTemplate(
        join: SubNotificationJoinMethodNotificationCheckResultAndMonitorRecord,
    ): NotificationTemplate = notificationTemplateService.getRenderedNotification(
        join,
        previousOppositeCheckResult = if (join.notification.status == MonitorStatus.MAINTENANCE) {
            null
        } else {
            checkResultService.getLastOppositeByMonitorIdAndStatus(
                join.notification.monitorId,
                join.notification.status,
            )
        },
    )
}
