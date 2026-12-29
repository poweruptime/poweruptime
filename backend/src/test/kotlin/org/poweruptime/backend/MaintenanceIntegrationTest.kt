package org.poweruptime.backend

import org.assertj.core.api.Assertions.assertThat
import org.jetbrains.exposed.v1.core.SortOrder
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.isNull
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.mockito.Mockito
import org.poweruptime.backend.amqp.RabbitMQ
import org.poweruptime.backend.amqp.RabbitMQService
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ClearInitDatabase
import org.poweruptime.backend.core.MockUser
import org.poweruptime.backend.core.MockUsers
import org.poweruptime.backend.core.exceptions.BadRequestException
import org.poweruptime.backend.core.exceptions.NotFoundException
import org.poweruptime.backend.features.maintenance.dto.CreateMaintenanceDto
import org.poweruptime.backend.features.maintenance.dto.EditActiveMaintenanceDto
import org.poweruptime.backend.features.maintenance.dto.PublicMaintenanceResponse
import org.poweruptime.backend.features.maintenance.dto.UpdateMaintenanceDto
import org.poweruptime.backend.features.maintenance.model.MaintenanceAlertBehavior
import org.poweruptime.backend.features.maintenance.model.MaintenanceNotificationEvent
import org.poweruptime.backend.features.maintenance.model.MaintenanceRecord
import org.poweruptime.backend.features.maintenance.model.MaintenanceVisibility
import org.poweruptime.backend.features.maintenance.service.MaintenanceService
import org.poweruptime.backend.features.monitor.checker.MonitorCheckContext
import org.poweruptime.backend.features.monitor.checker.MonitorNotificationHandler
import org.poweruptime.backend.features.monitor.domain.findByMonitorIdAndPickedUpBetween
import org.poweruptime.backend.features.monitor.model.CheckResult
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.service.CheckResultService
import org.poweruptime.backend.features.monitor.service.CheckResultStatisticsService
import org.poweruptime.backend.features.monitor.service.MonitorService
import org.poweruptime.backend.features.monitor.service.calculateUptimeFromCheckResults
import org.poweruptime.backend.features.monitor.service.myFormat
import org.poweruptime.backend.features.notification.NotificationListener
import org.poweruptime.backend.features.notification.model.MonitorNotificationMethod
import org.poweruptime.backend.features.notification.model.Notification
import org.poweruptime.backend.features.notification.model.SubNotification
import org.poweruptime.backend.features.notification.service.SubNotificationService
import org.poweruptime.backend.features.statusPage.dto.CreateStatusPageDto
import org.poweruptime.backend.features.statusPage.dto.StatusPageGroupDto
import org.poweruptime.backend.features.statusPage.service.StatusPageService
import org.springframework.amqp.AmqpException
import org.springframework.amqp.core.BindingBuilder
import org.springframework.amqp.core.FanoutExchange
import org.springframework.amqp.core.Queue
import org.springframework.amqp.rabbit.core.RabbitAdmin
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.MediaType
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.delete
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.post
import org.springframework.test.web.servlet.put
import org.springframework.transaction.PlatformTransactionManager
import org.springframework.transaction.support.TransactionTemplate
import java.time.Instant
import java.util.concurrent.CompletableFuture
import java.util.concurrent.TimeUnit
import java.util.concurrent.TimeoutException

