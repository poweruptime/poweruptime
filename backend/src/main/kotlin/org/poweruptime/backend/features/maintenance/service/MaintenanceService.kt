package org.poweruptime.backend.features.maintenance.service

import org.jetbrains.exposed.v1.core.SortOrder
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.greater
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.isNotNull
import org.jetbrains.exposed.v1.core.isNull
import org.jetbrains.exposed.v1.core.lessEq
import org.jetbrains.exposed.v1.core.or
import org.jetbrains.exposed.v1.jdbc.andWhere
import org.jetbrains.exposed.v1.jdbc.batchInsert
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.select
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.update
import org.poweruptime.backend.core.domain.Page
import org.poweruptime.backend.core.domain.findIdByPublicIdOrThrow
import org.poweruptime.backend.core.dto.Pageable
import org.poweruptime.backend.core.exceptions.BadRequestException
import org.poweruptime.backend.core.exceptions.NotFoundException
import org.poweruptime.backend.core.utils.orThrowNotFound
import org.poweruptime.backend.features.maintenance.dto.CreateMaintenanceDto
import org.poweruptime.backend.features.maintenance.dto.EditActiveMaintenanceDto
import org.poweruptime.backend.features.maintenance.dto.UpdateMaintenanceDto
import org.poweruptime.backend.features.maintenance.model.Maintenance
import org.poweruptime.backend.features.maintenance.model.MaintenanceAlertBehavior
import org.poweruptime.backend.features.maintenance.model.MaintenanceMonitor
import org.poweruptime.backend.features.maintenance.model.MaintenanceNotificationEvent
import org.poweruptime.backend.features.maintenance.model.MaintenanceRecord
import org.poweruptime.backend.features.maintenance.model.MaintenanceUpdate
import org.poweruptime.backend.features.maintenance.model.MaintenanceState
import org.poweruptime.backend.features.maintenance.model.MaintenanceUpdateRecord
import org.poweruptime.backend.features.maintenance.model.MaintenanceVisibility
import org.poweruptime.backend.features.maintenance.model.rowToMaintenanceJoinMonitorRecord
import org.poweruptime.backend.features.maintenance.model.rowToMaintenanceRecord
import org.poweruptime.backend.features.monitor.model.CheckResult
import org.poweruptime.backend.features.monitor.model.Monitor
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.model.rowToCheckResultRecord
import org.poweruptime.backend.features.monitor.model.rowToMonitorRecord
import org.poweruptime.backend.features.monitor.service.MonitorService
import org.poweruptime.backend.features.monitor.service.ensureAllMonitorsInTeam
import org.poweruptime.backend.features.notification.service.NotificationService
import org.poweruptime.backend.features.notification.service.SubNotificationService
import org.poweruptime.backend.features.team.model.Team
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Instant
import java.time.ZoneId

