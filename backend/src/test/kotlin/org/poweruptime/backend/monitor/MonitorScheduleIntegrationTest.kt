package org.poweruptime.backend.monitor

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.Mockito
import org.poweruptime.backend.amqp.RabbitMQService
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ClearInitDatabase
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.features.monitor.MonitorScheduler
import org.poweruptime.backend.features.monitor.domain.lockByIds
import org.poweruptime.backend.features.monitor.model.Monitor
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.service.CheckResultLogEntryService
import org.poweruptime.backend.features.monitor.service.MonitorService
import org.poweruptime.backend.features.team.service.TeamService
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.jdbc.core.queryForObject
import org.springframework.scheduling.TaskScheduler
import org.springframework.test.context.bean.override.convention.TestBean
import org.springframework.transaction.PlatformTransactionManager
import org.springframework.transaction.support.TransactionSynchronization
import org.springframework.transaction.support.TransactionSynchronizationManager
import org.springframework.transaction.support.TransactionTemplate
import java.time.Instant
import java.util.concurrent.CompletableFuture
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.ScheduledFuture
import java.util.concurrent.TimeUnit
import javax.sql.DataSource

class MonitorScheduleIntegrationTest(
    @Autowired private val monitorService: MonitorService,
    @Autowired private val teamService: TeamService,
    @Autowired private val dataSource: DataSource,
    @Autowired transactionManager: PlatformTransactionManager,
) : BaseTestWithReusingContainers() {
    @TestBean
    lateinit var monitorScheduler: MonitorScheduler

    private val transaction = TransactionTemplate(transactionManager)

    private fun startedMonitorIds() = Mockito
        .mockingDetails(monitorScheduler)
        .invocations
        .filter { it.method.name == "start" }
        .map { (it.arguments[0] as MonitorRecord).id }

    private fun runningSchedules() = schedules.filter { schedule ->
        Mockito.mockingDetails(schedule).invocations.none { it.method.name == "cancel" }
    }

    private fun update(id: String = "k6A6bEK7C9pC") =
        monitorService.update(ModelFactory.getUpdateMonitorDto(id, ModelFactory.getTestMonitorData()))

    private fun afterCommit(block: () -> Unit) = TransactionSynchronizationManager.registerSynchronization(
        object : TransactionSynchronization {
            override fun afterCommit() = block()
        },
    )

    /** Waits until another transaction waits for a lock of the current one. */
    private fun awaitBlockedTransaction() {
        val jdbcTemplate = JdbcTemplate(dataSource)
        val end = Instant.now().plusSeconds(10)
        while (jdbcTemplate.queryForObject<Int>("SELECT count(*) FROM pg_locks WHERE NOT granted") == 0) {
            check(Instant.now() < end) { "No transaction is waiting for a lock" }
            Thread.sleep(10)
        }
    }

    @BeforeEach
    fun reset() {
        Mockito.clearInvocations(monitorScheduler)
        schedules.clear()
    }

    @Test
    @ClearInitDatabase
    fun `restoring a team restarts only its non-deleted monitors`() {
        val active = monitorService.getByPublicId("k6A6bEK7C9pC")
        val deletedId = monitorService.getIdByPublicId("6XSKoPbRhSsb")
        monitorService.deleteById(deletedId)
        teamService.deleteById(active.teamId)

        teamService.undeleteById(active.teamId)

        assertThat(startedMonitorIds()).contains(active.id).doesNotContain(deletedId)
    }

    @Test
    @ClearInitDatabase
    fun `test schedules start after the commit, because the first check needs the monitor`() {
        val existingId = monitorService.getIdByPublicId("k6A6bEK7C9pC")
        val deletedId = monitorService.getIdByPublicId("6XSKoPbRhSsb")
        monitorService.deleteById(deletedId)

        val monitorIds = transaction.execute {
            listOf(
                monitorService.create(ModelFactory.getCreateMonitorDto(ModelFactory.getTestMonitorData())).monitor.id,
                monitorService.clone("k6A6bEK7C9pC").monitor.id,
                update().monitor.id,
                monitorService.undeleteById(deletedId).monitor.id,
            ).also {
                assertThat(startedMonitorIds()).isEmpty()
            }
        }

        assertThat(monitorIds).contains(existingId, deletedId)
        assertThat(startedMonitorIds()).containsExactlyElementsOf(monitorIds)
    }

    @Test
    @ClearInitDatabase
    fun `test a rollback starts no schedule and keeps the running one`() {
        transaction.executeWithoutResult {
            monitorService.create(ModelFactory.getCreateMonitorDto(ModelFactory.getTestMonitorData()))
            update()
            it.setRollbackOnly()
        }

        assertThat(Mockito.mockingDetails(monitorScheduler).invocations.map { it.method.name })
            .containsOnly("nextChange")
    }

    @Test
    @ClearInitDatabase
    fun `test a pause between the commit of an update and its start leaves no schedule`() {
        val id = monitorService.getIdByPublicId("k6A6bEK7C9pC")

        transaction.executeWithoutResult {
            afterCommit { CompletableFuture.runAsync { monitorService.pause(id) }.get(10, TimeUnit.SECONDS) }
            update()
        }

        assertThat(startedMonitorIds()).containsExactly(id)
        assertThat(runningSchedules()).isEmpty()
    }

    @Test
    @ClearInitDatabase
    fun `test a pause or delete during an update leaves no schedule`() {
        mapOf<String, (ULong) -> Unit>(
            "k6A6bEK7C9pC" to { monitorService.pause(it) },
            "6XSKoPbRhSsb" to { monitorService.deleteById(it) },
        ).forEach { (publicId, action) ->
            val id = monitorService.getIdByPublicId(publicId)

            transaction
                .execute {
                    Monitor.lockByIds(listOf(id))
                    CompletableFuture.runAsync { action(id) }.also {
                        awaitBlockedTransaction()
                        update(publicId)
                    }
                }.get(10, TimeUnit.SECONDS)

            assertThat(startedMonitorIds()).contains(id)
            assertThat(runningSchedules()).isEmpty()
        }
    }

    @Test
    @ClearInitDatabase
    fun `test the newest of two updates keeps its schedule`() {
        transaction.executeWithoutResult {
            afterCommit { CompletableFuture.runAsync { update() }.get(10, TimeUnit.SECONDS) }
            update()
        }

        assertThat(startedMonitorIds()).hasSize(2)
        assertThat(schedules).hasSize(1)
        assertThat(runningSchedules()).hasSize(1)
    }

    companion object {
        private val schedules = CopyOnWriteArrayList<ScheduledFuture<*>>()

        @JvmStatic
        @Suppress("unused")
        fun monitorScheduler(): MonitorScheduler {
            val taskScheduler = Mockito.mock(TaskScheduler::class.java) {
                Mockito.mock(ScheduledFuture::class.java).also(schedules::add)
            }
            return Mockito.spy(
                MonitorScheduler(
                    taskScheduler = taskScheduler,
                    checkResultLogEntryService = Mockito.mock(CheckResultLogEntryService::class.java),
                    rabbitMQService = Mockito.mock(RabbitMQService::class.java),
                    monitorAutostartEnabled = true,
                ),
            )
        }
    }
}
