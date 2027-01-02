package org.poweruptime.backend.monitor.checker

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.core.utils.RandomGenerator
import org.poweruptime.backend.features.monitor.checkers.push.PushMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.push.PushMonitorCheckerEntryRecord
import org.poweruptime.backend.features.monitor.checkers.push.PushMonitorDataRecord
import org.poweruptime.backend.features.monitor.domain.IPushMonitorCheckerEntryRepository
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.model.MonitorType
import org.poweruptime.backend.features.team.service.TeamSettingService
import org.springframework.beans.factory.annotation.Autowired
import java.time.Duration
import java.time.Instant

class PushMonitorCheckerTest(@Autowired private val teamSettingService: TeamSettingService) :
    BaseTestWithReusingContainers() {
    inner class PushMonitorCheckerEntryRepositoryMock : IPushMonitorCheckerEntryRepository {
        private val pushes = mutableListOf<PushMonitorCheckerEntryRecord>()

        override fun getLatestByPushIdAndBetweenNowAndThen(
            pushId: String,
            then: Instant,
        ): PushMonitorCheckerEntryRecord? = pushes
            .filter {
                it.pushId == pushId && (it.createdAt.isAfter(then) || it.createdAt == then)
            }.maxByOrNull { it.createdAt }

        fun save(pushId: String, status: MonitorStatus, createdAt: Instant = Instant.now()) {
            pushes.add(
                PushMonitorCheckerEntryRecord(
                    pushId = pushId,
                    status = status,
                    createdAt = createdAt,
                    title = if (status == MonitorStatus.UP) "OK" else "Error",
                    id = ModelFactory.getId(),
                    updatedAt = Instant.now(),
                    message = null,
                    pingMs = null,
                ),
            )
        }
    }

    private fun getPushId() = RandomGenerator.nanoId(Database.MAX_PUSH_ID_LENGTH)

    @Test
    fun `test if simple works`(): Unit = getPushId().let { pushId ->
        PushMonitorChecker(
            PushMonitorCheckerEntryRepositoryMock().apply {
                save(pushId, MonitorStatus.UP)
            },
            teamSettingService,
        ).execute(
            ModelFactory.getTestMonitor(MonitorType.PUSH),
            PushMonitorDataRecord(pushId = pushId),
        ).let {
            assertThat(it.isUp).isTrue()
            assertThat(it.title).isEqualTo("OK")
        }
    }

    @Test
    fun `test if simple fails`(): Unit = getPushId().let { pushId ->
        PushMonitorChecker(
            PushMonitorCheckerEntryRepositoryMock().apply {
                save(pushId, MonitorStatus.DOWN)
            },
            teamSettingService,
        ).execute(
            ModelFactory.getTestMonitor(MonitorType.PUSH),
            PushMonitorDataRecord(pushId = pushId),
        ).let {
            assertThat(it.isUp).isFalse()
            assertThat(it.title).isEqualTo("Error")
        }
    }

    @Test
    fun `test if at time border works`(): Unit = getPushId().let { pushId ->
        val monitor = ModelFactory.getTestMonitor(MonitorType.PUSH)

        PushMonitorChecker(
            PushMonitorCheckerEntryRepositoryMock().apply {
                save(pushId, MonitorStatus.UP, Instant.now().minusSeconds(monitor.testIntervalSeconds - 1L))
            },
            teamSettingService,
        ).execute(
            monitor,
            PushMonitorDataRecord(pushId = pushId),
        ).let {
            assertThat(it.isUp).isTrue()
            assertThat(it.title).isEqualTo("OK")
        }
    }

    @Test
    fun `test if at time border works with down`(): Unit = getPushId().let { pushId ->
        val monitor = ModelFactory.getTestMonitor(MonitorType.PUSH)

        PushMonitorChecker(
            PushMonitorCheckerEntryRepositoryMock().apply {
                save(pushId, MonitorStatus.DOWN, Instant.now().minusSeconds(monitor.testIntervalSeconds - 1L))
            },
            teamSettingService,
        ).execute(
            monitor,
            PushMonitorDataRecord(pushId = pushId),
        ).let {
            assertThat(it.isUp).isFalse()
        }
    }

    @Test
    fun `test if at time border fails`(): Unit = getPushId().let { pushId ->
        val monitor = ModelFactory.getTestMonitor(MonitorType.PUSH)

        PushMonitorChecker(
            PushMonitorCheckerEntryRepositoryMock().apply {
                save(pushId, MonitorStatus.UP, Instant.now().minusSeconds(monitor.testIntervalSeconds))
            },
            teamSettingService,
        ).execute(
            monitor,
            PushMonitorDataRecord(pushId = pushId),
        ).let {
            assertThat(it.isUp).isFalse()
            assertThat(it.title).isEqualTo("No push detected since last run")
        }
    }

    @Test
    fun `test if multiple works`(): Unit = getPushId().let { pushId ->
        PushMonitorChecker(
            PushMonitorCheckerEntryRepositoryMock().apply {
                save(pushId, MonitorStatus.UP)
                save(pushId, MonitorStatus.DOWN, Instant.now().minusSeconds(10))
                save(pushId, MonitorStatus.UP, Instant.now().minusSeconds(20))
                save(pushId, MonitorStatus.UP, Instant.now().minusSeconds(2000))
            },
            teamSettingService,
        ).execute(
            ModelFactory.getTestMonitor(MonitorType.PUSH),
            PushMonitorDataRecord(pushId = pushId),
        ).let {
            assertThat(it.isUp).isTrue()
            assertThat(it.title).isEqualTo("OK")
        }
    }

    @Test
    fun `test if multiple fails`(): Unit = getPushId().let { pushId ->
        PushMonitorChecker(
            PushMonitorCheckerEntryRepositoryMock().apply {
                save(pushId, MonitorStatus.DOWN)
                save(pushId, MonitorStatus.UP, Instant.now().minusSeconds(10))
                save(pushId, MonitorStatus.DOWN, Instant.now().minusSeconds(20))
                save(pushId, MonitorStatus.DOWN, Instant.now().minusSeconds(2000))
            },
            teamSettingService,
        ).execute(
            ModelFactory.getTestMonitor(MonitorType.PUSH),
            PushMonitorDataRecord(pushId = pushId),
        ).let {
            assertThat(it.isUp).isFalse()
            assertThat(it.title).isEqualTo("Error")
        }
    }

    private fun checkPush(data: PushMonitorDataRecord, pushedAt: Instant?, monitorAge: Duration = Duration.ofDays(30)) =
        PushMonitorChecker(
            PushMonitorCheckerEntryRepositoryMock().apply {
                if (pushedAt != null) save(data.pushId, MonitorStatus.UP, pushedAt)
            },
            teamSettingService,
        ).execute(
            ModelFactory.getTestMonitor(MonitorType.PUSH).copy(createdAt = Instant.now().minus(monitorAge)),
            data,
        )

    @Test
    fun `test if grace period works`() {
        val data = PushMonitorDataRecord(pushId = getPushId(), gracePeriodSeconds = 60)
        // The test interval is 30 seconds
        assertThat(checkPush(data, Instant.now().minusSeconds(85)).isUp).isTrue()
        assertThat(checkPush(data, Instant.now().minusSeconds(95)).isUp).isFalse()
    }

    /** A job that should have started [ago] */
    private fun cronOf(ago: Duration): String {
        val time = Instant.now().minus(ago).atZone(teamSettingService.getTimeZone(ModelFactory.getTestTeam().id))
        return "${time.minute} ${time.hour} * * *"
    }

    @Test
    fun `test if push of a schedule works`() {
        val data = PushMonitorDataRecord(getPushId(), gracePeriodSeconds = 600, cron = cronOf(Duration.ofHours(2)))

        assertThat(checkPush(data, Instant.now().minus(Duration.ofMinutes(115))).isUp).isTrue()
        // Was for the run before
        assertThat(checkPush(data, Instant.now().minus(Duration.ofMinutes(125))).isUp).isFalse()
        assertThat(checkPush(data, null).title).isEqualTo("No push detected since last run")
    }

    @Test
    fun `test if a schedule waits for the grace period`() {
        val yesterday = Instant.now().minus(Duration.ofHours(23))
        val cron = cronOf(Duration.ofMinutes(5))

        assertThat(checkPush(PushMonitorDataRecord(getPushId(), 1200, cron), yesterday).isUp).isTrue()
        assertThat(checkPush(PushMonitorDataRecord(getPushId(), 60, cron), yesterday).isUp).isFalse()
    }

    @Test
    fun `test if a new monitor waits for the first scheduled push`() {
        val data = PushMonitorDataRecord(getPushId(), cron = cronOf(Duration.ofHours(2)))

        checkPush(data, null, monitorAge = Duration.ofHours(1)).let {
            assertThat(it.isUp).isTrue()
            assertThat(it.title).isEqualTo("Waiting for the first scheduled push")
        }
    }

    @Test
    fun `test if an old monitor waits for the first push of a new schedule`() {
        val data = PushMonitorDataRecord(getPushId(), cron = cronOf(Duration.ofHours(2)))
        fun checkWithSince(ago: Duration) = checkPush(data.copy(cronSince = Instant.now().minus(ago)), null)

        assertThat(checkWithSince(Duration.ofHours(1)).title).isEqualTo("Waiting for the first scheduled push")
        assertThat(checkWithSince(Duration.ofHours(3)).title).isEqualTo("No push detected since last run")
    }
}