@Service
@Transactional(readOnly = true)
class MaintenanceService(
    private val monitorService: MonitorService,
    private val notificationService: NotificationService,
    private val subNotificationService: SubNotificationService,
) {
    fun getIdByPublicId(publicId: String): ULong = Maintenance.findIdByPublicIdOrThrow(publicId)

    fun getByPublicId(publicId: String): MaintenanceRecord = lookup(publicId, lock = false).let {
        it.copy(updates = updatesFor(listOf(it.id))[it.id].orEmpty())
    }

    private fun updatesFor(ids: List<ULong>): Map<ULong, List<MaintenanceUpdateRecord>> {
        if (ids.isEmpty()) return emptyMap()
        return MaintenanceUpdate.selectAll()
            .where { MaintenanceUpdate.maintenanceId inList ids }
            .orderBy(MaintenanceUpdate.publishedAt to SortOrder.DESC, MaintenanceUpdate.id to SortOrder.DESC)
            .groupBy(
                { it[MaintenanceUpdate.maintenanceId] },
                {
                    MaintenanceUpdateRecord(
                        id = it[MaintenanceUpdate.publicId],
                        publishedAt = it[MaintenanceUpdate.publishedAt],
                        body = it[MaintenanceUpdate.body],
                    )
                },
            )
    }

    private fun lookup(publicId: String, lock: Boolean): MaintenanceRecord {
        val query = Maintenance.selectAll()
            .where { (Maintenance.publicId eq publicId) and Maintenance.deleted.isNull() }
        if (lock) query.forUpdate()
        return query.firstOrNull()?.let { Maintenance.rowToMaintenanceRecord(it) }.orThrowNotFound()
    }

    fun getMonitors(maintenanceId: ULong): List<MonitorRecord> = MaintenanceMonitor
        .innerJoin(Monitor)
        .selectAll()
        .where { MaintenanceMonitor.maintenanceId eq maintenanceId }
        .map { Monitor.rowToMonitorRecord(it) }

    private fun Maintenance.hasNotEnded(now: Instant) = endsAt.isNull() or (endsAt greater now)

    fun getAllPaginated(pageable: Pageable, teamId: ULong, state: MaintenanceState?): Page<MaintenanceRecord> {
        val now = Instant.now()
        val base = Maintenance
            .selectAll()
            .where { (Maintenance.teamId eq teamId) and Maintenance.deleted.isNull() }

        when (state) {
            MaintenanceState.UPCOMING -> base.andWhere { Maintenance.startsAt greater now }

            MaintenanceState.ACTIVE -> base.andWhere {
                (Maintenance.startsAt lessEq now) and Maintenance.hasNotEnded(now)
            }

            MaintenanceState.COMPLETED -> base.andWhere { Maintenance.endsAt lessEq now }

            null -> Unit
        }

        val total = base.count()
        val content = base
            .orderBy(Maintenance.startsAt, SortOrder.DESC)
            .limit(pageable.pageSize)
            .offset(pageable.offset)
            .map { Maintenance.rowToMaintenanceRecord(it) }

        val updates = updatesFor(content.map { it.id })
        return Page(content.map { it.copy(updates = updates[it.id].orEmpty()) }, pageable, total)
    }

    fun findActiveByMonitorId(monitorId: ULong, now: Instant = Instant.now()): MaintenanceRecord? = Maintenance
        .innerJoin(MaintenanceMonitor)
        .selectAll()
        .where {
            (MaintenanceMonitor.monitorId eq monitorId) and
                Maintenance.deleted.isNull() and
                (Maintenance.startedAt.isNotNull()) and
                Maintenance.endedAt.isNull() and
                (Maintenance.startsAt lessEq now) and
                Maintenance.hasNotEnded(now)
        }
        .orderBy(Maintenance.startsAt, SortOrder.ASC)
        .map { Maintenance.rowToMaintenanceRecord(it) }
        .minByOrNull { it.alertBehavior.ordinal }

    fun findPublicByStatusPageMonitorIds(monitorIds: List<ULong>, now: Instant = Instant.now()): PublicMaintenances {
        if (monitorIds.isEmpty()) {
            return PublicMaintenances()
        }

        val rows = Maintenance
            .innerJoin(MaintenanceMonitor)
            .innerJoin(Monitor)
            .selectAll()
            .where {
                (MaintenanceMonitor.monitorId inList monitorIds) and
                    (Maintenance.visibility eq MaintenanceVisibility.PUBLIC) and
                    Maintenance.deleted.isNull()
            }
            .orderBy(Maintenance.startsAt, SortOrder.DESC)
            .map { rowToMaintenanceJoinMonitorRecord(it) }

        val grouped = rows.groupBy { it.maintenance.publicId }
        val maintenances = grouped.values.map { joins ->
            joins.first().maintenance to joins.map { it.monitor }.distinctBy { it.id }
        }

        val (completed, pending) = maintenances.partition { (m) -> m.endsAt != null && m.endsAt <= now }
        val recent = completed.sortedByDescending { (m) -> m.endsAt }.take(10)
        val updates = updatesFor((pending + recent).map { it.first.id })
        fun withUpdates(entry: Pair<MaintenanceRecord, List<MonitorRecord>>) =
            entry.first.copy(updates = updates[entry.first.id].orEmpty()) to entry.second

        val (upcoming, active) = pending.sortedBy { it.first.startsAt }.partition { it.first.startsAt > now }
        return PublicMaintenances(
            upcoming = upcoming.map(::withUpdates),
            active = active.map(::withUpdates),
            completed = recent.map(::withUpdates),
        )
    }

    @Transactional
    fun create(dto: CreateMaintenanceDto): MaintenanceRecord {
        val startsAt = if (dto.startNow) {
            Instant.now()
        } else {
            dto.startsAt
                ?: throw BadRequestException("startsAt is required for scheduled maintenance")
        }
        val teamId = Team.findIdByPublicIdOrThrow(dto.teamId)
        validateTimes(startsAt, dto.endsAt, dto.timeZone)
        val monitors = validateMonitors(teamId, dto.monitorIds)

        val maintenance = Maintenance.insertAndGetId {
            it[Maintenance.teamId] = teamId
            it[Maintenance.name] = dto.title
            it[Maintenance.internalDescription] = dto.internalDescription
            it[Maintenance.publicDescription] = dto.publicDescription
            it[Maintenance.startsAt] = startsAt
            it[Maintenance.endsAt] = dto.endsAt
            it[Maintenance.timeZone] = dto.timeZone
            it[Maintenance.visibility] = dto.visibility
            it[Maintenance.alertBehavior] = dto.alertBehavior
            it[Maintenance.notificationEvents] = dto.notificationEvents.distinct().map { event -> event.name }
            it[Maintenance.reminderOffsetsMinutes] = normalizeReminderOffsets(dto.reminderOffsetsMinutes)
            it[Maintenance.reminderSentOffsetsMinutes] = emptyList()
        }.let { getById(it.value) }

        replaceMonitors(maintenance.id, monitors)

        if (MaintenanceNotificationEvent.SCHEDULED in dto.notificationEvents) {
            sendMaintenanceNotifications(maintenance, monitors, "Maintenance scheduled")
            markScheduledNotified(maintenance.id)
        }

        if (!startsAt.isAfter(Instant.now())) {
            processDueMaintenances()
        }

        return getById(maintenance.id)
    }

    @Transactional
    fun update(dto: UpdateMaintenanceDto): MaintenanceRecord {
        val old = lookup(dto.id, lock = true)
        if (old.startedAt != null) {
            throw BadRequestException("Started maintenance cannot be edited")
        }
        validateTimes(dto.startsAt, dto.endsAt, dto.timeZone)
        val monitors = validateMonitors(old.teamId, dto.monitorIds)

        Maintenance.update({ Maintenance.id eq old.id }) {
            it[name] = dto.title
            it[internalDescription] = dto.internalDescription
            it[publicDescription] = dto.publicDescription
            it[startsAt] = dto.startsAt
            it[endsAt] = dto.endsAt
            it[timeZone] = dto.timeZone
            it[visibility] = dto.visibility
            it[alertBehavior] = dto.alertBehavior
            it[Maintenance.notificationEvents] = dto.notificationEvents.distinct().map { event -> event.name }
            it[reminderOffsetsMinutes] = normalizeReminderOffsets(dto.reminderOffsetsMinutes)
            it[reminderSentOffsetsMinutes] = emptyList()
        }
        replaceMonitors(old.id, monitors)
        if (dto.startsAt <= Instant.now()) processDueMaintenances()
        return getByPublicId(dto.id)
    }

    private fun activeWindow(publicId: String, now: Instant): MaintenanceRecord {
        val window = lookup(publicId, lock = true)
        if (window.startedAt == null || window.endedAt != null || (window.endsAt != null && window.endsAt <= now)) {
            throw BadRequestException("Maintenance is not active")
        }
        return window
    }

    @Transactional
    fun editActive(publicId: String, dto: EditActiveMaintenanceDto) {
        val window = activeWindow(publicId, Instant.now())
        validateTimes(window.startsAt, dto.endsAt, window.timeZone)
        if (dto.endsAt != null && window.endsAt != null && dto.endsAt < window.endsAt) {
            throw BadRequestException("The new end must not be earlier than the current end")
        }
        Maintenance.update({ Maintenance.id eq window.id }) {
            it[endsAt] = dto.endsAt
            it[internalDescription] = dto.internalDescription
            it[publicDescription] = dto.publicDescription
        }
    }

    @Transactional
    fun finish(publicId: String) {
        val now = Instant.now()
        val window = activeWindow(publicId, now)
        Maintenance.update({ Maintenance.id eq window.id }) { it[endsAt] = now }
        complete(window, now)
    }

    private fun publicWindow(publicId: String): MaintenanceRecord {
        val window = lookup(publicId, lock = true)
        if (window.visibility != MaintenanceVisibility.PUBLIC) {
            throw BadRequestException("Updates require a public maintenance window")
        }
        return window
    }

    @Transactional
    fun publish(publicId: String, html: String) {
        val window = publicWindow(publicId)
        if (html.isBlank()) throw BadRequestException("Update text is required")
        MaintenanceUpdate.insertAndGetId {
            it[maintenanceId] = window.id
            it[publishedAt] = Instant.now()
            it[body] = html
        }
    }

    private fun updateInWindow(windowId: ULong, updateId: String) =
        (MaintenanceUpdate.maintenanceId eq windowId) and (MaintenanceUpdate.publicId eq updateId)

    @Transactional
    fun editUpdate(publicId: String, updateId: String, html: String) {
        val window = publicWindow(publicId)
        if (html.isBlank()) throw BadRequestException("Update text is required")
        val changed = MaintenanceUpdate.update({ updateInWindow(window.id, updateId) }) {
            it[body] = html
        }
        if (changed == 0) throw NotFoundException("Maintenance update not found")
    }

    @Transactional
    fun deleteUpdate(publicId: String, updateId: String) {
        val window = publicWindow(publicId)
        val deleted = MaintenanceUpdate.deleteWhere { updateInWindow(window.id, updateId) }
        if (deleted == 0) throw NotFoundException("Maintenance update not found")
    }

    @Transactional
    fun delete(publicId: String) {
        val maintenance = lookup(publicId, lock = true)
        Maintenance.update({ Maintenance.id eq maintenance.id }) {
            it[deleted] = Instant.now()
        }
        if (maintenance.startedAt != null && maintenance.endedAt == null) {
            releaseMonitors(getMonitors(maintenance.id), Instant.now())
        }
    }

    @Transactional
    fun processDueMaintenances(now: Instant = Instant.now()) {
        sendDueReminders(now)
        startDueMaintenances(now)
        endDueMaintenances(now)
    }

    private fun startDueMaintenances(now: Instant) {
        val due = Maintenance
            .selectAll()
            .where {
                Maintenance.deleted.isNull() and
                    Maintenance.startedAt.isNull() and
                    (Maintenance.startsAt lessEq now)
            }
            .orderBy(Maintenance.id)
            .forUpdate()
            .map { Maintenance.rowToMaintenanceRecord(it) }

        due.forEach { maintenance ->
            val monitors = getMonitors(maintenance.id)
            if (maintenance.endsAt != null && maintenance.endsAt <= now) {
                Maintenance.update({ Maintenance.id eq maintenance.id }) {
                    it[startedAt] = maintenance.startsAt
                    it[endedAt] = now
                }
                return@forEach
            }
            if (maintenance.alertBehavior == MaintenanceAlertBehavior.SUPPRESS) {
                Monitor.update({
                    (Monitor.id inList monitors.map { it.id }) and
                        (Monitor.status inList listOf(MonitorStatus.UP, MonitorStatus.DOWN, MonitorStatus.PENDING))
                }) {
                    it[status] = MonitorStatus.MAINTENANCE
                    it[scheduledMaintenance] = true
                }
            }
            Maintenance.update({ Maintenance.id eq maintenance.id }) {
                it[startedAt] = now
            }
            if (MaintenanceNotificationEvent.STARTED in maintenance.notificationEvents) {
                sendMaintenanceNotifications(maintenance, monitors, "Maintenance started")
                Maintenance.update({ Maintenance.id eq maintenance.id }) {
                    it[startedNotifiedAt] = now
                }
            }
        }
    }

    private fun endDueMaintenances(now: Instant) {
        val due = Maintenance
            .selectAll()
            .where {
                Maintenance.deleted.isNull() and
                    Maintenance.startedAt.isNotNull() and
                    Maintenance.endedAt.isNull() and
                    (Maintenance.endsAt lessEq now)
            }
            .orderBy(Maintenance.id)
            .forUpdate()
            .map { Maintenance.rowToMaintenanceRecord(it) }

        due.forEach { complete(it, now) }
    }

    private fun complete(maintenance: MaintenanceRecord, now: Instant) {
        val monitors = getMonitors(maintenance.id)
        Maintenance.update({ Maintenance.id eq maintenance.id }) {
            it[endedAt] = now
        }
        releaseMonitors(monitors, now)
        if (MaintenanceNotificationEvent.ENDED in maintenance.notificationEvents) {
            sendMaintenanceNotifications(maintenance, monitors, "Maintenance ended")
            Maintenance.update({ Maintenance.id eq maintenance.id }) {
                it[endedNotifiedAt] = now
            }
        }
    }

    private fun releaseMonitors(monitors: List<MonitorRecord>, now: Instant) {
        // Serialize overlapping cancellations before checking which windows still own the pause.
        val owned = Monitor.select(Monitor.id)
            .where {
                (Monitor.id inList monitors.map { it.id }) and
                    (Monitor.scheduledMaintenance eq true) and (Monitor.status eq MonitorStatus.MAINTENANCE)
            }
            .orderBy(Monitor.id)
            .forUpdate()
            .map { it[Monitor.id].value }
        if (owned.isEmpty()) return
        val stillSuppressed = Maintenance.innerJoin(MaintenanceMonitor)
            .select(MaintenanceMonitor.monitorId)
            .where {
                (MaintenanceMonitor.monitorId inList owned) and Maintenance.deleted.isNull() and
                    Maintenance.startedAt.isNotNull() and Maintenance.endedAt.isNull() and
                    (Maintenance.alertBehavior eq MaintenanceAlertBehavior.SUPPRESS) and
                    (Maintenance.startsAt lessEq now) and Maintenance.hasNotEnded(now)
            }
            .map { it[MaintenanceMonitor.monitorId] }
            .toSet()
        val release = owned - stillSuppressed
        if (release.isNotEmpty()) {
            Monitor.update({ Monitor.id inList release }) {
                it[status] = MonitorStatus.PENDING
                it[scheduledMaintenance] = false
            }
        }
    }

    private fun sendDueReminders(now: Instant) {
        val upcoming = Maintenance
            .selectAll()
            .where {
                Maintenance.deleted.isNull() and
                    Maintenance.startedAt.isNull() and
                    (Maintenance.startsAt greater now)
            }
            .orderBy(Maintenance.id)
            .forUpdate()
            .map { Maintenance.rowToMaintenanceRecord(it) }

        upcoming.forEach { maintenance ->
            val dueOffsets = maintenance.reminderOffsetsMinutes
                .filterNot { maintenance.reminderSentOffsetsMinutes.contains(it) }
                .filter { maintenance.startsAt.minusSeconds(it.toLong() * 60) <= now }

            if (dueOffsets.isEmpty()) {
                return@forEach
            }

            sendMaintenanceNotifications(
                maintenance,
                getMonitors(maintenance.id),
                "Maintenance starts in ${dueOffsets.min()} minutes",
            )
            Maintenance.update({ Maintenance.id eq maintenance.id }) {
                it[reminderSentOffsetsMinutes] = (maintenance.reminderSentOffsetsMinutes + dueOffsets).distinct()
            }
        }
    }

    private fun sendMaintenanceNotifications(
        maintenance: MaintenanceRecord,
        monitors: List<MonitorRecord>,
        title: String,
    ) {
        monitors.forEach { monitor ->
            val checkResultId = CheckResult.insertAndGetId {
                it[monitorId] = monitor.id
                it[status] = MonitorStatus.MAINTENANCE
                it[previousStatus] = monitor.status
                it[pickedUpAt] = Instant.now()
                it[checkedAt] = Instant.now()
                it[CheckResult.maintenanceId] = maintenance.id
                it[CheckResult.title] = title
                it[message] = maintenance.title
            }.value
            val checkResult = CheckResult.rowToCheckResultRecord(
                CheckResult.selectAll().where { CheckResult.id eq checkResultId }.first(),
            )
            val notificationJoin = notificationService.send(monitor.id, checkResult, maintenance.id)
            subNotificationService.getByNotificationId(notificationJoin.notification.id).forEach {
                subNotificationService.queueNotification(it.subNotification.id)
            }
        }
    }

    private fun validateTimes(startsAt: Instant, endsAt: Instant?, timeZone: String) {
        if (timeZone !in ZoneId.getAvailableZoneIds()) {
            throw BadRequestException("Unknown time zone")
        }
        if (endsAt == null) return
        if (!endsAt.isAfter(Instant.now())) {
            throw BadRequestException("Maintenance must end in the future")
        }
        if (!endsAt.isAfter(startsAt)) {
            throw BadRequestException("endsAt must be after startsAt")
        }
    }

    private fun validateMonitors(teamId: ULong, publicMonitorIds: List<String>): List<MonitorRecord> {
        if (publicMonitorIds.isEmpty()) {
            throw BadRequestException("At least one monitor is required")
        }
        val monitors = monitorService.getByPublicId(publicMonitorIds).filter { it.deleted == null }
        if (monitors.size != publicMonitorIds.toSet().size) {
            throw BadRequestException("Monitor not found")
        }
        if (!monitors.ensureAllMonitorsInTeam(teamId)) {
            throw BadRequestException("All monitors should be in the same team as the maintenance")
        }
        return monitors
    }

    private fun replaceMonitors(maintenanceId: ULong, monitors: List<MonitorRecord>) {
        MaintenanceMonitor.deleteWhere { MaintenanceMonitor.maintenanceId eq maintenanceId }
        MaintenanceMonitor.batchInsert(monitors) { monitor ->
            this[MaintenanceMonitor.maintenanceId] = maintenanceId
            this[MaintenanceMonitor.monitorId] = monitor.id
        }
    }

    private fun getById(id: ULong): MaintenanceRecord = Maintenance
        .selectAll()
        .where { Maintenance.id eq id }
        .limit(1)
        .firstOrNull()
        ?.let { Maintenance.rowToMaintenanceRecord(it) }
        .orThrowNotFound()

    private fun markScheduledNotified(id: ULong) {
        Maintenance.update({ Maintenance.id eq id }) {
            it[scheduledNotifiedAt] = Instant.now()
        }
    }

    private fun normalizeReminderOffsets(offsets: List<Int>): List<Int> = offsets
        .filter { it > 0 }
        .distinct()
        .sortedDescending()
}

data class PublicMaintenances(
    val upcoming: List<Pair<MaintenanceRecord, List<MonitorRecord>>> = emptyList(),
    val active: List<Pair<MaintenanceRecord, List<MonitorRecord>>> = emptyList(),
    val completed: List<Pair<MaintenanceRecord, List<MonitorRecord>>> = emptyList(),
)
