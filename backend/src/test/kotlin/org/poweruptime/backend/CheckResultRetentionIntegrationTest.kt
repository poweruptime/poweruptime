package org.poweruptime.backend

import org.assertj.core.api.Assertions.assertThat
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.jupiter.api.Test
import org.poweruptime.backend.configuration.schedule.SchedulingConfiguration
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ClearInitDatabase
import org.poweruptime.backend.features.monitor.model.CheckResult
import org.poweruptime.backend.features.monitor.model.CheckResultLogStage
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.service.CheckResultLogEntryService
import org.poweruptime.backend.features.monitor.service.CheckResultStatisticsService
import org.poweruptime.backend.features.monitor.service.MonitorService
import org.poweruptime.backend.features.team.service.TeamService
import org.poweruptime.backend.features.team.service.TeamSettingService
import org.springframework.beans.factory.annotation.Autowired
import java.time.Duration
import java.time.Instant

class CheckResultRetentionIntegrationTest(
    @Autowired private val scheduling: SchedulingConfiguration,
    @Autowired private val logs: CheckResultLogEntryService,
    @Autowired private val statistics: CheckResultStatisticsService,
    @Autowired private val monitors: MonitorService,
    @Autowired private val teams: TeamService,
    @Autowired private val teamSettings: TeamSettingService,
) : BaseTestWithReusingContainers() {
    private val now = Instant.now()

    private fun monitorId(publicId: String = "k6A6bEK7C9pC") = monitors.getByPublicId(publicId).id

    private fun insertCheck(
        age: Duration,
        status: MonitorStatus = MonitorStatus.UP,
        monitorId: ULong = monitorId(),
        processed: Boolean = true,
    ) = transaction {
        CheckResult
            .insertAndGetId {
                it[CheckResult.monitorId] = monitorId
                it[CheckResult.status] = status
                it[createdAt] = now.minus(age)
                it[pickedUpAt] = if (processed) now.minus(age) else null
            }.value
    }.also { logs.info(CheckResultLogStage.CHECK, it, "Log") }

    private fun List<ULong>.stillStored() = transaction {
        CheckResult.selectAll().where { CheckResult.id inList this@stillStored }.map { it[CheckResult.id].value }
    }

    private fun List<ULong>.withLogs() = filter { logs.getAllPaginated(it).isNotEmpty() }

    private fun cleanup() = scheduling.cleanup(teams.getById(monitors.getById(monitorId()).teamId))

    @Test
    @ClearInitDatabase
    fun `logs of failed checks are kept longer than other logs`() {
        val up = listOf(29L, 31L).map { insertCheck(Duration.ofDays(it)) }
        val down = listOf(31L, 89L, 91L).map { insertCheck(Duration.ofDays(it), MonitorStatus.DOWN) }

        cleanup()

        assertThat((up + down).stillStored()).containsExactlyInAnyOrderElementsOf(up + down)
        assertThat((up + down).withLogs()).containsExactly(up[0], down[0], down[1])
    }

    @Test
    @ClearInitDatabase
    fun `check results are deleted even if their logs should be kept longer`() {
        val teamId = monitors.getById(monitorId()).teamId
        teamSettings.setCheckResultRetentionPeriodInDays(teamId, 7)
        val checks = listOf(6L, 8L).map { insertCheck(Duration.ofDays(it), MonitorStatus.DOWN) }

        cleanup()

        assertThat(checks.stillStored()).containsExactly(checks[0])
        assertThat(checks.withLogs()).containsExactly(checks[0])
    }

    @Test
    @ClearInitDatabase
    fun `the latest checks of each monitor are limited per monitor and newest first`() {
        val first = monitorId()
        val second = monitors.getAllNoneDeleted().first { it.id != first }.id
        val ofFirst = listOf(3L, 1L, 2L).map { insertCheck(Duration.ofMillis(it), monitorId = first) }
        val ofSecond = insertCheck(Duration.ofMillis(1), monitorId = second)
        insertCheck(Duration.ZERO, monitorId = first, processed = false)

        val latest = statistics.getLastByMonitorIds(listOf(first, second), 2)

        assertThat(latest.keys).containsExactlyInAnyOrder(first, second)
        assertThat(latest[first]!!.map { it.id }).containsExactly(ofFirst[1], ofFirst[2])
        assertThat(latest[second]!!.first().id).isEqualTo(ofSecond)
        assertThat(latest[second]!!.size).isLessThanOrEqualTo(2)
        assertThat(statistics.getLastByMonitorIds(emptyList(), 2)).isEmpty()
    }
}
