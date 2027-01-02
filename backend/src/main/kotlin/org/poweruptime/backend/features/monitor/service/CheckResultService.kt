package org.poweruptime.backend.features.monitor.service

import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.leftJoin
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.poweruptime.backend.configuration.CHECK_RESULT_COUNT_CACHE_KEY
import org.poweruptime.backend.core.domain.Page
import org.poweruptime.backend.core.domain.findByIdOrThrow
import org.poweruptime.backend.core.domain.findIdByPublicIdOrThrow
import org.poweruptime.backend.core.dto.Pageable
import org.poweruptime.backend.core.utils.orThrowNotFound
import org.poweruptime.backend.features.fileUpload.File
import org.poweruptime.backend.features.monitor.domain.deleteByTeamIdAndOlderThan
import org.poweruptime.backend.features.monitor.domain.findAll
import org.poweruptime.backend.features.monitor.domain.findByStatusUpMonitorIdAndPickedUpBetween
import org.poweruptime.backend.features.monitor.domain.findLastOppositeByMonitorIdAndStatus
import org.poweruptime.backend.features.monitor.domain.findLatestByMonitorPublicIds
import org.poweruptime.backend.features.monitor.model.CheckMeasurementRecord
import org.poweruptime.backend.features.monitor.model.CheckResult
import org.poweruptime.backend.features.monitor.model.CheckResultJoinMonitorAndTeamRecord
import org.poweruptime.backend.features.monitor.model.CheckResultRecord
import org.poweruptime.backend.features.monitor.model.Monitor
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.model.rowToCheckResultRecord
import org.poweruptime.backend.features.monitor.model.rowToMonitorRecord
import org.poweruptime.backend.features.team.model.Team
import org.poweruptime.backend.features.team.model.rowToTeamRecord
import org.springframework.cache.CacheManager
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Instant

/** Smaller totals are counted fast enough and have to be exact, because a few checks more or less are noticeable. */
private const val MIN_CACHED_COUNT = 10_000L

@Service
@Transactional(readOnly = true)
class CheckResultService(private val cacheManager: CacheManager) {
    fun getById(id: ULong): CheckResultRecord = CheckResult.findByIdOrThrow(id) {
        CheckResult.rowToCheckResultRecord(it)
    }

    fun getByIdJoinMonitorAndTeam(id: ULong): CheckResultJoinMonitorAndTeamRecord = CheckResult
        .innerJoin(Monitor)
        .innerJoin(Team)
        .leftJoin(File, { File.id }, { Team.imageId })
        .selectAll()
        .where {
            CheckResult.id eq id
        }.limit(1)
        .firstOrNull()
        ?.let {
            CheckResultJoinMonitorAndTeamRecord(
                checkResult = CheckResult.rowToCheckResultRecord(it),
                monitor = Monitor.rowToMonitorRecord(it),
                team = Team.rowToTeamRecord(it),
            )
        }.orThrowNotFound()

    fun getIdByPublicId(publicId: String): ULong = CheckResult.findIdByPublicIdOrThrow(publicId)

    fun getLastOppositeByMonitorIdAndStatus(monitorId: ULong, status: MonitorStatus): CheckResultRecord? =
        CheckResult.findLastOppositeByMonitorIdAndStatus(monitorId, status)

    fun getLatestByMonitorPublicIds(
        publicMonitorIds: Collection<String>,
        limit: Int,
    ): Map<String, List<CheckResultRecord>> = CheckResult.findLatestByMonitorPublicIds(publicMonitorIds, limit)

    fun getAllPaginated(
        pageable: Pageable,
        onlyChanges: Boolean,
        monitorId: ULong?,
        teamId: ULong?,
        userId: ULong?,
        statuses: List<MonitorStatus>?,
        hasNotification: Boolean?,
        start: Instant?,
        end: Instant?,
    ): Page<CheckResultJoinMonitorAndTeamRecord> = CheckResult.findAll(
        pageable = pageable,
        onlyChanges = onlyChanges,
        monitorId = monitorId,
        teamId = teamId,
        userId = userId,
        statuses = statuses,
        hasNotification = hasNotification,
        start = start,
        end = end,
    ) { monitorIds, count ->
        cacheLargeCount(listOf(monitorIds, onlyChanges, statuses, hasNotification, start, end), count)
    }

    /** Counting all checks of a monitor or team takes much longer than reading one page of them. */
    private fun cacheLargeCount(key: List<Any?>, count: () -> Long): Long {
        val cache = cacheManager.getCache(CHECK_RESULT_COUNT_CACHE_KEY) ?: return count()

        return cache.get(key)?.get() as Long?
            ?: count().also { if (it >= MIN_CACHED_COUNT) cache.put(key, it) }
    }

    fun getByStatusUpMonitorIdAndPickedUpBetween(
        monitorId: ULong,
        start: Instant,
        end: Instant,
    ): List<CheckMeasurementRecord> = CheckResult.findByStatusUpMonitorIdAndPickedUpBetween(monitorId, start, end)

    @Transactional
    fun deleteByTeamIdAndOlderThan(teamId: ULong, than: Instant): Int =
        CheckResult.deleteByTeamIdAndOlderThan(teamId, than)
}
