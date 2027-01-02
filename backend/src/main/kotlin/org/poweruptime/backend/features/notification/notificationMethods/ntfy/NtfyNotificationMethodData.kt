package org.poweruptime.backend.features.notification.notificationMethods.ntfy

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

object NtfyNotificationMethodData : NotificationMethodDataTable(NotificationMethodType.NTFY) {
    val serverUrl = varchar("ntfy_server_url", Database.MAX_URL_LENGTH)
    val topic = varchar("ntfy_topic", Database.MAX_NTFY_TOPIC_LENGTH)
    val accessToken = varchar("ntfy_access_token", Database.MAX_NTFY_ACCESS_TOKEN_LENGTH).nullable()

    override fun rowToRecord(row: ResultRow): NtfyNotificationMethodDataRecord = NtfyNotificationMethodDataRecord(
        serverUrl = row[serverUrl],
        topic = row[topic],
        accessToken = row[accessToken],
    )

    override fun insert(notificationMethodId: ULong, data: NotificationMethodData) {
        data as NtfyNotificationMethodDataRecord

        insert {
            it[id] = notificationMethodId
            it[serverUrl] = data.serverUrl
            it[topic] = data.topic
            it[accessToken] = data.accessToken
        }
    }

    override fun update(notificationMethodId: ULong, data: NotificationMethodData) {
        data as NtfyNotificationMethodDataRecord

        update({ id eq notificationMethodId }) {
            it[serverUrl] = data.serverUrl
            it[topic] = data.topic
            it[accessToken] = data.accessToken
        }
    }

    init {
        registerTable(this)
    }
}

data class NtfyNotificationMethodDataRecord(
    @get:NotBlank
    @get:Size(min = Database.MIN_URL_LENGTH, max = Database.MAX_URL_LENGTH)
    @get:Pattern(regexp = Database.NTFY_SERVER_URL_REGEX)
    val serverUrl: String,
    @get:NotBlank
    @get:Size(max = Database.MAX_NTFY_TOPIC_LENGTH)
    @get:Pattern(regexp = Database.NTFY_TOPIC_REGEX)
    val topic: String,
    @get:Size(max = Database.MAX_NTFY_ACCESS_TOKEN_LENGTH)
    val accessToken: String?,
) : NotificationMethodData(NotificationMethodType.NTFY) {
    override fun redacted(): NtfyNotificationMethodDataRecord = copy(
        // Can contain a username and a password
        serverUrl = if ("@" in serverUrl) serverUrl.redactedUrl() else serverUrl,
        // Whoever knows the name of an unprotected topic can read and write it
        topic = REDACTED,
        accessToken = accessToken?.let { REDACTED },
    )
}
