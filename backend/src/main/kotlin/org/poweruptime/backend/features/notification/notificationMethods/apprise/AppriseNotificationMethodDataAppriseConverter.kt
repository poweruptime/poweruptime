package org.poweruptime.backend.features.notification.notificationMethods.apprise

import org.poweruptime.backend.features.notification.core.NotificationMethodDataAppriseConverter
import org.poweruptime.backend.features.notification.core.NotificationMethodDataAppriseDto
import org.poweruptime.backend.features.notification.core.NotificationMethodType
import org.poweruptime.backend.features.notification.model.NotificationMethodData

class AppriseNotificationMethodDataAppriseConverter :
    NotificationMethodDataAppriseConverter(NotificationMethodType.APPRISE) {
    override fun convert(notificationMethodData: NotificationMethodData): NotificationMethodDataAppriseDto {
        val data = notificationMethodData as AppriseNotificationMethodDataRecord

        // The query was written by the user and is already encoded
        return NotificationMethodDataAppriseDto(
            url = data.url.substringBefore("?"),
            extras = data.url
                .substringAfter("?", "")
                .split("&")
                .filter { it.isNotEmpty() }
                .associate { it.substringBefore("=") to it.substringAfter("=", "") },
        )
    }
}
