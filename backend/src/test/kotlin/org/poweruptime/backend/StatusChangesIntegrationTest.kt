package org.poweruptime.backend

import org.assertj.core.api.Assertions.assertThat
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.jupiter.api.Test
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ClearInitDatabase
import org.poweruptime.backend.core.dto.Pageable
import org.poweruptime.backend.features.maintenance.dto.CreateMaintenanceDto
import org.poweruptime.backend.features.maintenance.model.MaintenanceAlertBehavior
import org.poweruptime.backend.features.maintenance.model.MaintenanceNotificationEvent
import org.poweruptime.backend.features.maintenance.model.MaintenanceVisibility
import org.poweruptime.backend.features.maintenance.service.MaintenanceService
import org.poweruptime.backend.features.monitor.checker.MonitorCheckContext
import org.poweruptime.backend.features.monitor.checker.MonitorCheckExecutor
import org.poweruptime.backend.features.monitor.checker.MonitorCheckPersister
import org.poweruptime.backend.features.monitor.model.CheckResult
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.service.CheckResultService
import org.poweruptime.backend.features.monitor.service.MonitorService
import org.springframework.beans.factory.annotation.Autowired
import java.time.Instant

class StatusChangesIntegrationTest(
    @Autowired private val checks: CheckResultService,
    @Autowired private val executor: MonitorCheckExecutor,
    @Autowired private val persister: MonitorCheckPersister,
    @Autowired private val windows: MaintenanceService,
    @Autowired private val monitors: MonitorService,
) : BaseTestWithReusingContainers() {
    private val monitorId = "k6A6bEK7C9pC"
    private val now = Instant.now()

    private fun monitor() = monitors.getByPublicId(monitorId)

    private fun insertCheck(result: MonitorStatus) = transaction {
        CheckResult.insertAndGetId {
            it[CheckResult.monitorId] = monitor().id
            it[status] = result
            it[pickedUpAt] = Instant.now()
        }.value
    }

    private fun find(onlyChanges: Boolean) = checks.getAllPaginated(
        pageable = Pageable(sort = listOf("createdAt_desc")),
        onlyChanges = onlyChanges,
        monitorId = monitor().id,
        teamId = null,
        userId = null,
        statuses = listOf(MonitorStatus.MAINTENANCE),
        hasNotification = null,
        start = now,
        end = null,
    ).content.map { it.checkResult }

    @Test
    @ClearInitDatabase
    fun `only a maintenance that started is a status change, its announcement is not`() {
        val down = insertCheck(MonitorStatus.DOWN)
        windows.create(
            CreateMaintenanceDto(
                teamId = "4Lxhu5YKWPBr",
                monitorIds = listOf(monitorId),
                title = "Upgrade",
                internalDescription = null,
                startsAt = now.plusSeconds(300),
                endsAt = now.plusSeconds(600),
                timeZone = "Europe/Vienna",
                visibility = MaintenanceVisibility.PUBLIC,
                alertBehavior = MaintenanceAlertBehavior.SUPPRESS,
                reminderOffsetsMinutes = emptyList(),
                notificationEvents = listOf(MaintenanceNotificationEvent.SCHEDULED),
            ),
        )
        assertThat(find(onlyChanges = false).map { it.title }).containsExactly("Maintenance scheduled")
        assertThat(find(onlyChanges = true)).isEmpty()

        monitors.maintenance(monitor().id)
        val skipped = insertCheck(MonitorStatus.PENDING)
        val (_, monitor, team) = transaction { checks.getByIdJoinMonitorAndTeam(skipped) }
        val context = MonitorCheckContext(skipped, monitor, team, previousCheckResult = checks.getById(down))
        transaction { persister.saveCheckResult(skipped, executor.execute(checks.getById(skipped), context)) }

        assertThat(find(onlyChanges = true).map { it.id }).containsExactly(skipped)
    }
}
