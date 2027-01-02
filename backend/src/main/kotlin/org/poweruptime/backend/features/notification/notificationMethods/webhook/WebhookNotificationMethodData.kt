package org.poweruptime.backend.features.notification.notificationMethods.webhook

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
import org.poweruptime.backend.features.notification.model.redactedUrl

object WebhookNotificationMethodData : NotificationMethodDataTable(NotificationMethodType.WEBHOOK) {
    val url = varchar("webhook_url", Database.MAX_URL_LENGTH)
    val secret = varchar("webhook_secret", Database.MAX_WEBHOOK_SECRET_LENGTH).nullable()
    val headers = array<String>("webhook_headers").nullable()

    override fun rowToRecord(row: ResultRow): WebhookNotificationMethodDataRecord = WebhookNotificationMethodDataRecord(
        url = row[url],
        secret = row[secret],
        headers = row[headers],
    )

    override fun insert(notificationMethodId: ULong, data: NotificationMethodData) {
        data as WebhookNotificationMethodDataRecord

        insert {
            it[id] = notificationMethodId
            it[url] = data.url
            it[secret] = data.secret
            it[headers] = data.headers
        }
    }

    override fun update(notificationMethodId: ULong, data: NotificationMethodData) {
        data as WebhookNotificationMethodDataRecord

        update({ id eq notificationMethodId }) {
            it[url] = data.url
            it[secret] = data.secret
            it[headers] = data.headers
        }
    }

    init {
        registerTable(this)
    }
}

data class WebhookNotificationMethodDataRecord(
    @get:NotBlank
    @get:Size(min = Database.MIN_URL_LENGTH, max = Database.MAX_URL_LENGTH)
    @get:Pattern(regexp = Database.WEBHOOK_URL_REGEX)
    val url: String,
    /** Signs the request, so that the receiver can check where it comes from */
    @get:Size(max = Database.MAX_WEBHOOK_SECRET_LENGTH)
    val secret: String?,
    /** Additional headers in the form `Name: value` */
    val headers: List<String>?,
) : NotificationMethodData(NotificationMethodType.WEBHOOK) {
    override fun redacted(): WebhookNotificationMethodDataRecord = copy(
        url = url.redactedUrl(),
        secret = secret?.let { REDACTED },
        headers = headers?.map { header ->
            // The API also accepts other texts, and those can be a token from the start
            val name = header.substringBefore(":", "")
            if (Regex(Database.HEADER_NAME_REGEX).matches(name)) "$name: $REDACTED" else REDACTED
        },
    )
}
