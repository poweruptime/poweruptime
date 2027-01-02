package org.poweruptime.backend.features.notification.core

import org.poweruptime.backend.features.notification.model.NotificationMethodData
import org.poweruptime.backend.features.notification.notificationMethods.apprise.AppriseNotificationMethodDataAppriseConverter
import org.poweruptime.backend.features.notification.notificationMethods.discord.DiscordNotificationMethodDataAppriseConverter
import org.poweruptime.backend.features.notification.notificationMethods.email.EmailNotificationMethodDataAppriseConverter
import org.poweruptime.backend.features.notification.notificationMethods.ntfy.NtfyNotificationMethodDataAppriseConverter
import org.poweruptime.backend.features.notification.notificationMethods.slack.SlackNotificationMethodDataAppriseConverter
import org.poweruptime.backend.features.notification.notificationMethods.teams.TeamsNotificationMethodDataAppriseConverter
import org.poweruptime.backend.features.notification.notificationMethods.telegram.TelegramNotificationMethodDataAppriseConverter
import java.net.URLEncoder

abstract class NotificationMethodDataAppriseConverter(val type: NotificationMethodType) {
    abstract fun convert(notificationMethodData: NotificationMethodData): NotificationMethodDataAppriseDto

    companion object {
        private val registry = mutableMapOf<NotificationMethodType, NotificationMethodDataAppriseConverter>()

        private fun registerConverter(converter: NotificationMethodDataAppriseConverter) {
            registry[converter.type] = converter
        }

        fun getByType(type: NotificationMethodType): NotificationMethodDataAppriseConverter =
            registry[type] ?: error("Unknown monitor type: $type")

        init {
            registerConverter(AppriseNotificationMethodDataAppriseConverter())
            registerConverter(DiscordNotificationMethodDataAppriseConverter())
            registerConverter(EmailNotificationMethodDataAppriseConverter())
            registerConverter(NtfyNotificationMethodDataAppriseConverter())
            registerConverter(SlackNotificationMethodDataAppriseConverter())
            registerConverter(TeamsNotificationMethodDataAppriseConverter())
            registerConverter(TelegramNotificationMethodDataAppriseConverter())
        }
    }
}

/** For values that become part of an Apprise address */
internal fun String.urlEncoded(): String = URLEncoder.encode(this, Charsets.UTF_8).replace("+", "%20")

/** The query of an address as it was written, without decoding it */
internal fun String.queryParameters(): Map<String, String> = substringAfter("?", "")
    .split("&")
    .filter { it.isNotEmpty() }
    .associate { it.substringBefore("=") to it.substringAfter("=", "") }
