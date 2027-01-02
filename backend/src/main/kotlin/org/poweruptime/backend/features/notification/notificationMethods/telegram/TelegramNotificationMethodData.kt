package org.poweruptime.backend.features.notification.notificationMethods.telegram

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.update
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.features.notification.core.NotificationMethodType
import org.poweruptime.backend.features.notification.model.NotificationMethodData
import org.poweruptime.backend.features.notification.model.NotificationMethodDataTable
import org.poweruptime.backend.features.notification.model.REDACTED

object TelegramNotificationMethodData : NotificationMethodDataTable(NotificationMethodType.TELEGRAM) {
    val botToken = varchar("telegram_bot_token", Database.MAX_TELEGRAM_BOT_TOKEN_LENGTH)
    val chatId = varchar("telegram_chat_id", Database.MAX_TELEGRAM_CHAT_ID_LENGTH)

    override fun rowToRecord(row: ResultRow): TelegramNotificationMethodDataRecord =
        TelegramNotificationMethodDataRecord(
            botToken = row[botToken],
            chatId = row[chatId],
        )

    override fun insert(notificationMethodId: ULong, data: NotificationMethodData) {
        data as TelegramNotificationMethodDataRecord

        insert {
            it[id] = notificationMethodId
            it[botToken] = data.botToken
            it[chatId] = data.chatId
        }
    }

    override fun update(notificationMethodId: ULong, data: NotificationMethodData) {
        data as TelegramNotificationMethodDataRecord

        update({ id eq notificationMethodId }) {
            it[botToken] = data.botToken
            it[chatId] = data.chatId
        }
    }

    init {
        registerTable(this)
    }
}

data class TelegramNotificationMethodDataRecord(
    @get:NotBlank
    @get:Size(max = Database.MAX_TELEGRAM_BOT_TOKEN_LENGTH)
    @get:Pattern(regexp = Database.TELEGRAM_BOT_TOKEN_REGEX)
    val botToken: String,
    @get:NotBlank
    @get:Size(max = Database.MAX_TELEGRAM_CHAT_ID_LENGTH)
    @get:Pattern(regexp = Database.TELEGRAM_CHAT_ID_REGEX)
    val chatId: String,
) : NotificationMethodData(NotificationMethodType.TELEGRAM) {
    override fun redacted(): TelegramNotificationMethodDataRecord = copy(botToken = REDACTED)
}
