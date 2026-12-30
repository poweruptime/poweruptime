package org.poweruptime.backend.features.maintenance.domain

import org.jetbrains.exposed.v1.core.Case
import org.jetbrains.exposed.v1.core.Op
import org.jetbrains.exposed.v1.core.SortOrder
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.compoundOr
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.greater
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.inSubQuery
import org.jetbrains.exposed.v1.core.innerJoin
import org.jetbrains.exposed.v1.core.intLiteral
import org.jetbrains.exposed.v1.core.isNotNull
import org.jetbrains.exposed.v1.core.isNull
import org.jetbrains.exposed.v1.core.lessEq
import org.jetbrains.exposed.v1.core.like
import org.jetbrains.exposed.v1.core.lowerCase
import org.jetbrains.exposed.v1.core.or
import org.jetbrains.exposed.v1.jdbc.Query
import org.jetbrains.exposed.v1.jdbc.select
import org.poweruptime.backend.core.domain.sortBy
import org.poweruptime.backend.core.dto.Pageable
import org.poweruptime.backend.features.maintenance.model.Maintenance
import org.poweruptime.backend.features.maintenance.model.MaintenanceAlertBehavior
import org.poweruptime.backend.features.maintenance.model.MaintenanceMonitor
import org.poweruptime.backend.features.maintenance.model.MaintenanceState
import org.poweruptime.backend.features.monitor.model.Monitor
import java.time.Instant

fun Maintenance.hasNotEnded(now: Instant) = endsAt.isNull() or (endsAt greater now)

/** The same rules as in `MaintenanceRecord.stateAt`. */
fun Maintenance.isInAnyState(states: Collection<MaintenanceState>, now: Instant): Op<Boolean> = states
    .map { state ->
        when (state) {
            MaintenanceState.UPCOMING -> startsAt greater now
            MaintenanceState.ACTIVE -> (startsAt lessEq now) and hasNotEnded(now)
            MaintenanceState.COMPLETED -> (startsAt lessEq now) and (endsAt lessEq now)
        }
    }.compoundOr()

/** Whether the title or the name of an affected monitor contains [search]. */
fun Maintenance.matches(search: String): Op<Boolean> {
    val pattern = "%${search.lowercase()}%"
    return (name.lowerCase() like pattern) or (
        id inSubQuery (
            MaintenanceMonitor
                .innerJoin(Monitor, { monitorId }, { Monitor.id })
                .select(MaintenanceMonitor.maintenanceId)
                .where { Monitor.name.lowerCase() like pattern }
            )
        )
}

/**
 * Sorts by what needs attention first unless another order is requested: active windows, then upcoming ones
 * starting with the next, then completed ones starting with the latest.
 */
fun Query.sortMaintenances(pageable: Pageable, now: Instant): Query {
    val requested = pageable.getSortOrders()
    if (requested.isNotEmpty() && requested.none { it.property == "state" }) {
        return sortBy(pageable) {
            when (it) {
                "title" -> Maintenance.name
                "startsAt" -> Maintenance.startsAt
                else -> null
            }
        }.orderBy(Maintenance.id, SortOrder.DESC)
    }
    val upcoming = Maintenance.startsAt greater now
    val rank = Case()
        .When(upcoming, intLiteral(1))
        .When(Maintenance.endsAt lessEq now, intLiteral(2))
        .Else(intLiteral(0))
    return orderBy(
        rank to (requested.firstOrNull()?.sortOrder ?: SortOrder.ASC),
        // Empty for all other windows, so that they are only sorted by the last two columns
        Case().When(upcoming, Maintenance.startsAt).Else(Op.nullOp()) to SortOrder.ASC,
        Maintenance.startsAt to SortOrder.DESC,
        Maintenance.id to SortOrder.DESC,
    )
}

/** Returns those of [monitorIds] whose checks are paused by an active window. */
fun Maintenance.findSuppressedMonitorIds(monitorIds: List<ULong>, now: Instant): Set<ULong> =
    innerJoin(MaintenanceMonitor)
        .select(MaintenanceMonitor.monitorId)
        .where {
            (MaintenanceMonitor.monitorId inList monitorIds) and
                deleted.isNull() and
                startedAt.isNotNull() and
                endedAt.isNull() and
                (alertBehavior eq MaintenanceAlertBehavior.SUPPRESS) and
                hasNotEnded(now)
        }
        .map { it[MaintenanceMonitor.monitorId] }
        .toSet()
