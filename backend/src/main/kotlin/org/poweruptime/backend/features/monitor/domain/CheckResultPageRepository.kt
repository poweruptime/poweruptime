package org.poweruptime.backend.features.monitor.domain

import org.jetbrains.exposed.v1.core.JoinType
import org.jetbrains.exposed.v1.core.Op
import org.jetbrains.exposed.v1.core.alias
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.exists
import org.jetbrains.exposed.v1.core.greaterEq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.innerJoin
import org.jetbrains.exposed.v1.core.isNull
import org.jetbrains.exposed.v1.core.leftJoin
import org.jetbrains.exposed.v1.core.lessEq
import org.jetbrains.exposed.v1.core.neq
import org.jetbrains.exposed.v1.core.notExists
import org.jetbrains.exposed.v1.jdbc.select
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.poweruptime.backend.core.domain.Page
import org.poweruptime.backend.core.domain.pageOf
import org.poweruptime.backend.core.domain.paginate
import org.poweruptime.backend.core.domain.sortBy
import org.poweruptime.backend.core.dto.Pageable
import org.poweruptime.backend.features.fileUpload.File
import org.poweruptime.backend.features.monitor.model.CheckResult
import org.poweruptime.backend.features.monitor.model.CheckResultJoinMonitorAndTeamRecord
import org.poweruptime.backend.features.monitor.model.Monitor
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.model.rowToCheckResultRecord
import org.poweruptime.backend.features.monitor.model.rowToMonitorRecord
import org.poweruptime.backend.features.notification.model.Notification
import org.poweruptime.backend.features.team.model.Team
import org.poweruptime.backend.features.team.model.TeamUser
import org.poweruptime.backend.features.team.model.rowToTeamRecord
import java.time.Instant

/** Up to this many checks are read per monitor to find a page, later pages read the checks of all monitors in order. */
private const val MAX_CHECKS_PER_MONITOR = 10_000L

/**
 * A team or user can have millions of checks. So this first finds only the ids of the page and then reads these rows
 * with their monitor and team.
 */
fun CheckResult.findAll(
    pageable: Pageable,
    onlyChanges: Boolean,
    monitorId: ULong?,
    teamId: ULong?,
    userId: ULong?,
    statuses: List<MonitorStatus>?,
    hasNotification: Boolean?,
    start: Instant?,
    end: Instant?,
    cacheCount: (monitorIds: List<ULong>, count: () -> Long) -> Long,
): Page<CheckResultJoinMonitorAndTeamRecord> {
    val monitorIds = when {
        monitorId != null -> listOf(monitorId)
        teamId != null -> Monitor.findIdsByTeamId(teamId)
        userId != null -> Monitor.findIdsByUserId(userId)
        else -> error("teamId or monitorId or userId needs to be provided")
    }
    val filter = filterBy(onlyChanges, statuses, hasNotification, start, end)

    val ids = pageOf(
        content = findPageOfIds(monitorIds, filter, pageable),
        pageable = pageable,
        count = {
            cacheCount(monitorIds) {
                select(CheckResult.id)
                    .where { (CheckResult.monitorId inList monitorIds) and filter }
                    .count()
            }
        },
    )

    // The retention can delete some of these checks in the meantime. So the ids decide if this is the last page.
    return Page(
        content = findByIdsJoinMonitorAndTeam(ids.content),
        pageable = pageable,
        total = ids.totalElements,
    )
}

private fun CheckResult.filterBy(
    onlyChanges: Boolean,
    statuses: List<MonitorStatus>?,
    hasNotification: Boolean?,
    start: Instant?,
    end: Instant?,
): Op<Boolean> = listOfNotNull(
    statuses?.ifEmpty { null }?.let { status inList it },
    // Maintenance notices have the status MAINTENANCE, but the status of the monitor stays the same.
    // The index check_result_changes has the same condition.
    if (onlyChanges) (status neq previousStatus) and (maintenanceNotice eq false) else null,
    hasNotification?.let {
        val notification = Notification
            .select(Notification.id)
            .where { CheckResult.id eq Notification.checkResultId }
        if (it) exists(notification) else notExists(notification)
    },
    start?.let { createdAt greaterEq it },
    end?.let { createdAt lessEq it },
).fold(Op.TRUE as Op<Boolean>) { filter, condition -> filter and condition }

private fun CheckResult.findPageOfIds(monitorIds: List<ULong>, filter: Op<Boolean>, pageable: Pageable): List<ULong> {
    val createdAtOrder = pageable.getSortOrders().singleOrNull()?.takeIf { it.property == "createdAt" }?.sortOrder
    val checksPerMonitor = pageable.offset + pageable.pageSize

    if (createdAtOrder == null || monitorIds.size == 1 || checksPerMonitor > MAX_CHECKS_PER_MONITOR) {
        return select(id)
            .where { (monitorId inList monitorIds) and filter }
            .sortBy(pageable) {
                when (it) {
                    "status" -> status
                    "pickedUpAt" -> pickedUpAt
                    "checkedAt" -> checkedAt
                    "createdAt" -> createdAt
                    else -> null
                }
            }.apply {
                // Otherwise checks created at the same time could be on two pages
                createdAtOrder?.let { orderBy(CheckResult.id, it) }
            }.paginate(pageable)
            .map { it[CheckResult.id].value }
    }

    // Reads only the first checks of each monitor from the index. Without the lateral join, a team with only paused
    // monitors would read all newer checks of the other teams first.
    val checks = select(id, createdAt)
        .where { (Monitor.id eq monitorId) and filter }
        .orderBy(createdAt to createdAtOrder, id to createdAtOrder)
        .limit(checksPerMonitor.toInt())
        .alias("checks")

    return Monitor
        .join(checks, JoinType.CROSS, lateral = true)
        .select(checks[id])
        .where { Monitor.id inList monitorIds }
        .orderBy(checks[createdAt] to createdAtOrder, checks[id] to createdAtOrder)
        .paginate(pageable)
        .map { it[checks[id]].value }
}

/** Keeps the order of [ids]. */
private fun CheckResult.findByIdsJoinMonitorAndTeam(ids: List<ULong>): List<CheckResultJoinMonitorAndTeamRecord> {
    if (ids.isEmpty()) return emptyList()

    val checkResults = innerJoin(Monitor)
        .innerJoin(Team)
        .leftJoin(File, { File.id }, { Team.imageId })
        .selectAll()
        .where { CheckResult.id inList ids }
        .associate {
            it[CheckResult.id].value to CheckResultJoinMonitorAndTeamRecord(
                checkResult = rowToCheckResultRecord(it),
                monitor = Monitor.rowToMonitorRecord(it),
                team = Team.rowToTeamRecord(it),
            )
        }

    return ids.mapNotNull { checkResults[it] }
}

private fun Monitor.findIdsByTeamId(teamId: ULong): List<ULong> = select(Monitor.id)
    .where { (Monitor.teamId eq teamId) and Monitor.deleted.isNull() }
    .map { it[Monitor.id].value }

private fun Monitor.findIdsByUserId(userId: ULong): List<ULong> = innerJoin(TeamUser, { teamId }, { TeamUser.teamId })
    .select(Monitor.id)
    .where { (TeamUser.userId eq userId) and Monitor.deleted.isNull() }
    .map { it[Monitor.id].value }
