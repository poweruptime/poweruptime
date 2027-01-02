package org.poweruptime.backend.features.monitor.model

import org.jetbrains.exposed.v1.core.QueryAlias
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.javatime.timestamp
import org.poweruptime.backend.core.models.BigintIdTable
import org.poweruptime.backend.core.models.HasModifiers
import org.poweruptime.backend.core.models.HasPublicId
import org.poweruptime.backend.core.models.bigint
import org.poweruptime.backend.core.models.createdAt
import org.poweruptime.backend.core.models.enumerationByCode
import org.poweruptime.backend.core.models.nanoId
import org.poweruptime.backend.core.models.updatedAt
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.core.utils.NANO_ID_MAX_LENGTH
import org.poweruptime.backend.features.maintenance.model.Maintenance
import org.poweruptime.backend.features.team.model.TeamRecord
import java.time.Instant

object CheckResult : BigintIdTable("check_result"), HasPublicId, HasModifiers {
    override val publicId = nanoId("public_id", NANO_ID_MAX_LENGTH)
    override val createdAt = createdAt()
    override val updatedAt = updatedAt()

    val monitorId = bigint("monitor_id").references(Monitor.id).index()
    val maintenanceId = bigint("maintenance_id").references(Maintenance.id).nullable().index()

    // Marks lifecycle notices (scheduled, reminder, started, ended), which are not the outcome of a check.
    val maintenanceNotice = bool("maintenance_notice").default(false)

    val status = enumerationByCode<MonitorStatus>("status")
        .clientDefault { MonitorStatus.PENDING }

    val timesRetried = long("times_retried").nullable()

    val previousStatus = enumerationByCode<MonitorStatus>("previous_status").nullable()

    val pickedUpAt = timestamp("picked_up_at").nullable()
    val checkedAt = timestamp("checked_at").nullable()

    val pingMs = long("ping").nullable()
    val title = varchar("title", Database.MAX_TITLE_LENGTH).nullable()
    val message = varchar("message", Database.MAX_MESSAGE_LENGTH).nullable()

    init {
        index("check_result_monitor_id_picked_up_at", false, monitorId, pickedUpAt)
        index("check_result_monitor_id_created_at", false, monitorId, createdAt, id)
    }
}

/** The part of a check that is needed to calculate uptime and ping. An index contains all of it. */
interface CheckMeasurement {
    val status: MonitorStatus
    val previousStatus: MonitorStatus?
    val pickedUpAt: Instant?
    val pingMs: Long?
}

data class CheckMeasurementRecord(
    val monitorId: ULong,
    override val status: MonitorStatus,
    override val previousStatus: MonitorStatus?,
    override val pickedUpAt: Instant?,
    override val pingMs: Long?,
) : CheckMeasurement

data class CheckResultRecord(
    val id: ULong,
    val publicId: String,
    val createdAt: Instant,
    val updatedAt: Instant,
    val monitorId: ULong,
    val maintenanceId: ULong?,
    override val status: MonitorStatus,
    val timesRetried: Long?,
    override val previousStatus: MonitorStatus?,
    override val pickedUpAt: Instant?,
    val checkedAt: Instant?,
    override val pingMs: Long?,
    val title: String?,
    val message: String?,
) : CheckMeasurement

fun CheckResult.rowToCheckResultRecord(row: ResultRow): CheckResultRecord = CheckResultRecord(
    id = row[id].value,
    publicId = row[publicId],
    createdAt = row[createdAt],
    updatedAt = row[updatedAt],
    monitorId = row[monitorId],
    maintenanceId = row[maintenanceId],
    status = row[status],
    timesRetried = row[timesRetried],
    previousStatus = row[previousStatus],
    pickedUpAt = row[pickedUpAt],
    checkedAt = row[checkedAt],
    pingMs = row[pingMs],
    title = row[title],
    message = row[message],
)

fun CheckResult.rowToCheckResultRecord(row: ResultRow, alias: QueryAlias): CheckResultRecord = CheckResultRecord(
    id = row[alias[id]].value,
    publicId = row[alias[publicId]],
    createdAt = row[alias[createdAt]],
    updatedAt = row[alias[updatedAt]],
    monitorId = row[alias[monitorId]],
    maintenanceId = row[alias[maintenanceId]],
    status = row[alias[status]],
    timesRetried = row[alias[timesRetried]],
    previousStatus = row[alias[previousStatus]],
    pickedUpAt = row[alias[pickedUpAt]],
    checkedAt = row[alias[checkedAt]],
    pingMs = row[alias[pingMs]],
    title = row[alias[title]],
    message = row[alias[message]],
)

open class CheckResultJoinMonitorRecord(open val checkResult: CheckResultRecord, open val monitor: MonitorRecord)

data class CheckResultJoinMonitorAndTeamRecord(
    override val checkResult: CheckResultRecord,
    override val monitor: MonitorRecord,
    val team: TeamRecord,
) : CheckResultJoinMonitorRecord(checkResult, monitor)
