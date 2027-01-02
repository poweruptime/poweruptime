package org.poweruptime.backend.features.monitor.checkers.push

import com.fasterxml.jackson.annotation.JsonIgnore
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.javatime.timestamp
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.update
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.core.MonitorDataTable
import org.poweruptime.backend.features.monitor.model.MonitorType
import java.time.Instant

object PushMonitorData : MonitorDataTable(MonitorType.PUSH) {
    val pushId = varchar("push_id", Database.MAX_PUSH_ID_LENGTH).uniqueIndex()
    val gracePeriodSeconds = long("push_grace_period_seconds").nullable()
    val cron = varchar("push_cron", Database.MAX_CRON_LENGTH).nullable()
    val cronSince = timestamp("push_cron_since").nullable()

    override fun rowToRecord(row: ResultRow): PushMonitorDataRecord = PushMonitorDataRecord(
        pushId = row[pushId],
        gracePeriodSeconds = row[gracePeriodSeconds],
        cron = row[cron],
        cronSince = row[cronSince],
    )

    override fun insert(monitorId: ULong, data: MonitorData) {
        data as PushMonitorDataRecord

        insert {
            it[PushMonitorData.id] = monitorId
            it[PushMonitorData.pushId] = data.pushId
            it[PushMonitorData.gracePeriodSeconds] = data.gracePeriodSeconds
            it[PushMonitorData.cron] = data.cron
            it[PushMonitorData.cronSince] = Instant.now()
        }
    }

    override fun update(monitorId: ULong, data: MonitorData) {
        data as PushMonitorDataRecord
        val isSameSchedule = selectAll()
            .where { (id eq monitorId) and (pushId eq data.pushId) and (cron eq data.cron) }
            .any()

        update({ id eq monitorId }) {
            it[PushMonitorData.pushId] = data.pushId
            it[PushMonitorData.gracePeriodSeconds] = data.gracePeriodSeconds
            it[PushMonitorData.cron] = data.cron
            if (!isSameSchedule) it[PushMonitorData.cronSince] = Instant.now()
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
    /** Runs before this time had no chance to push. Only the server knows it. */
    @get:JsonIgnore
    val cronSince: Instant? = null,
) : MonitorData(MonitorType.PUSH)
