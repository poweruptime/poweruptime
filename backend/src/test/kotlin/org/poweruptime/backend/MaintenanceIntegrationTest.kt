package org.poweruptime.backend

import org.assertj.core.api.Assertions.assertThat
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ClearInitDatabase
import org.poweruptime.backend.core.MockUser
import org.poweruptime.backend.core.MockUsers
import org.poweruptime.backend.core.exceptions.BadRequestException
import org.poweruptime.backend.core.exceptions.NotFoundException
import org.poweruptime.backend.features.maintenance.dto.CreateMaintenanceDto
import org.poweruptime.backend.features.maintenance.model.MaintenanceAlertBehavior
import org.poweruptime.backend.features.maintenance.model.MaintenanceVisibility
import org.poweruptime.backend.features.maintenance.service.MaintenanceService
import org.poweruptime.backend.features.monitor.checker.MonitorCheckContext
import org.poweruptime.backend.features.monitor.checker.MonitorNotificationHandler
import org.poweruptime.backend.features.monitor.model.CheckResult
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.service.CheckResultService
import org.poweruptime.backend.features.monitor.service.MonitorService
import org.poweruptime.backend.features.notification.model.Notification
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.delete
import java.time.Instant

class MaintenanceIntegrationTest(
    @Autowired private val mockMvc: MockMvc,
    @Autowired private val handler: MonitorNotificationHandler,
    @Autowired private val checks: CheckResultService,
    @Autowired private val windows: MaintenanceService,
    @Autowired private val monitors: MonitorService,
) : BaseTestWithReusingContainers() {
    private val monitorId = "k6A6bEK7C9pC"
    private val now = Instant.now()
    private val window = CreateMaintenanceDto(
        teamId = "4Lxhu5YKWPBr",
        monitorIds = listOf(monitorId),
        title = "Upgrade",
        description = null,
        startsAt = now.minusSeconds(5),
        endsAt = now.plusSeconds(600),
        timeZone = "Europe/Vienna",
        visibility = MaintenanceVisibility.PUBLIC,
        alertBehavior = MaintenanceAlertBehavior.SUPPRESS,
        notifyStarted = false,
        notifyEnded = false,
        reminderOffsetsMinutes = emptyList(),
    )

    private fun monitor() = monitors.getByPublicId(monitorId)

    @Test
    @ClearInitDatabase
    fun `only the last overlapping suppression releases a monitor`() {
        windows.create(window)
        val later = windows.create(window.copy(endsAt = now.plusSeconds(900)))
        assertThat(monitor().status).isEqualTo(MonitorStatus.MAINTENANCE)
        windows.processDueMaintenances(now.plusSeconds(610))
        assertThat(monitor().status).isEqualTo(MonitorStatus.MAINTENANCE)
        windows.delete(later.publicId)
        assertThat(monitor().status).isEqualTo(MonitorStatus.PENDING)
    }

    @Test
    @ClearInitDatabase
    fun `paused and manually maintained monitors retain their status`() {
        monitors.pause(monitor().id)
        windows.create(window)
        assertThat(monitor().status).isEqualTo(MonitorStatus.PAUSED)
        windows.processDueMaintenances(now.plusSeconds(610))
        assertThat(monitor().status).isEqualTo(MonitorStatus.PAUSED)
        monitors.maintenance(monitor().id)
        windows.delete(windows.create(window).publicId)
        assertThat(monitor().status).isEqualTo(MonitorStatus.MAINTENANCE)
    }

    @Test
    @ClearInitDatabase
    fun `alert policy is most restrictive first and non suppressing windows keep checks running`() {
        val status = monitor().status
        val allow = windows.create(window.copy(alertBehavior = MaintenanceAlertBehavior.ALLOW))
        val info = windows.create(window.copy(alertBehavior = MaintenanceAlertBehavior.DOWNGRADE))
        assertThat(monitor().status).isEqualTo(status)
        fun active() = windows.findActiveByMonitorId(monitor().id)?.publicId
        assertThat(active()).isEqualTo(info.publicId)
        val suppress = windows.create(window)
        assertThat(active()).isEqualTo(suppress.publicId)
        windows.delete(suppress.publicId)
        assertThat(monitor().status).isEqualTo(MonitorStatus.PENDING)
        windows.delete(info.publicId)
        assertThat(active()).isEqualTo(allow.publicId)
    }

    @Test
    @ClearInitDatabase
    fun `scheduled maintenance starts and ends once`() {
        windows.create(window.copy(startsAt = now.plusSeconds(60)))
        assertThat(monitor().status).isNotEqualTo(MonitorStatus.MAINTENANCE)
        windows.processDueMaintenances(now.plusSeconds(61))
        assertThat(monitor().status).isEqualTo(MonitorStatus.MAINTENANCE)
        windows.processDueMaintenances(now.plusSeconds(610))
        assertThat(monitor().status).isEqualTo(MonitorStatus.PENDING)
        assertThrows<BadRequestException> { windows.create(window.copy(timeZone = "Invalid/Zone")) }
    }

    @Test
    @ClearInitDatabase
    @MockUser
    fun `admin can cancel active maintenance through the API`() {
        val active = windows.create(window)
        mockMvc.delete("/v1/maintenance/${active.publicId}").andExpect { status { isOk() } }
        assertThrows<NotFoundException> { windows.getByPublicId(active.publicId) }
        assertThat(monitor().status).isEqualTo(MonitorStatus.PENDING)
    }

    @Test
    @ClearInitDatabase
    @MockUser(MockUsers.USER2)
    fun `members cannot delete maintenance`() {
        val active = windows.create(window)
        mockMvc.delete("/v1/maintenance/${active.publicId}").andExpect { status { isForbidden() } }
        assertThat(monitor().status).isEqualTo(MonitorStatus.MAINTENANCE)
    }

    @Test
    @ClearInitDatabase
    fun `alerts follow the window policy without changing measured downtime`() {
        for (policy in MaintenanceAlertBehavior.entries) {
            val active = windows.create(window.copy(alertBehavior = policy))
            transaction {
                val monitor = monitor().copy(status = MonitorStatus.DOWN)
                val team = monitors.getJoinTeamById(monitor.id).team
                val id = CheckResult.insertAndGetId {
                    it[CheckResult.monitorId] = monitor.id
                    it[status] = MonitorStatus.DOWN
                    it[title] = "Unreachable"
                    it[pickedUpAt] = now
                    it[checkedAt] = now
                }.value
                val check = checks.getById(id)
                handler.handleNotifications(
                    monitor, check, team, MonitorStatus.UP, MonitorCheckContext(id, monitor, team, null),
                )
                val alert = Notification.selectAll().where { Notification.checkResultId eq id }.singleOrNull()
                when (policy) {
                    MaintenanceAlertBehavior.SUPPRESS -> assertThat(alert).isNull()
                    MaintenanceAlertBehavior.DOWNGRADE -> assertThat(alert!![Notification.status])
                        .isEqualTo(MonitorStatus.MAINTENANCE)
                    MaintenanceAlertBehavior.ALLOW -> assertThat(alert!![Notification.status])
                        .isEqualTo(MonitorStatus.DOWN)
                }
                if (alert != null) assertThat(alert[Notification.maintenanceId]).isEqualTo(active.id)
                assertThat(checks.getById(id).status).isEqualTo(MonitorStatus.DOWN)
            }
            windows.delete(active.publicId)
        }
    }
}
