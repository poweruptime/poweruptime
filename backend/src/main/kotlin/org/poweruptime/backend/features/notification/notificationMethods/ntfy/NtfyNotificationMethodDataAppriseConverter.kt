package org.poweruptime.backend.features.notification.notificationMethods.ntfy

import org.poweruptime.backend.features.notification.core.NotificationMethodDataAppriseConverter
import org.poweruptime.backend.features.notification.core.NotificationMethodDataAppriseDto
import org.poweruptime.backend.features.notification.core.NotificationMethodType
import org.poweruptime.backend.features.notification.core.urlEncoded
import org.poweruptime.backend.features.notification.model.NotificationMethodData

class NtfyNotificationMethodDataAppriseConverter :
    NotificationMethodDataAppriseConverter(NotificationMethodType.NTFY) {
    override fun convert(notificationMethodData: NotificationMethodData): NotificationMethodDataAppriseDto {
        val data = notificationMethodData as NtfyNotificationMethodDataRecord

        val scheme = if (data.serverUrl.startsWith("https://")) "ntfys" else "ntfy"
        val server = data.serverUrl.substringAfter("://").removeSuffix("/")

        return NotificationMethodDataAppriseDto(
            url = "$scheme://$server/${data.topic.urlEncoded()}",
            extras = buildMap {
                // The address always names the server, even if it is ntfy.sh
                set("mode", "private")
                data.accessToken?.takeIf { it.isNotBlank() }?.let {
                    set("auth", "token")
                    set("token", it.urlEncoded())
                }
            },
        )
    }
}
