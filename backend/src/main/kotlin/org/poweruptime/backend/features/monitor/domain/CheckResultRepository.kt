package org.poweruptime.backend.features.monitor.domain

import org.jetbrains.exposed.v1.core.JoinType
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.SortOrder
import org.jetbrains.exposed.v1.core.alias
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.greaterEq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.inSubQuery
import org.jetbrains.exposed.v1.core.isNotNull
import org.jetbrains.exposed.v1.core.less
import org.jetbrains.exposed.v1.core.neq
import org.jetbrains.exposed.v1.jdbc.Query
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.select
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.poweruptime.backend.features.monitor.model.CheckMeasurementRecord
import org.poweruptime.backend.features.monitor.model.CheckResult
import org.poweruptime.backend.features.monitor.model.CheckResultRecord
import org.poweruptime.backend.features.monitor.model.Monitor
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.model.rowToCheckResultRecord
import java.time.Instant
import javax.naming.directory.InvalidAttributesException

fun CheckResult.findLastByMonitorId(monitorId: ULong, limit: Int): List<CheckResultRecord> = selectAll()
    .where {
        CheckResult.monitorId eq monitorId and (pickedUpAt.isNotNull())
    }.orderBy(pickedUpAt, SortOrder.DESC)
    .limit(limit)
    .map {
        rowToCheckResultRecord(it)
    }

/** Finds the latest processed check before [checkResultId], ignoring maintenance notices. */
fun CheckResult.findPreviousCheck(monitorId: ULong, checkResultId: ULong): CheckResultRecord? = selectAll()
    .where {
        (CheckResult.monitorId eq monitorId) and
            (CheckResult.id neq checkResultId) and
            pickedUpAt.isNotNull() and
            (maintenanceNotice eq false)
    }.orderBy(pickedUpAt, SortOrder.DESC)
    .limit(1)
    .firstOrNull()
    ?.let {
        rowToCheckResultRecord(it)
    }

/**
 * Finds the latest [limit] processed checks of each monitor, newest first.
 * The lateral join reads only these rows from the index, not the whole history of each monitor.
 */
fun CheckResult.findLastByMonitorIds(monitorIds: List<ULong>, limit: Int): List<CheckResultRecord> {
    val latest = selectAll()
        .where { (Monitor.id eq monitorId) and pickedUpAt.isNotNull() }
        .orderBy(pickedUpAt, SortOrder.DESC)
        .limit(limit)
        .alias("latest")

    return Monitor
        .join(latest, JoinType.CROSS, lateral = true)
        .select(latest.columns)
        .where { Monitor.id inList monitorIds }
        .orderBy(
            latest[monitorId] to SortOrder.ASC,
            latest[pickedUpAt] to SortOrder.DESC,
        ).map {
            rowToCheckResultRecord(it, latest)
        }
}

/**
 * Finds the latest [limit] checks of each monitor, newest first, also those that are still running.
 * The lateral join reads only these rows from the index, not the whole history of each monitor.
 */
fun CheckResult.findLatestByMonitorPublicIds(
    publicMonitorIds: Collection<String>,
    limit: Int,
): Map<String, List<CheckResultRecord>> {
    val latest = selectAll()
        .where { Monitor.id eq monitorId }
        .orderBy(createdAt to SortOrder.DESC, id to SortOrder.DESC)
        .limit(limit)
        .alias("latest")

    return Monitor
        .join(latest, JoinType.CROSS, lateral = true)
        .select(latest.columns + Monitor.publicId)
        .where { Monitor.publicId inList publicMonitorIds }
        .orderBy(
            latest[monitorId] to SortOrder.ASC,
            latest[createdAt] to SortOrder.DESC,
            latest[id] to SortOrder.DESC,
        ).groupBy({ it[Monitor.publicId] }) {
            rowToCheckResultRecord(it, latest)
        }
}

/** Finds the processed checks in the range. Maintenance notices are not measurements and would distort the uptime. */
fun CheckResult.findByMonitorIdAndPickedUpBetween(
    monitorId: ULong,
    start: Instant,
    end: Instant,
): List<CheckMeasurementRecord> = findByMonitorIdAndPickedUpBetween(listOf(monitorId), start, end)[monitorId].orEmpty()

fun CheckResult.findByMonitorIdAndPickedUpBetween(
    monitorId: List<ULong>,
    start: Instant,
    end: Instant,
): Map<ULong, List<CheckMeasurementRecord>> = selectMeasurements()
    .where {
        (pickedUpAt greaterEq start) and
            (pickedUpAt less end) and
            (CheckResult.monitorId inList monitorId) and
            (maintenanceNotice eq false)
    }.orderBy(pickedUpAt, SortOrder.ASC)
    .map {
        rowToCheckMeasurementRecord(it)
    }.groupBy { it.monitorId }

fun CheckResult.findLastOppositeByMonitorIdAndStatus(monitorId: ULong, status: MonitorStatus): CheckResultRecord? =
    selectAll()
        .where {
            (
                CheckResult.status eq when (status) {
                    MonitorStatus.UP -> MonitorStatus.DOWN

                    MonitorStatus.DOWN -> MonitorStatus.UP

                    else -> throw InvalidAttributesException(
                        "Check result status not allowed to be $status",
                    )
                }
                ) and (CheckResult.monitorId eq monitorId) and
                // The same condition as in the index check_result_changes. Notices are never UP or DOWN.
                (CheckResult.status neq CheckResult.previousStatus) and (maintenanceNotice eq false)
        }.orderBy(createdAt, SortOrder.DESC)
        .limit(1)
        .firstOrNull()
        ?.let {
            rowToCheckResultRecord(it)
        }

fun CheckResult.findByStatusUpMonitorIdAndPickedUpBetween(
    monitorId: ULong,
    start: Instant,
    end: Instant,
): List<CheckMeasurementRecord> = selectMeasurements()
    .where {
        (status eq MonitorStatus.UP) and
            (pickedUpAt greaterEq start) and
            (pickedUpAt less end) and
            (CheckResult.monitorId eq monitorId)
    }.orderBy(pickedUpAt, SortOrder.ASC)
    .map {
        rowToCheckMeasurementRecord(it)
    }

/** Any other column would have to be read from the table instead of the index. */
private fun CheckResult.selectMeasurements(): Query = select(monitorId, status, previousStatus, pickedUpAt, pingMs)

private fun CheckResult.rowToCheckMeasurementRecord(row: ResultRow) = CheckMeasurementRecord(
    monitorId = row[monitorId],
    status = row[status],
    previousStatus = row[previousStatus],
    pickedUpAt = row[pickedUpAt],
    pingMs = row[pingMs],
)

fun CheckResult.deleteByTeamIdAndOlderThan(teamId: ULong, before: Instant): Int = deleteWhere {
    CheckResult.monitorId inSubQuery (
        Monitor.select(Monitor.id).where {
            Monitor.teamId eq teamId
        }
        ) and (CheckResult.createdAt less before)
}
