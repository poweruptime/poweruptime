package org.poweruptime.backend.features.monitor.domain

import org.jetbrains.exposed.v1.core.SortOrder
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.inSubQuery
import org.jetbrains.exposed.v1.core.less
import org.jetbrains.exposed.v1.core.neq
import org.jetbrains.exposed.v1.core.or
import org.jetbrains.exposed.v1.jdbc.andWhere
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.select
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.poweruptime.backend.features.monitor.model.CheckResult
import org.poweruptime.backend.features.monitor.model.CheckResultLogEntry
import org.poweruptime.backend.features.monitor.model.CheckResultLogEntryRecord
import org.poweruptime.backend.features.monitor.model.CheckResultLogStage
import org.poweruptime.backend.features.monitor.model.Monitor
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.model.rowToCheckResultLogEntry
import java.time.Instant

/** Deletes the logs of failed checks created before [failedBefore] and of all other checks created before [before]. */
fun CheckResultLogEntry.deleteByTeamIdAndOlderThan(teamId: ULong, before: Instant, failedBefore: Instant): Int =
    deleteWhere {
        checkResultId inSubQuery (
            CheckResult
                .innerJoin(Monitor)
                .select(CheckResult.id)
                .where {
                    val isFailed = CheckResult.status eq MonitorStatus.DOWN
                    val isOther = CheckResult.status neq MonitorStatus.DOWN

                    (Monitor.teamId eq teamId) and
                        (
                            (isOther and (CheckResult.createdAt less before)) or
                                (isFailed and (CheckResult.createdAt less failedBefore))
                            )
                }
            )
    }

fun CheckResultLogEntry.findAll(
    checkResultId: ULong,
    stages: List<CheckResultLogStage>? = null,
): List<CheckResultLogEntryRecord> {
    val query = selectAll().where { CheckResultLogEntry.checkResultId eq checkResultId }

    stages?.ifEmpty { null }?.let {
        query.andWhere { CheckResultLogEntry.stage inList it }
    }

    return query
        .orderBy(
            CheckResultLogEntry.createdAt to SortOrder.ASC,
            CheckResultLogEntry.id to SortOrder.ASC,
        ).map {
            rowToCheckResultLogEntry(it)
        }
}
