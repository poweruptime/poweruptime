package org.poweruptime.backend.features.notification.notificationMethods.teams

import org.poweruptime.backend.features.notification.core.NotificationMethodDataAppriseConverter
import org.poweruptime.backend.features.notification.core.NotificationMethodDataAppriseDto
import org.poweruptime.backend.features.notification.core.NotificationMethodType
import org.poweruptime.backend.features.notification.core.queryParameters
import org.poweruptime.backend.features.notification.model.NotificationMethodData

class TeamsNotificationMethodDataAppriseConverter :
    NotificationMethodDataAppriseConverter(NotificationMethodType.TEAMS) {
    override fun convert(notificationMethodData: NotificationMethodData): NotificationMethodDataAppriseDto {
        val data = notificationMethodData as TeamsNotificationMethodDataRecord

        // Apprise recognizes the address of a workflow. Its query holds the signature, which is already encoded.
        return NotificationMethodDataAppriseDto(data.url.substringBefore("?"), extras = data.url.queryParameters())
    }
}
