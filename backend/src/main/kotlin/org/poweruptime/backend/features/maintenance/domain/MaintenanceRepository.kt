package org.poweruptime.backend.features.maintenance.domain

import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.greater
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.innerJoin
import org.jetbrains.exposed.v1.core.isNotNull
import org.jetbrains.exposed.v1.core.isNull
import org.jetbrains.exposed.v1.core.or
import org.jetbrains.exposed.v1.jdbc.select
import org.poweruptime.backend.features.maintenance.model.Maintenance
import org.poweruptime.backend.features.maintenance.model.MaintenanceAlertBehavior
import org.poweruptime.backend.features.maintenance.model.MaintenanceMonitor
import java.time.Instant

fun Maintenance.hasNotEnded(now: Instant) = endsAt.isNull() or (endsAt greater now)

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
