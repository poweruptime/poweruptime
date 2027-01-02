package org.poweruptime.backend.features.notification.notificationMethods.teams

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
import org.poweruptime.backend.features.notification.model.redactedUrl

object TeamsNotificationMethodData : NotificationMethodDataTable(NotificationMethodType.TEAMS) {
    val url = varchar("teams_url", Database.MAX_URL_LENGTH)

    override fun rowToRecord(row: ResultRow): TeamsNotificationMethodDataRecord = TeamsNotificationMethodDataRecord(
        url = row[url],
    )

    override fun insert(notificationMethodId: ULong, data: NotificationMethodData) {
        data as TeamsNotificationMethodDataRecord

        insert {
            it[id] = notificationMethodId
            it[url] = data.url
        }
    }

    override fun update(notificationMethodId: ULong, data: NotificationMethodData) {
        data as TeamsNotificationMethodDataRecord

        update({ id eq notificationMethodId }) {
            it[url] = data.url
        }
    }

    init {
        registerTable(this)
    }
}

data class TeamsNotificationMethodDataRecord(
    @get:NotBlank
    @get:Size(min = Database.MIN_URL_LENGTH, max = Database.MAX_URL_LENGTH)
    @get:Pattern(regexp = Database.TEAMS_URL_REGEX)
    val url: String,
) : NotificationMethodData(NotificationMethodType.TEAMS) {
    override fun redacted(): TeamsNotificationMethodDataRecord = copy(url = url.redactedUrl())
}
