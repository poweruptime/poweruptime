package org.poweruptime.backend.features.monitor.checkers.push

import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.update
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.core.MonitorDataTable
import org.poweruptime.backend.features.monitor.model.MonitorType

object PushMonitorData : MonitorDataTable(MonitorType.PUSH) {
    val pushId = varchar("push_id", Database.MAX_PUSH_ID_LENGTH).uniqueIndex()
    val gracePeriodSeconds = long("push_grace_period_seconds").nullable()
    val cron = varchar("push_cron", Database.MAX_CRON_LENGTH).nullable()

    override fun rowToRecord(row: ResultRow): PushMonitorDataRecord = PushMonitorDataRecord(
        pushId = row[pushId],
        gracePeriodSeconds = row[gracePeriodSeconds],
        cron = row[cron],
    )

    override fun insert(monitorId: ULong, data: MonitorData) {
        data as PushMonitorDataRecord

        insert {
            it[PushMonitorData.id] = monitorId
            it[PushMonitorData.pushId] = data.pushId
            it[PushMonitorData.gracePeriodSeconds] = data.gracePeriodSeconds
            it[PushMonitorData.cron] = data.cron
        }
    }

    override fun update(monitorId: ULong, data: MonitorData) {
        data as PushMonitorDataRecord

        update({ id eq monitorId }) {
            it[PushMonitorData.pushId] = data.pushId
            it[PushMonitorData.gracePeriodSeconds] = data.gracePeriodSeconds
            it[PushMonitorData.cron] = data.cron
        }
    }

    init {
        registerTable(this)
    }
}

data class PushMonitorDataRecord(
    @get:NotBlank
    @get:Size(min = Database.MIN_PUSH_ID_LENGTH, max = Database.MAX_PUSH_ID_LENGTH)
    val pushId: String,
    /** How much later than expected a push may arrive */
    @get:Min(Database.MIN_GRACE_PERIOD_SECONDS)
    @get:Max(Database.MAX_GRACE_PERIOD_SECONDS)
    val gracePeriodSeconds: Long? = null,
    /** When pushes are expected, in the time zone of the team. Without it, one is expected per test interval. */
    @get:Size(max = Database.MAX_CRON_LENGTH)
    @get:CronSyntax
    val cron: String? = null,
) : MonitorData(MonitorType.PUSH)
