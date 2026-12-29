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
import org.poweruptime.backend.features.maintenance.dto.EditActiveMaintenanceDto
import org.poweruptime.backend.features.maintenance.dto.PublicMaintenanceResponse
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
import org.poweruptime.backend.features.statusPage.dto.CreateStatusPageDto
import org.poweruptime.backend.features.statusPage.dto.StatusPageGroupDto
import org.poweruptime.backend.features.statusPage.service.StatusPageService
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.test.web.servlet.MockMvc
import org.springframework.http.MediaType
import org.springframework.test.web.servlet.delete
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.post
import org.springframework.test.web.servlet.put
import java.time.Instant

class MaintenanceIntegrationTest(
    @Autowired private val pages: StatusPageService,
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
        internalDescription = null,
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

    @Test
    @ClearInitDatabase
    @MockUser
    fun `indefinite maintenance survives the scheduler and can be finished without deleting history`() {
        val active = windows.create(window.copy(endsAt = null))
        windows.processDueMaintenances(now.plusSeconds(86400))
        assertThat(windows.findActiveByMonitorId(monitor().id, now.plusSeconds(86400))?.id).isEqualTo(active.id)
        assertThat(monitor().status).isEqualTo(MonitorStatus.MAINTENANCE)
        mockMvc.post("/v1/maintenance/${active.publicId}/finish").andExpect { status { isNoContent() } }
        val finished = windows.getByPublicId(active.publicId)
        assertThat(finished.endedAt).isNotNull().isEqualTo(finished.endsAt)
        assertThat(monitor().status).isEqualTo(MonitorStatus.PENDING)
        assertThat(windows.findPublicByStatusPageMonitorIds(listOf(monitor().id)).completed).hasSize(1)
        assertThrows<BadRequestException> { windows.finish(active.publicId) }
    }

    @Test
    @ClearInitDatabase
    fun `an extension delays completion and an open window keeps overlapping checks suppressed`() {
        val active = windows.create(window)
        val edit = EditActiveMaintenanceDto(now.plusSeconds(1200), null, null)
        windows.editActive(active.publicId, edit)
        assertThrows<BadRequestException> { windows.editActive(active.publicId, edit.copy(endsAt = window.endsAt)) }
        windows.processDueMaintenances(now.plusSeconds(601))
        assertThat(monitor().status).isEqualTo(MonitorStatus.MAINTENANCE)
        val overlap = windows.create(window.copy(endsAt = null))
        windows.processDueMaintenances(now.plusSeconds(1201))
        assertThat(monitor().status).isEqualTo(MonitorStatus.MAINTENANCE)
        windows.editActive(overlap.publicId, edit)
        windows.processDueMaintenances(now.plusSeconds(1202))
        assertThat(monitor().status).isEqualTo(MonitorStatus.PENDING)
    }

    @Test
    @ClearInitDatabase
    @MockUser
    fun `public timeline preserves the announcement and never falls back to private notes`() {
        val active = windows.create(window.copy(internalDescription = "<p>Private</p>"))
        fun published(): PublicMaintenanceResponse {
            val (record, affected) = windows.findPublicByStatusPageMonitorIds(listOf(monitor().id)).active.single()
            return PublicMaintenanceResponse(record, affected)
        }
        assertThat(published().description).isNull()
        val path = "/v1/maintenance/${active.publicId}"
        mockMvc.put("$path/active") {
            contentType = MediaType.APPLICATION_JSON
            content = """{"internalDescription":"<p>Private</p>","publicDescription":"<p>Announcement</p>","endsAt":null}"""
        }.andExpect { status { isOk() } }
        mockMvc.get(path).andExpect {
            jsonPath("$.internalDescription") { value("<p>Private</p>") }
            jsonPath("$.description") { doesNotExist() }
            jsonPath("$.state") { value("ACTIVE") }
        }
        for (text in listOf("First", "Second")) {
            mockMvc.post("$path/updates") {
                contentType = MediaType.APPLICATION_JSON
                content = """{"body":"<p>$text</p>"}"""
            }.andExpect { status { isOk() } }
        }
        val result = published()
        assertThat(result.description).isEqualTo("<p>Announcement</p>")
        val ids = result.updates.map { it.id }
        assertThat(ids).hasSize(2).doesNotHaveDuplicates().doesNotContain("")
        assertThat(windows.getByPublicId(active.publicId).updates.map { it.id }).isEqualTo(ids)
        assertThat(result.updates.map { it.body }).containsExactly("<p>Second</p>", "<p>First</p>")
        assertThat(result.updates.first().publishedAt).isAfterOrEqualTo(result.updates.last().publishedAt)
        assertThat(windows.getByPublicId(active.publicId).internalDescription).isEqualTo("<p>Private</p>")
        val internal = windows.create(window.copy(visibility = MaintenanceVisibility.INTERNAL))
        assertThrows<BadRequestException> { windows.publish(internal.publicId, "No") }
    }

    @Test
    @ClearInitDatabase
    @MockUser(MockUsers.USER2)
    fun `members cannot publish extend or finish`() {
        val path = "/v1/maintenance/${windows.create(window).publicId}"
        mockMvc.post("$path/updates") {
            contentType = MediaType.APPLICATION_JSON
            content = """{"body":"Test"}"""
        }.andExpect { status { isForbidden() } }
        mockMvc.put("$path/active") {
            contentType = MediaType.APPLICATION_JSON
            content = """{"endsAt":null}"""
        }.andExpect { status { isForbidden() } }
        mockMvc.post("$path/finish").andExpect { status { isForbidden() } }
    }

    @Test
    @ClearInitDatabase
    fun `anonymous status page shows only public HTML and retains updates on completion`() {
        pages.create(
            CreateStatusPageDto(
                teamId = window.teamId,
                name = "Maintenance test",
                slug = "maintenance-test",
                groups = listOf(StatusPageGroupDto(name = "Servers", description = null, monitorIds = listOf(monitorId))),
                description = null,
                footer = null,
                imageId = null,
                domainNames = emptySet(),
            ),
        )
        val active = windows.create(
            window.copy(endsAt = null, internalDescription = "<p>Confidential</p>", publicDescription = "<b>Planned</b>"),
        )
        windows.publish(active.publicId, "<p>Working</p>")
        windows.create(window.copy(title = "Hidden window", visibility = MaintenanceVisibility.INTERNAL))
        fun verify(state: String) {
            val result = mockMvc.get("/v1/public/status-page/maintenance-test").andExpect {
                status { isOk() }
                jsonPath("$.${state}Maintenances[0].state") { value(state.uppercase()) }
                jsonPath("$.${state}Maintenances[0].internalDescription") { doesNotExist() }
                jsonPath("$.${state}Maintenances[0].description") { value("<b>Planned</b>") }
                jsonPath("$.${state}Maintenances[0].updates[0].body") { value("<p>Working</p>") }
            }.andReturn()
            assertThat(result.response.contentAsString).doesNotContain("Confidential", "Hidden window")
        }
        verify("active")
        windows.finish(active.publicId)
        verify("completed")
    }

    @Test
    @ClearInitDatabase
    @MockUser
    fun `API accepts omitted end time and lists open windows as active`() {
        val upcoming = windows.create(window.copy(startsAt = now.plusSeconds(300)))
        mockMvc.get("/v1/maintenance/${upcoming.publicId}").andExpect {
            jsonPath("$.state") { value("UPCOMING") }
        }
        mockMvc.post("/v1/maintenance") {
            contentType = MediaType.APPLICATION_JSON
            content = """
                {
                    "teamId": "${window.teamId}", "monitorIds": ["$monitorId"], "title": "Open window",
                    "startNow": true, "timeZone": "UTC", "visibility": "PUBLIC", "alertBehavior": "SUPPRESS",
                    "notifyStarted": false, "notifyEnded": false
                }
            """.trimIndent()
        }.andExpect { status { isCreated() } }
        mockMvc.get("/v1/maintenance?teamId=${window.teamId}&state=ACTIVE").andExpect {
            status { isOk() }
            jsonPath("$.data[0].state") { value("ACTIVE") }
            jsonPath("$.data[0].title") { value("Open window") }
            jsonPath("$.data[0].endsAt") { doesNotExist() }
        }
    }
}
