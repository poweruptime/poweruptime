package org.poweruptime.backend.features.notification.notificationMethods.telegram

import org.poweruptime.backend.features.notification.core.NotificationMethodDataAppriseConverter
import org.poweruptime.backend.features.notification.core.NotificationMethodDataAppriseDto
import org.poweruptime.backend.features.notification.core.NotificationMethodType
import org.poweruptime.backend.features.notification.core.urlEncoded
import org.poweruptime.backend.features.notification.model.NotificationMethodData

class TelegramNotificationMethodDataAppriseConverter :
    NotificationMethodDataAppriseConverter(NotificationMethodType.TELEGRAM) {
    override fun convert(notificationMethodData: NotificationMethodData): NotificationMethodDataAppriseDto {
        val data = notificationMethodData as TelegramNotificationMethodDataRecord

        return NotificationMethodDataAppriseDto("tgram://${data.botToken.urlEncoded()}/${data.chatId.urlEncoded()}")
    }
}
