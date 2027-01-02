package org.poweruptime.backend.features.notification

import org.poweruptime.backend.configuration.toJSON
import org.poweruptime.backend.core.utils.Config
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.notification.core.AppriseNotificationFormat
import org.poweruptime.backend.features.notification.core.AppriseNotificationRequest
import org.poweruptime.backend.features.notification.core.AppriseNotificationType
import org.poweruptime.backend.features.notification.core.NotificationMethodDataAppriseConverter
import org.poweruptime.backend.features.notification.core.NotificationMethodDataAppriseDto
import org.poweruptime.backend.features.notification.core.NotificationMethodTemplateType
import org.poweruptime.backend.features.notification.core.NotificationMethodType
import org.poweruptime.backend.features.notification.dto.NotificationTemplate
import org.poweruptime.backend.features.notification.htmlConverter.HtmlConverterFactory
import org.poweruptime.backend.features.notification.model.NotificationMethodData
import org.springframework.beans.factory.annotation.Value
import org.springframework.http.MediaType
import org.springframework.stereotype.Service
import org.springframework.web.client.RestClient

@Service
class AppriseSender(
    @Value(Config.APPRISE_URL)
    private val appriseUrl: String,
    private val restClient: RestClient,
) {
    fun buildRequest(
        data: NotificationMethodData,
        status: MonitorStatus,
        template: NotificationTemplate,
    ): AppriseNotificationRequest {
        val type = data._type

        return AppriseNotificationRequest(
            urls = listOf(buildAppriseUrl(NotificationMethodDataAppriseConverter.getByType(type).convert(data), type)),
            title = template.title,
            body = convertBody(template.body, type),
            type = mapStatusToNotificationType(status),
            format = mapFormatType(type.bodyType),
        )
    }

    private fun buildAppriseUrl(dto: NotificationMethodDataAppriseDto, type: NotificationMethodType): String =
        buildString {
            append(dto.url)
            append("?footer=no&image=no&format=${mapFormatType(type.bodyType).value}")
            dto.extras?.forEach { (k, v) -> append("&$k=$v") }
        }

    private fun convertBody(body: String, type: NotificationMethodType): String = HtmlConverterFactory()
        .getConverter(type.bodyType)
        .convert(body)

    private fun mapStatusToNotificationType(status: MonitorStatus): AppriseNotificationType = when (status) {
        MonitorStatus.UP -> AppriseNotificationType.SUCCESS
        MonitorStatus.DOWN -> AppriseNotificationType.FAILURE
        MonitorStatus.MAINTENANCE -> AppriseNotificationType.INFO
        else -> throw IllegalArgumentException("Invalid status: $status")
    }

    private fun mapFormatType(templateType: NotificationMethodTemplateType): AppriseNotificationFormat =
        when (templateType) {
            NotificationMethodTemplateType.PLAIN -> AppriseNotificationFormat.TEXT

            NotificationMethodTemplateType.HTML -> AppriseNotificationFormat.HTML

            NotificationMethodTemplateType.MARKDOWN,
            NotificationMethodTemplateType.MRKDWN,
            -> AppriseNotificationFormat.MARKDOWN
        }

    /** Returns what went wrong, or null if Apprise delivered the notification */
    fun send(request: AppriseNotificationRequest): String? = try {
        restClient
            .post()
            .uri("$appriseUrl/notify")
            .contentType(MediaType.APPLICATION_JSON)
            .body(request.toJSON())
            .retrieve()
            .toBodilessEntity()
        null
    } catch (e: Throwable) {
        e.message ?: "Unknown error"
    }
}
