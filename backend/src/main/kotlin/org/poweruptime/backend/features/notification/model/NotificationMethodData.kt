package org.poweruptime.backend.features.notification.model

import com.fasterxml.jackson.annotation.JsonProperty
import com.fasterxml.jackson.annotation.JsonSubTypes
import com.fasterxml.jackson.annotation.JsonTypeInfo
import org.poweruptime.backend.features.notification.core.NotificationMethodType
import org.poweruptime.backend.features.notification.core.NotificationMethodTypes
import org.poweruptime.backend.features.notification.notificationMethods.apprise.AppriseNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.discord.DiscordNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.email.EmailNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.ntfy.NtfyNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.slack.SlackNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.teams.TeamsNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.telegram.TelegramNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.webhook.WebhookNotificationMethodDataRecord

@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, include = JsonTypeInfo.As.PROPERTY, property = "_type")
@JsonSubTypes(
    JsonSubTypes.Type(value = AppriseNotificationMethodDataRecord::class, name = NotificationMethodTypes.APPRISE),
    JsonSubTypes.Type(value = DiscordNotificationMethodDataRecord::class, name = NotificationMethodTypes.DISCORD),
    JsonSubTypes.Type(value = EmailNotificationMethodDataRecord::class, name = NotificationMethodTypes.EMAIL),
    JsonSubTypes.Type(value = NtfyNotificationMethodDataRecord::class, name = NotificationMethodTypes.NTFY),
    JsonSubTypes.Type(value = SlackNotificationMethodDataRecord::class, name = NotificationMethodTypes.SLACK),
    JsonSubTypes.Type(value = TeamsNotificationMethodDataRecord::class, name = NotificationMethodTypes.TEAMS),
    JsonSubTypes.Type(value = TelegramNotificationMethodDataRecord::class, name = NotificationMethodTypes.TELEGRAM),
    JsonSubTypes.Type(value = WebhookNotificationMethodDataRecord::class, name = NotificationMethodTypes.WEBHOOK),
)
@Suppress("AbstractClassCanBeConcreteClass")
abstract class NotificationMethodData(
    @Suppress("PropertyName", "ConstructorParameterNaming")
    @JsonProperty("_type")
    val _type: NotificationMethodType,
) {
    /** Without everything that allows to send in the name of the team, for members who can't change it */
    abstract fun redacted(): NotificationMethodData
}

const val REDACTED = "********"

internal fun String.redactedUrl(): String = substringBefore("://", "").let { scheme ->
    if (scheme.isEmpty()) REDACTED else "$scheme://$REDACTED"
}