class MaintenanceIntegrationTest(
    @Autowired private val pages: StatusPageService,
    @Autowired private val mockMvc: MockMvc,
    @Autowired private val handler: MonitorNotificationHandler,
    @Autowired private val checks: CheckResultService,
    @Autowired private val windows: MaintenanceService,
    @Autowired private val monitors: MonitorService,
    @Autowired private val statistics: CheckResultStatisticsService,
    @Autowired private val transactionManager: PlatformTransactionManager,
    @Autowired private val rabbitAdmin: RabbitAdmin,
    @Autowired private val subNotifications: SubNotificationService,
    @Autowired private val listener: NotificationListener,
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
                    monitor,
                    check,
                    team,
                    MonitorStatus.UP,
                    MonitorCheckContext(id, monitor, team, null),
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
            content = """
                {
                    "internalDescription": "<p>Private</p>", "publicDescription": "<p>Announcement</p>", "endsAt": null
                }
            """.trimIndent()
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
                groups = listOf(
                    StatusPageGroupDto(name = "Servers", description = null, monitorIds = listOf(monitorId)),
                ),
                description = null,
                footer = null,
                imageId = null,
                domainNames = emptySet(),
            ),
        )
        val active = windows.create(
            window.copy(
                endsAt = null,
                internalDescription = "<p>Confidential</p>",
                publicDescription = "<b>Planned</b>",
            ),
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
                    "startNow": true, "timeZone": "UTC", "visibility": "PUBLIC", "alertBehavior": "SUPPRESS"
                }
            """.trimIndent()
        }.andExpect {
            status { isCreated() }
            jsonPath("$.notificationEvents") { isEmpty() }
            jsonPath("$.notifyStarted") { doesNotExist() }
        }
        mockMvc.get("/v1/maintenance?teamId=${window.teamId}&state=ACTIVE").andExpect {
            status { isOk() }
            jsonPath("$.data[0].state") { value("ACTIVE") }
            jsonPath("$.data[0].title") { value("Open window") }
            jsonPath("$.data[0].endsAt") { doesNotExist() }
        }
    }

    @Test
    @ClearInitDatabase
    @MockUser
    fun `admin edits and deletes only the specified update in its own window`() {
        val id = windows.create(window).publicId
        val other = windows.create(window).publicId
        windows.publish(id, "<p>Original</p>")
        windows.publish(id, "<p>Latest</p>")
        val (latest, original) = windows.getByPublicId(id).updates
        val path = "/v1/maintenance/$id/updates/${original.id}"
        val wrongPath = "/v1/maintenance/$other/updates/${original.id}"
        fun edit(url: String, text: String) = mockMvc.put(url) {
            contentType = MediaType.APPLICATION_JSON
            content = """{"body":"$text"}"""
        }
        edit(wrongPath, "Wrong window").andExpect { status { isNotFound() } }
        mockMvc.delete(wrongPath).andExpect { status { isNotFound() } }
        edit(path, "  ").andExpect { status { isBadRequest() } }
        edit(path, "<b>Corrected</b>").andExpect {
            status { isOk() }
            jsonPath("$.updates[1].body") { value("<b>Corrected</b>") }
        }
        fun timeline() = windows.findPublicByStatusPageMonitorIds(listOf(monitor().id))
            .active.single { it.first.publicId == id }.first.updates
        assertThat(timeline()).containsExactly(latest, original.copy(body = "<b>Corrected</b>"))
        mockMvc.delete(path).andExpect { status { isNoContent() } }
        assertThat(timeline()).containsExactly(latest)
        mockMvc.delete(path).andExpect { status { isNotFound() } }
        edit(path, "Missing").andExpect { status { isNotFound() } }
    }

    @Test
    @ClearInitDatabase
    @MockUser(MockUsers.USER2)
    fun `members cannot change published updates`() {
        val id = windows.create(window).publicId
        windows.publish(id, "Original")
        val update = windows.getByPublicId(id).updates.single()
        val path = "/v1/maintenance/$id/updates/${update.id}"
        mockMvc.put(path) {
            contentType = MediaType.APPLICATION_JSON
            content = """{"body":"Changed"}"""
        }.andExpect { status { isForbidden() } }
        mockMvc.delete(path).andExpect { status { isForbidden() } }
        assertThat(windows.getByPublicId(id).updates).containsExactly(update)
    }

    @Test
    @ClearInitDatabase
    @MockUser
    fun `event list round trips and omission or an empty list disables all lifecycle notifications`() {
        val upcoming = windows.create(window.copy(startsAt = now.plusSeconds(300)))
        fun change(events: String) = mockMvc.put("/v1/maintenance") {
            contentType = MediaType.APPLICATION_JSON
            content = """
                {
                    "id": "${upcoming.publicId}", "monitorIds": ["$monitorId"], "title": "Scheduled",
                    "startsAt": "${upcoming.startsAt}", "timeZone": "UTC", "visibility": "PUBLIC",
                    "alertBehavior": "SUPPRESS" $events
                }
            """.trimIndent()
        }
        for (off in listOf("", """, "notificationEvents":[]""")) {
            change(""", "notificationEvents":["ENDED","STARTED","ENDED"]""").andExpect {
                status { isOk() }
                jsonPath("$.notificationEvents.length()") { value(2) }
                jsonPath("$.notificationEvents[0]") { value("ENDED") }
                jsonPath("$.notificationEvents[1]") { value("STARTED") }
            }
            change(off).andExpect {
                status { isOk() }
                jsonPath("$.notificationEvents") { isEmpty() }
            }
            assertThat(windows.getByPublicId(upcoming.publicId).notificationEvents).isEmpty()
        }
        change(""", "notificationEvents":["UNKNOWN"]""").andExpect { status { isBadRequest() } }
    }

    @Test
    @ClearInitDatabase
    fun `only selected events create lifecycle notifications`() {
        for (event in MaintenanceNotificationEvent.entries) {
            val id = windows.create(window.copy(notificationEvents = listOf(event))).publicId
            windows.finish(id)
            val finished = windows.getByPublicId(id)
            assertThat(finished.scheduledNotifiedAt != null).isEqualTo(event == MaintenanceNotificationEvent.SCHEDULED)
            assertThat(finished.startedNotifiedAt != null).isEqualTo(event == MaintenanceNotificationEvent.STARTED)
            assertThat(finished.endedNotifiedAt != null).isEqualTo(event == MaintenanceNotificationEvent.ENDED)
        }
    }

    private fun noticeTitles(maintenanceId: ULong) = transaction {
        CheckResult.selectAll()
            .where { CheckResult.maintenanceId eq maintenanceId }
            .orderBy(CheckResult.id, SortOrder.ASC)
            .map { it[CheckResult.title] }
    }

    private fun edit(maintenance: MaintenanceRecord, startsAt: Instant) = windows.update(
        UpdateMaintenanceDto(
            id = maintenance.publicId,
            title = "Renamed",
            internalDescription = null,
            startsAt = startsAt,
            endsAt = window.endsAt,
            timeZone = window.timeZone,
            visibility = window.visibility,
            alertBehavior = window.alertBehavior,
            monitorIds = window.monitorIds,
            reminderOffsetsMinutes = listOf(15),
        ),
    )

    @Test
    @ClearInitDatabase
    fun `reminders show the remaining time and repeat only when the start changes`() {
        val upcoming = windows.create(window.copy(startsAt = now.plusSeconds(290), reminderOffsetsMinutes = listOf(15)))
        windows.processDueMaintenances(now)
        edit(upcoming, upcoming.startsAt)
        windows.processDueMaintenances(now)
        assertThat(noticeTitles(upcoming.id)).containsExactly("Maintenance starts in 5 minutes")
        edit(upcoming, now.plusSeconds(350))
        windows.processDueMaintenances(now.plusSeconds(320))
        assertThat(noticeTitles(upcoming.id))
            .containsExactly("Maintenance starts in 5 minutes", "Maintenance starts in 1 minute")
    }

    @Test
    @ClearInitDatabase
    fun `cancelling a window waits for an overlapping window that is starting`() {
        val active = windows.create(window)
        windows.create(window.copy(startsAt = now.plusSeconds(60)))
        val cancellation = TransactionTemplate(transactionManager).execute {
            windows.processDueMaintenances(now.plusSeconds(61))
            CompletableFuture.runAsync { windows.delete(active.publicId) }.also {
                assertThrows<TimeoutException> { it.get(1, TimeUnit.SECONDS) }
            }
        }!!
        cancellation.get(10, TimeUnit.SECONDS)
        assertThat(monitor().status).isEqualTo(MonitorStatus.MAINTENANCE)
    }

    @Test
    @ClearInitDatabase
    fun `lifecycle notices are not used as the previous check`() {
        fun insertCheck(result: MonitorStatus, retries: Long?) = transaction {
            CheckResult.insertAndGetId {
                it[CheckResult.monitorId] = monitor().id
                it[status] = result
                it[timesRetried] = retries
                it[pickedUpAt] = Instant.now()
            }.value
        }
        val down = insertCheck(MonitorStatus.DOWN, 7)
        val notified = windows.create(
            window.copy(
                startsAt = now.plusSeconds(300),
                notificationEvents = listOf(MaintenanceNotificationEvent.SCHEDULED),
            ),
        )
        assertThat(noticeTitles(notified.id)).containsExactly("Maintenance scheduled")
        val next = insertCheck(MonitorStatus.DOWN, null)
        val previous = statistics.getPreviousCheck(monitor().id, next)
        assertThat(previous?.id).isEqualTo(down)
        assertThat(previous?.timesRetried).isEqualTo(7)
        val skipped = insertCheck(MonitorStatus.MAINTENANCE, null)
        assertThat(statistics.getPreviousCheck(monitor().id, next)?.id).isEqualTo(skipped)
    }

    private val scheduledNotice = window.copy(
        startsAt = now.plusSeconds(300),
        notificationEvents = listOf(MaintenanceNotificationEvent.SCHEDULED),
    )

    private fun addNotificationMethod() = transaction {
        MonitorNotificationMethod.insert {
            it[MonitorNotificationMethod.monitorId] = monitor().id
            it[notificationMethodId] = 1uL
        }
    }

    @Test
    @ClearInitDatabase
    fun `maintenance notifications are queued only after the transaction commits`() {
        addNotificationMethod()
        val queue = Queue("maintenance-notification-test")
        rabbitAdmin.declareQueue(queue)
        rabbitAdmin.declareBinding(BindingBuilder.bind(queue).to(FanoutExchange(RabbitMQ.NOTIFICATION_EXCHANGE)))
        fun received(timeout: Long) = rabbitAdmin.rabbitTemplate.receive(queue.name, timeout)
        fun createWindow(rollback: Boolean) = TransactionTemplate(transactionManager).executeWithoutResult {
            windows.create(scheduledNotice)
            CompletableFuture.runAsync { subNotifications.queuePending() }.get(10, TimeUnit.SECONDS)
            assertThat(received(500)).isNull()
            if (rollback) it.setRollbackOnly()
        }
        try {
            createWindow(rollback = true)
            subNotifications.queuePending()
            assertThat(received(500)).isNull()
            createWindow(rollback = false)
            subNotifications.queuePending()
            assertThat(received(5000)).isNotNull()
            subNotifications.queuePending()
            assertThat(received(500)).isNull()
        } finally {
            rabbitAdmin.deleteQueue(queue.name)
        }
    }

    @Test
    @ClearInitDatabase
    fun `a broker outage delays maintenance notifications instead of losing them`() {
        addNotificationMethod()
        var available = false
        val sent = mutableListOf<Any?>()
        val broker = Mockito.mock(RabbitMQService::class.java) { call ->
            if (!available) throw AmqpException("Broker unavailable")
            sent += call.arguments[0]
            null
        }
        val outbox = SubNotificationService(broker)
        // The rows stay invisible to the scheduled job because this transaction never commits.
        TransactionTemplate(transactionManager).executeWithoutResult {
            it.setRollbackOnly()
            windows.create(scheduledNotice)
            outbox.queuePending()
            assertThat(sent).isEmpty()
            SubNotification.update({ SubNotification.queuedAt.isNull() }) { row ->
                row[createdAt] = now.minusSeconds(600)
            }
            available = true
            repeat(2) { outbox.queuePending() }
            assertThat(sent).hasSize(1)
            listener.notificationQueueConsumer(sent.single().toString())
            val id = sent.single().toString().toULong()
            assertThat(subNotifications.getById(id).pickedUpAt).isNotNull()
            assertThat(subNotifications.getById(id).error).isNotEqualTo("Notification picked up too late")
        }
    }

    @Test
    @ClearInitDatabase
    fun `resuming a paused monitor keeps an active window in effect`() {
        monitors.pause(monitor().id)
        windows.create(window)
        assertThat(monitors.start(monitor().id).monitor.status).isEqualTo(MonitorStatus.MAINTENANCE)
        assertThat(monitor().status).isEqualTo(MonitorStatus.MAINTENANCE)
        windows.processDueMaintenances(now.plusSeconds(610))
        assertThat(monitor().status).isEqualTo(MonitorStatus.PENDING)
        monitors.pause(monitor().id)
        assertThat(monitors.start(monitor().id).monitor.status).isEqualTo(MonitorStatus.PENDING)
    }

    @Test
    @ClearInitDatabase
    fun `deleted monitors receive no lifecycle notices`() {
        val upcoming = windows.create(
            window.copy(
                startsAt = now.plusSeconds(60),
                notificationEvents = listOf(MaintenanceNotificationEvent.STARTED, MaintenanceNotificationEvent.ENDED),
            ),
        )
        monitors.deleteById(monitor().id)
        windows.processDueMaintenances(now.plusSeconds(61))
        windows.processDueMaintenances(now.plusSeconds(610))
        assertThat(windows.getByPublicId(upcoming.publicId).endedAt).isNotNull()
        assertThat(windows.getMonitors(upcoming.id)).hasSize(1)
        assertThat(noticeTitles(upcoming.id)).isEmpty()
    }

    @Test
    @ClearInitDatabase
    fun `lifecycle notices do not change the measured uptime`() = transaction {
        val id = monitor().id
        // A range without seeded checks.
        val start = now.plusSeconds(86_400)
        val end = start.plusSeconds(180)
        fun insertCheck(minute: Long, result: MonitorStatus, notice: Boolean = false) = CheckResult.insert {
            it[CheckResult.monitorId] = id
            it[status] = result
            it[previousStatus] = MonitorStatus.DOWN
            it[pickedUpAt] = start.plusSeconds(minute * 60)
            it[maintenanceNotice] = notice
        }
        insertCheck(0, MonitorStatus.DOWN)
        insertCheck(1, MonitorStatus.MAINTENANCE, notice = true)
        insertCheck(2, MonitorStatus.DOWN)
        for (results in listOf(
            CheckResult.findByMonitorIdAndPickedUpBetween(id, start, end),
            CheckResult.findByMonitorIdAndPickedUpBetween(listOf(id), start, end).getValue(id),
        )) {
            assertThat(calculateUptimeFromCheckResults(results, start, end)?.myFormat()).isEqualTo("33.30%")
        }
    }

    @Test
    @ClearInitDatabase
    fun `an edit that starts a window locks all windows in the same order as the scheduler`() {
        val first = windows.create(window.copy(startsAt = now.plusSeconds(60)))
        val second = windows.create(window.copy(startsAt = now.plusSeconds(120)))
        val edit = TransactionTemplate(transactionManager).execute {
            windows.publish(first.publicId, "<p>Locks the first window</p>")
            CompletableFuture.runAsync { edit(second, startsAt = now) }.also {
                assertThrows<TimeoutException> { it.get(1, TimeUnit.SECONDS) }
                windows.publish(second.publicId, "<p>The edit must not hold this lock yet</p>")
            }
        }!!
        edit.get(10, TimeUnit.SECONDS)
        assertThat(monitor().status).isEqualTo(MonitorStatus.MAINTENANCE)
    }

    @Test
    @ClearInitDatabase
    fun `checks can reference a window while it is being changed`() {
        val active = windows.create(window)
        TransactionTemplate(transactionManager).executeWithoutResult {
            windows.publish(active.publicId, "<p>Locks the window</p>")
            CompletableFuture.runAsync {
                transaction {
                    CheckResult.insert {
                        it[CheckResult.monitorId] = monitor().id
                        it[status] = MonitorStatus.MAINTENANCE
                        it[maintenanceId] = active.id
                    }
                }
            }.get(5, TimeUnit.SECONDS)
        }
    }
}
