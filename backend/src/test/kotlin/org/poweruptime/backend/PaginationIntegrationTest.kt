package org.poweruptime.backend

import org.assertj.core.api.Assertions.assertThat
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.batchInsert
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.jupiter.api.Test
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ClearInitDatabase
import org.poweruptime.backend.core.dto.Pageable
import org.poweruptime.backend.features.monitor.model.CheckResult
import org.poweruptime.backend.features.monitor.model.Monitor
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.service.CheckResultService
import org.poweruptime.backend.features.monitor.service.MonitorService
import org.poweruptime.backend.features.notification.model.Notification
import org.poweruptime.backend.features.notification.model.NotificationMethod
import org.poweruptime.backend.features.notification.model.SubNotification
import org.poweruptime.backend.features.notification.service.SubNotificationService
import org.poweruptime.backend.features.team.model.TeamUser
import org.poweruptime.backend.features.team.service.TeamService
import org.springframework.beans.factory.annotation.Autowired
import java.time.Instant

private const val CHECKS = 30

class PaginationIntegrationTest(
    @Autowired private val checks: CheckResultService,
    @Autowired private val subNotifications: SubNotificationService,
    @Autowired private val monitors: MonitorService,
    @Autowired private val teams: TeamService,
) : BaseTestWithReusingContainers() {
    private val start = Instant.parse("2040-01-01T00:00:00Z")

    private fun teamId() = teams.getIdByPublicId("4Lxhu5YKWPBr")

    private fun userId() = transaction {
        TeamUser.selectAll().where { TeamUser.teamId eq teamId() }.first()[TeamUser.userId]
    }

    private fun monitorIds() = transaction {
        Monitor.selectAll().where { Monitor.teamId eq teamId() }.map { it[Monitor.id].value }
    }

    /** Two checks are always created at the same time */
    private fun insertChecks(monitorIds: List<ULong>) = transaction {
        CheckResult.batchInsert(0..<CHECKS) {
            this[CheckResult.monitorId] = monitorIds[it % monitorIds.size]
            this[CheckResult.createdAt] = start.plusSeconds(it / 2L)
            this[CheckResult.status] = if (it % 3 == 0) MonitorStatus.DOWN else MonitorStatus.UP
        }.map { it[CheckResult.id].value }
    }

    private fun find(
        page: Int,
        size: Int = 7,
        sort: String = "createdAt_desc",
        teamId: ULong? = null,
        userId: ULong? = null,
        statuses: List<MonitorStatus>? = null,
        hasNotification: Boolean? = null,
    ) = checks.getAllPaginated(
        pageable = Pageable(page, size, listOf(sort)),
        onlyChanges = false,
        monitorId = null,
        teamId = teamId,
        userId = userId,
        statuses = statuses,
        hasNotification = hasNotification,
        start = start,
        end = null,
    )

    @Test
    @ClearInitDatabase
    fun `test pages of all monitors contain every check once and in order`() {
        val monitorIds = monitorIds()
        assertThat(monitorIds).hasSizeGreaterThan(1)
        val ids = insertChecks(monitorIds)

        for ((teamId, userId) in listOf(teamId() to null, null to userId())) {
            val newestFirst = (0..4).map { find(it, teamId = teamId, userId = userId) }
            assertThat(newestFirst.flatMap { it.content }.map { it.checkResult.id })
                .containsExactlyElementsOf(ids.reversed())
            assertThat(newestFirst.map { it.totalElements }).containsOnly(CHECKS.toLong())

            val oldestFirst = (0..4).flatMap {
                find(it, sort = "createdAt_asc", teamId = teamId, userId = userId).content
            }
            assertThat(oldestFirst.map { it.checkResult.id }).containsExactlyElementsOf(ids)
        }

        // After the last page
        val empty = find(10, teamId = teamId())
        assertThat(empty.content).isEmpty()
        assertThat(empty.totalElements).isEqualTo(CHECKS.toLong())
    }

    @Test
    @ClearInitDatabase
    fun `test filters apply to the page and the total`() {
        insertChecks(monitorIds())

        val down = find(0, teamId = teamId(), statuses = listOf(MonitorStatus.DOWN))
        assertThat(down.content).hasSize(7).allMatch { it.checkResult.status == MonitorStatus.DOWN }
        assertThat(down.totalElements).isEqualTo(CHECKS / 3L)

        assertThat(find(0, teamId = teamId(), hasNotification = true).totalElements).isEqualTo(0L)
        assertThat(find(0, teamId = teamId(), hasNotification = false).totalElements).isEqualTo(CHECKS.toLong())
    }

    @Test
    @ClearInitDatabase
    fun `test checks of deleted monitors are only shown for the monitor`() {
        val deleted = monitorIds().first()
        insertChecks(listOf(deleted))
        monitors.deleteById(deleted)

        assertThat(find(0, teamId = teamId()).totalElements).isEqualTo(0L)
        assertThat(find(0, userId = userId()).totalElements).isEqualTo(0L)
    }

    @Test
    @ClearInitDatabase
    fun `test a sub notification is listed once with several monitors`() {
        assertThat(monitorIds()).hasSizeGreaterThan(1)
        val expected = transaction {
            val notification = Notification.innerJoin(Monitor).selectAll().where { Monitor.teamId eq teamId() }.first()
            val method = NotificationMethod.selectAll().where { NotificationMethod.teamId eq teamId() }.first()
            SubNotification.insertAndGetId {
                it[notificationId] = notification[Notification.id].value
                it[methodId] = method[NotificationMethod.id].value
                it[title] = "Test"
            }
            SubNotification.innerJoin(NotificationMethod).selectAll()
                .where { NotificationMethod.teamId eq teamId() }
                .map { it[SubNotification.id].value }
        }

        for ((teamId, userId) in listOf(teamId() to null, null to userId())) {
            val page = subNotifications.getAllPaginated(
                pageable = Pageable(0, 1000, listOf("createdAt_desc")),
                notificationId = null,
                monitorId = null,
                teamId = teamId,
                userId = userId,
                methods = null,
                statuses = null,
            )

            assertThat(page.content.map { it.subNotification.id }).containsExactlyInAnyOrderElementsOf(expected)
            assertThat(page.totalElements).isEqualTo(expected.size.toLong())
        }
    }
}
