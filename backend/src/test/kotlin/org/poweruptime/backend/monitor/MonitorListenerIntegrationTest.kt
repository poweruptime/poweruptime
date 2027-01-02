package org.poweruptime.backend.monitor

import org.assertj.core.api.Assertions.assertThat
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.transactions.TransactionManager
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.jupiter.api.Test
import org.mockito.Mockito
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ClearInitDatabase
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.features.monitor.checker.MonitorCheckExecutor
import org.poweruptime.backend.features.monitor.checker.MonitorCheckPersister
import org.poweruptime.backend.features.monitor.checker.MonitorListener
import org.poweruptime.backend.features.monitor.checker.MonitorNotificationHandler
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorCheckerFactory
import org.poweruptime.backend.features.monitor.checkers.push.PushMonitorDataRecord
import org.poweruptime.backend.features.monitor.model.CheckResult
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.service.CheckResultLogEntryService
import org.poweruptime.backend.features.monitor.service.CheckResultService
import org.poweruptime.backend.features.monitor.service.CheckResultStatisticsService
import org.poweruptime.backend.features.monitor.service.MonitorService
import org.poweruptime.backend.features.notification.service.SubNotificationService
import org.springframework.beans.factory.annotation.Autowired
import java.time.Instant

@Suppress("LongParameterList")
class MonitorListenerIntegrationTest(
    @Autowired private val listener: MonitorListener,
    @Autowired private val persister: MonitorCheckPersister,
    @Autowired private val notificationHandler: MonitorNotificationHandler,
    @Autowired private val checks: CheckResultService,
    @Autowired private val statistics: CheckResultStatisticsService,
    @Autowired private val logs: CheckResultLogEntryService,
    @Autowired private val monitors: MonitorService,
    @Autowired private val subNotifications: SubNotificationService,
) : BaseTestWithReusingContainers() {
    private fun insertCheck(monitorId: ULong, createdAt: Instant = Instant.now()) = transaction {
        CheckResult
            .insertAndGetId {
                it[CheckResult.monitorId] = monitorId
                it[CheckResult.createdAt] = createdAt
            }.value
    }

    private fun listenerWithCheck(check: () -> CheckResultDto): MonitorListener {
        val factory = Mockito.mock(MonitorCheckerFactory::class.java) { check() }
        return MonitorListener(
            MonitorCheckExecutor(factory, logs),
            persister,
            notificationHandler,
            checks,
            statistics,
            logs,
            monitors,
            subNotifications,
        )
    }

    @Test
    @ClearInitDatabase
    fun `a check holds no transaction while it waits for the target`() {
        val monitorId = monitors.getByPublicId("k6A6bEK7C9pC").id
        val id = insertCheck(monitorId)
        var wasInTransaction: Boolean? = null

        listenerWithCheck {
            wasInTransaction = TransactionManager.currentOrNull() != null
            CheckResultDto(pingMs = 12, isUp = true, title = "Fine")
        }.monitorQueueConsumer(id.toString())

        assertThat(wasInTransaction).isFalse()
        val check = checks.getById(id)
        assertThat(check.status).isEqualTo(MonitorStatus.UP)
        assertThat(check.title).isEqualTo("Fine")
        assertThat(monitors.getById(monitorId).status).isEqualTo(MonitorStatus.UP)
        val entries = logs.getAllPaginated(id)
        assertThat(entries.map { it.message }).startsWith(
            "Job picked up in time",
            "Monitor not paused or in maintenance",
            "Performing uptime check",
        )
        assertThat(entries[0].createdAt).isEqualTo(check.pickedUpAt)
        assertThat(entries[2].createdAt).isEqualTo(check.checkedAt)
    }

    @Test
    @ClearInitDatabase
    fun `a monitor that is paused during its check stays paused`() {
        val monitorId = monitors.getByPublicId("k6A6bEK7C9pC").id
        val id = insertCheck(monitorId)

        listenerWithCheck {
            monitors.pause(monitorId)
            CheckResultDto(pingMs = 12, isUp = false, title = "Broken")
        }.monitorQueueConsumer(id.toString())

        assertThat(checks.getById(id).status).isEqualTo(MonitorStatus.DOWN)
        assertThat(monitors.getById(monitorId).status).isEqualTo(MonitorStatus.PAUSED)
    }

    @Test
    @ClearInitDatabase
    fun `a push monitor reads its entries without an outer transaction`() {
        val monitor = monitors.create(ModelFactory.getCreateMonitorDto(PushMonitorDataRecord("abcdefghijkl"))).monitor
        val id = insertCheck(monitor.id)

        listener.monitorQueueConsumer(id.toString())

        assertThat(checks.getById(id).title).isEqualTo("No push detected since last run")
    }

    @Test
    @ClearInitDatabase
    fun `a check that is picked up too late is not executed`() {
        val id = insertCheck(monitors.getByPublicId("k6A6bEK7C9pC").id, Instant.now().minusSeconds(60))

        listenerWithCheck { error("must not be executed") }.monitorQueueConsumer(id.toString())

        assertThat(checks.getById(id).status).isEqualTo(MonitorStatus.DOWN)
        assertThat(logs.getAllPaginated(id).map { it.message })
            .startsWith("Job picked up in time")
            .doesNotContain("Performing uptime check")
    }
}
