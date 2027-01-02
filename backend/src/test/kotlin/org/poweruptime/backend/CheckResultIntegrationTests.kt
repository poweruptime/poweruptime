package org.poweruptime.backend

import org.hamcrest.Matchers.contains
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.jupiter.api.Test
import org.poweruptime.backend.core.*
import org.poweruptime.backend.features.monitor.model.CheckResult
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.service.MonitorService
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.MediaType
import org.springframework.test.web.servlet.*
import java.time.Instant

private const val TEAM_1_MONITOR = "6XSKoPbRhSsb"
private const val TEAM_1_OTHER_MONITOR = "k6A6bEK7C9pC"
private const val TEAM_2_MONITOR = "pbP9gekfhG44"

class CheckResultIntegrationTests(@Autowired val mockMvc: MockMvc, @Autowired val monitorService: MonitorService) :
    BaseTestWithReusingContainers() {
    private fun insertCheck(publicMonitorId: String, secondsFromNow: Long, pingMs: Long) =
        insertCheck(publicMonitorId, Instant.now().plusSeconds(secondsFromNow), pingMs)

    private fun insertCheck(publicMonitorId: String, createdAt: Instant, pingMs: Long) {
        val monitorId = monitorService.getByPublicId(publicMonitorId).id
        transaction {
            CheckResult.insert {
                it[CheckResult.monitorId] = monitorId
                it[status] = MonitorStatus.UP
                it[CheckResult.createdAt] = createdAt
                it[CheckResult.pingMs] = pingMs
            }
        }
    }

    private fun latest(vararg monitorIds: String, size: Int = 2) =
        mockMvc.get("/v1/check-result/latest?monitorIds=${monitorIds.joinToString(",")}&size=$size")

    @Test
    fun `latest needs a login`() {
        latest(TEAM_1_MONITOR).andExpect { status { isUnauthorized() } }
    }

    @Test
    @MockUser
    @ClearInitDatabase
    fun `latest returns the newest results of each monitor`() {
        // The newest result is saved first, so the order does not come from the id
        insertCheck(TEAM_1_MONITOR, secondsFromNow = 60, pingMs = 3)
        insertCheck(TEAM_1_MONITOR, secondsFromNow = 30, pingMs = 2)
        insertCheck(TEAM_1_MONITOR, secondsFromNow = 10, pingMs = 1)
        insertCheck(TEAM_1_OTHER_MONITOR, secondsFromNow = 20, pingMs = 9)

        latest(TEAM_1_MONITOR, TEAM_1_OTHER_MONITOR).andExpect {
            status { isOk() }
            jsonPath("$.length()") { value(2) }
            jsonPath("$[?(@.monitorId == '$TEAM_1_MONITOR')].checkResults[*].pingMs", contains(3, 2))
            jsonPath("$[?(@.monitorId == '$TEAM_1_OTHER_MONITOR')].checkResults[0].pingMs") { value(9) }
        }
    }

    @Test
    @MockUser
    @ClearInitDatabase
    fun `latest prefers the check that was saved last if they were created at the same time`() {
        val createdAt = Instant.now().plusSeconds(60)
        (1L..3L).forEach { insertCheck(TEAM_1_MONITOR, createdAt, pingMs = it) }

        latest(TEAM_1_MONITOR).andExpect {
            status { isOk() }
            jsonPath("$[0].checkResults[*].pingMs", contains(3, 2))
        }
    }

    @Test
    @MockUser
    @ClearInitDatabase
    fun `latest leaves out monitors of other teams and unknown ones`() {
        insertCheck(TEAM_1_MONITOR, secondsFromNow = 10, pingMs = 1)
        insertCheck(TEAM_2_MONITOR, secondsFromNow = 10, pingMs = 1)

        latest(TEAM_1_MONITOR, TEAM_2_MONITOR, "unknown").andExpect {
            status { isOk() }
            jsonPath("$.length()") { value(1) }
            jsonPath("$[0].monitorId") { value(TEAM_1_MONITOR) }
        }
        latest(TEAM_2_MONITOR).andExpect {
            status { isOk() }
            jsonPath("$.length()") { value(0) }
        }
    }

    @Test
    @MockAdmin
    @ClearInitDatabase
    fun `latest returns every team to a system admin`() {
        insertCheck(TEAM_1_MONITOR, secondsFromNow = 10, pingMs = 1)
        insertCheck(TEAM_2_MONITOR, secondsFromNow = 10, pingMs = 1)

        latest(TEAM_1_MONITOR, TEAM_2_MONITOR).andExpect {
            status { isOk() }
            jsonPath("$.length()") { value(2) }
        }
    }

    @Test
    @MockUser
    fun `latest limits the number of monitors and results`() {
        latest(*Array(101) { "monitor$it" }).andExpect { status { isBadRequest() } }
        latest(TEAM_1_MONITOR, size = 101).andExpect { status { isBadRequest() } }
        latest(TEAM_1_MONITOR, size = 0).andExpect { status { isBadRequest() } }
    }

    @Test
    fun `test if secured`() {
        mockMvc.get("/v1/check-result").andExpect {
            status { isUnauthorized() }
        }
    }

    @Test
    @MockUser(MockUsers.USER3)
    fun `test if secured by permissions teamId`() {
        mockMvc.get("/v1/check-result?teamId=4Lxhu5YKWPBr&page=0&size=10").andExpect {
            status { isForbidden() }
        }
    }

    @Test
    @MockUser(MockUsers.USER3)
    fun `test if secured by permissions monitorId`() {
        mockMvc.get("/v1/check-result?monitorId=k6A6bEK7C9pC&page=0&size=10").andExpect {
            status { isForbidden() }
        }
    }

    @Test
    @MockUser
    @ClearInitDatabase
    fun `test if accessible with user`() {
        mockMvc.get("/v1/check-result?page=0&size=10").andExpect {
            status { isOk() }
            content {
                contentType(MediaType.APPLICATION_JSON)
                jsonPath("$.data.length()") { value(10) }
            }
        }
    }

    @Test
    @MockAdmin
    @ClearInitDatabase
    fun `test if accessible with admin user`() {
        mockMvc.get("/v1/check-result?teamId=4Lxhu5YKWPBr&page=0&size=10").andExpect {
            status { isOk() }
            content {
                contentType(MediaType.APPLICATION_JSON)
                jsonPath("$.data.length()") { value(10) }
            }
        }
    }

    @Test
    @MockUser
    @ClearInitDatabase
    fun `test if accessible with team admin`() {
        mockMvc.get("/v1/check-result?teamId=4Lxhu5YKWPBr&page=0&size=10").andExpect {
            status { isOk() }
            content {
                contentType(MediaType.APPLICATION_JSON)
                jsonPath("$.data.length()") { value(10) }
            }
        }
    }

    @Test
    @MockUser(MockUsers.USER2)
    @ClearInitDatabase
    fun `test if accessible with team user`() {
        mockMvc.get("/v1/check-result?teamId=4Lxhu5YKWPBr&page=0&size=10").andExpect {
            status { isOk() }
            content {
                contentType(MediaType.APPLICATION_JSON)
                jsonPath("$.data.length()") { value(10) }
            }
        }
    }
}
