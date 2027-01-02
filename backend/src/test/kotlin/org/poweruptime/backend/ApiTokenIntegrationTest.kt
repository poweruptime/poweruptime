package org.poweruptime.backend

import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.hamcrest.Matchers.contains
import org.hamcrest.Matchers.greaterThanOrEqualTo
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.JdbcTransaction
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.poweruptime.backend.configuration.puJsonMapper
import org.poweruptime.backend.configuration.toJSON
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ClearInitDatabase
import org.poweruptime.backend.core.MockAdmin
import org.poweruptime.backend.core.MockUser
import org.poweruptime.backend.core.MockUsers
import org.poweruptime.backend.core.exceptions.ForbiddenException
import org.poweruptime.backend.core.setMFACode
import org.poweruptime.backend.features.apiToken.ApiToken
import org.poweruptime.backend.features.apiToken.ApiTokenScope
import org.poweruptime.backend.features.apiToken.ApiTokenService
import org.poweruptime.backend.features.apiToken.CreateApiTokenDto
import org.poweruptime.backend.features.apiToken.CreatedApiTokenResponse
import org.poweruptime.backend.features.apiToken.UpdateApiTokenDto
import org.poweruptime.backend.features.authentication.model.SystemRole
import org.poweruptime.backend.features.authentication.model.User
import org.poweruptime.backend.features.authentication.model.rowToUserRecord
import org.poweruptime.backend.features.info.instanceSetting.InstanceSettingService
import org.poweruptime.backend.features.maintenance.model.Maintenance
import org.poweruptime.backend.features.monitor.model.CheckResult
import org.poweruptime.backend.features.monitor.model.Monitor
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.statusPage.model.StatusPage
import org.poweruptime.backend.features.tag.Tag
import org.poweruptime.backend.features.tag.TagVariant
import org.poweruptime.backend.features.team.dto.UpdateTeamUserDto
import org.poweruptime.backend.features.team.model.Team
import org.poweruptime.backend.features.team.model.TeamRole
import org.poweruptime.backend.features.team.model.TeamUser
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpMethod
import org.springframework.http.MediaType
import org.springframework.test.context.jdbc.Sql
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.ResultActionsDsl
import org.springframework.test.web.servlet.delete
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.post
import org.springframework.test.web.servlet.put
import org.springframework.test.web.servlet.request
import tools.jackson.module.kotlin.readValue
import java.time.Instant
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

private const val TEAM_1 = "4Lxhu5YKWPBr"
private const val TEAM_2 = "wERfKhghD98U"
private const val TEAM_1_MONITOR = "6XSKoPbRhSsb"
private const val TEAM_2_MONITOR = "pbP9gekfhG44"
private const val TEAM_2_ID = 2u
private const val USER1_ID = 2u

// The tests change roles and memberships, which other test classes expect to be unchanged
@Sql(
    "/db/changelog/scripts/10000-delete-all.sql",
    "/db/changelog/scripts/9999-data.sql",
    executionPhase = Sql.ExecutionPhase.AFTER_TEST_CLASS,
)
class ApiTokenIntegrationTest(
    @Autowired private val mockMvc: MockMvc,
    @Autowired private val apiTokenService: ApiTokenService,
    @Autowired private val instanceSettingService: InstanceSettingService,
) : BaseTestWithReusingContainers() {
    @BeforeEach
    fun allowCreation() = instanceSettingService.setUserAllowedToCreateApiTokens(true)

    // Creation

    @Test
    fun `needs a login`() {
        mockMvc.get("/v1/api-token").andExpect { status { isUnauthorized() } }
        create().andExpect { status { isUnauthorized() } }
    }

    @Test
    @MockUser
    @ClearInitDatabase
    fun `team admin creates a token that is stored as a hash and only shown once`() {
        val created = create().andExpect { status { isCreated() } }.created()

        assertThat(created.token).startsWith("pu_").hasSizeGreaterThan(40)
        assertThat(created.apiToken.scopes).containsExactly(ApiTokenScope.MONITOR_READ)
        assertThat(transaction { ApiToken.selectAll().single()[ApiToken.tokenHash] }).doesNotContain(created.token)

        val list = mockMvc.get("/v1/api-token").andExpect {
            status { isOk() }
            jsonPath("$.data.length()") { value(1) }
            jsonPath("$.data[0].id") { value(created.apiToken.id) }
            jsonPath("$.data[0].scopes[0]") { value("monitor:read") }
        }
        assertThat(list.andReturn().response.contentAsString).doesNotContain(created.token)

        call("/v1/monitor/$TEAM_1_MONITOR", created.token).andExpect { status { isOk() } }
    }

    @Test
    @MockUser
    @ClearInitDatabase
    fun `users keep their tokens but can not create new ones if the instance setting is off`() {
        val token = create().andExpect { status { isCreated() } }.created()
        instanceSettingService.setUserAllowedToCreateApiTokens(false)

        mockMvc.get("/v1/info/isUserAllowedToCreateApiTokens").andExpect { jsonPath("$.it") { value(false) } }
        create().andExpect {
            status { isForbidden() }
            jsonPath("$.codeName") { value("API_TOKEN_CREATION_DISABLED") }
        }
        call("/v1/monitor", token.token).andExpect { status { isOk() } }
        rename(token.apiToken.id).andExpect { status { isOk() } }
        mockMvc.delete("/v1/api-token/${token.apiToken.id}").andExpect { status { isOk() } }
    }

    @Test
    @MockAdmin
    @ClearInitDatabase
    fun `system admin creates a token although the instance setting is off`() {
        transaction { addTeamUser(userId = 1u, teamId = 1u) }
        instanceSettingService.setUserAllowedToCreateApiTokens(false)

        create().andExpect { status { isCreated() } }
    }

    @Test
    @MockUser(MockUsers.USER2)
    @ClearInitDatabase
    fun `team member can not create or list team tokens`() {
        create().andExpect { status { isForbidden() } }
        mockMvc.get("/v1/api-token?teamId=$TEAM_1").andExpect { status { isForbidden() } }
    }

    @Test
    @MockAdmin
    @ClearInitDatabase
    fun `system admin can not create a token for a team without being a member`() {
        create().andExpect { status { isForbidden() } }
    }

    @Test
    @MockUser
    @ClearInitDatabase
    fun `rejects invalid input`() {
        create(createDto(scopes = emptySet())).andExpect { status { isBadRequest() } }
        create(createDto(expiresAt = Instant.now().minusSeconds(1))).andExpect { status { isBadRequest() } }
        create(createDto().toJSON().replace("monitor:read", "everything")).andExpect { status { isBadRequest() } }
    }

    @Test
    @MockUser(MockUsers.USER4)
    @ClearInitDatabase
    fun `needs an MFA code if the user has MFA`() {
        transaction { addTeamUser(userId = 5u, teamId = 1u) }

        create().andExpect {
            status { isForbidden() }
            jsonPath("$.codeName") { value("MFA_CODE_REQUIRED") }
        }
        assertThat(transaction { ApiToken.selectAll().count() }).isZero()

        mockMvc.post("/v1/api-token") {
            contentType = MediaType.APPLICATION_JSON
            content = createDto().toJSON()
            headers { setMFACode("7tyjXh9ckw") }
        }.andExpect { status { isCreated() } }
    }

    // Authentication

    @Test
    @ClearInitDatabase
    fun `rejects unknown, expired and revoked tokens`() {
        call("/v1/monitor", "pu_unknown").andExpect { status { isUnauthorized() } }

        val token = token()
        call("/v1/monitor", token).andExpect { status { isOk() } }
        transaction { ApiToken.update { it[expiresAt] = Instant.now().minusSeconds(1) } }
        call("/v1/monitor", token).andExpect { status { isUnauthorized() } }

        transaction { ApiToken.update { it[expiresAt] = Instant.now().plusSeconds(60) } }
        call("/v1/monitor", token).andExpect { status { isOk() } }
        apiTokenService.revokeAllOfUser(USER1_ID.toULong())
        call("/v1/monitor", token).andExpect { status { isUnauthorized() } }
    }

    @Test
    @ClearInitDatabase
    fun `stops working when the owner is deactivated, demoted or the team is deleted`() {
        val token = token()
        fun expectWorksOnlyAfterUndo(change: () -> Unit, undo: () -> Unit) {
            transaction { change() }
            call("/v1/monitor", token).andExpect { status { isUnauthorized() } }
            transaction { undo() }
            call("/v1/monitor", token).andExpect { status { isOk() } }
        }

        fun setActivated(value: Boolean) = User.update({ User.publicId eq MockUsers.USER1 }) { it[activated] = value }
        expectWorksOnlyAfterUndo({ setActivated(false) }, { setActivated(true) })

        fun setRole(value: TeamRole) = TeamUser.update({ TeamUser.userId eq USER1_ID.toULong() }) { it[role] = value }
        expectWorksOnlyAfterUndo({ setRole(TeamRole.MEMBER) }, { setRole(TeamRole.ADMIN) })

        fun setDeleted(value: Instant?) = Team.update({ Team.publicId eq TEAM_1 }) { it[deleted] = value }
        expectWorksOnlyAfterUndo({ setDeleted(Instant.now()) }, { setDeleted(null) })
    }

    @Test
    @ClearInitDatabase
    fun `remembers the last use at most once a minute`() {
        val token = token()
        fun lastUsedAt() = transaction { ApiToken.selectAll().single()[ApiToken.lastUsedAt] }
        assertThat(lastUsedAt()).isNull()

        call("/v1/monitor", token)
        val first = lastUsedAt()
        assertThat(first).isNotNull()

        call("/v1/monitor", token)
        assertThat(lastUsedAt()).isEqualTo(first)

        transaction { ApiToken.update { it[ApiToken.lastUsedAt] = Instant.now().minusSeconds(120) } }
        call("/v1/monitor", token)
        assertThat(lastUsedAt()).isAfterOrEqualTo(first)
    }

    // Scopes

    @Test
    @ClearInitDatabase
    fun `each scope only opens its own endpoints`() {
        val urls = mapOf(
            ApiTokenScope.MONITOR_READ to "/v1/monitor/dashboard",
            ApiTokenScope.MAINTENANCE_READ to "/v1/maintenance?teamId=$TEAM_1",
            ApiTokenScope.STATUS_PAGE_READ to "/v1/status-page?teamId=$TEAM_1",
            ApiTokenScope.CHECK_RESULT_READ to "/v1/check-result",
            ApiTokenScope.TAG_READ to "/v1/tag",
        )
        // Written out on purpose, because `ApiTokenScope.grants` is what the authorization uses
        val opened = mapOf(
            ApiTokenScope.MONITOR_READ to ApiTokenScope.MONITOR_READ,
            ApiTokenScope.MONITOR_WRITE to ApiTokenScope.MONITOR_READ,
            ApiTokenScope.MAINTENANCE_READ to ApiTokenScope.MAINTENANCE_READ,
            ApiTokenScope.MAINTENANCE_WRITE to ApiTokenScope.MAINTENANCE_READ,
            ApiTokenScope.STATUS_PAGE_READ to ApiTokenScope.STATUS_PAGE_READ,
            ApiTokenScope.STATUS_PAGE_WRITE to ApiTokenScope.STATUS_PAGE_READ,
            ApiTokenScope.CHECK_RESULT_READ to ApiTokenScope.CHECK_RESULT_READ,
            ApiTokenScope.TAG_READ to ApiTokenScope.TAG_READ,
        )

        ApiTokenScope.entries.forEach { scope ->
            val token = token(scope)
            urls.forEach { (required, url) ->
                call(url, token).andExpect {
                    if (required == opened.getValue(scope)) {
                        status { isOk() }
                    } else {
                        status { isForbidden() }
                        jsonPath("$.codeName") { value("API_TOKEN_SCOPE_MISSING") }
                    }
                }
            }
        }
    }

    @Test
    @ClearInitDatabase
    fun `latest check results need their own scope and stay in the team of the token, also for system admins`() {
        transaction {
            CheckResult.insert {
                it[monitorId] =
                    Monitor.selectAll().where { Monitor.publicId eq TEAM_2_MONITOR }.single()[Monitor.id].value
                it[status] = MonitorStatus.UP
            }
            User.update({ User.publicId eq MockUsers.USER1 }) { it[role] = SystemRole.ADMIN }
        }
        val url = "/v1/check-result/latest?monitorIds=$TEAM_1_MONITOR,$TEAM_2_MONITOR&size=1"

        call(url, token(ApiTokenScope.CHECK_RESULT_READ)).andExpect {
            status { isOk() }
            jsonPath("$[*].monitorId", contains(TEAM_1_MONITOR))
        }
        call(url, token(ApiTokenScope.MONITOR_READ)).andExpect {
            status { isForbidden() }
            jsonPath("$.codeName") { value("API_TOKEN_SCOPE_MISSING") }
        }
    }

    @Test
    @ClearInitDatabase
    fun `read scope can not write`() {
        call("/v1/monitor/$TEAM_1_MONITOR/pause", token(ApiTokenScope.MONITOR_READ), HttpMethod.PUT)
            .andExpect { status { isForbidden() } }
        call("/v1/monitor/$TEAM_1_MONITOR/pause", token(ApiTokenScope.MONITOR_WRITE), HttpMethod.PUT)
            .andExpect { status { isOk() } }
    }

    @Test
    @ClearInitDatabase
    fun `endpoints without a scope reject every token, also of system admins`() {
        transaction {
            User.update({ User.publicId eq MockUsers.USER1 }) { it[role] = SystemRole.ADMIN }
        }
        val token = token(*ApiTokenScope.entries.toTypedArray())

        listOf(
            "/v1/profile",
            "/v1/api-token",
            "/v1/team",
            "/v1/team/$TEAM_1/user",
            "/v1/notification-method?teamId=$TEAM_1",
            "/v1/notification",
            "/v1/user",
            "/v1/instance-settings",
            "/v1/dead-letter",
            "/v1/sse",
            "/v1/info/time",
        ).forEach { url ->
            call(url, token).andExpect {
                status { isForbidden() }
                jsonPath("$.codeName") { value("API_TOKEN_NOT_SUPPORTED") }
            }
        }
        call("/v1/api-token", token, HttpMethod.POST, createDto().toJSON()).andExpect { status { isForbidden() } }
        call("/v1/public/info/version", token).andExpect { status { isOk() } }
    }

    // Team

    @Test
    @ClearInitDatabase
    fun `can not reach another team of the owner, even if they are a system admin`() {
        transaction {
            addTeamUser(userId = USER1_ID, teamId = TEAM_2_ID)
            User.update({ User.publicId eq MockUsers.USER1 }) { it[role] = SystemRole.ADMIN }
        }
        val token = token(*ApiTokenScope.entries.toTypedArray())

        listOf(
            "/v1/monitor/$TEAM_2_MONITOR",
            "/v1/monitor?teamId=$TEAM_2",
            "/v1/monitor/dashboard?teamId=$TEAM_2",
            "/v1/maintenance?teamId=$TEAM_2",
            "/v1/status-page?teamId=$TEAM_2",
            "/v1/check-result?teamId=$TEAM_2",
            "/v1/check-result?monitorId=$TEAM_2_MONITOR",
            "/v1/tag?teamId=$TEAM_2",
        ).forEach { url -> call(url, token).andExpect { status { isForbidden() } } }

        call("/v1/monitor/$TEAM_2_MONITOR", token, HttpMethod.DELETE).andExpect { status { isForbidden() } }
        call("/v1/monitor/$TEAM_1_MONITOR/clone", token, HttpMethod.PUT, """{"teamId": "$TEAM_2"}""")
            .andExpect { status { isForbidden() } }
    }

    @Test
    @ClearInitDatabase
    fun `lists without a team only contain the team of the token`() {
        transaction { addTeamUser(userId = USER1_ID, teamId = TEAM_2_ID) }
        val token = token(ApiTokenScope.MONITOR_READ, ApiTokenScope.CHECK_RESULT_READ)

        call("/v1/monitor", token).andExpect {
            status { isOk() }
            jsonPath("$.numberOfItems") { value(3) }
            jsonPath("$.data[?(@.id == '$TEAM_2_MONITOR')]") { isEmpty() }
        }
        call("/v1/check-result?monitorId=$TEAM_1_MONITOR", token).andExpect {
            status { isOk() }
            jsonPath("$.numberOfItems") { value(20) }
        }

        transaction {
            CheckResult.insert {
                it[monitorId] =
                    Monitor.selectAll().where { Monitor.publicId eq TEAM_2_MONITOR }.single()[Monitor.id].value
                it[status] = MonitorStatus.UP
            }
        }
        call("/v1/check-result/latest?monitorIds=$TEAM_1_MONITOR,$TEAM_2_MONITOR&size=1", token).andExpect {
            status { isOk() }
            jsonPath("$[*].monitorId", contains(TEAM_1_MONITOR))
        }
    }

    @Test
    @ClearInitDatabase
    fun `creates and lists entities of its own team without naming the team`() {
        transaction { addTeamUser(userId = USER1_ID, teamId = TEAM_2_ID) }
        val token = token(*ApiTokenScope.entries.toTypedArray())

        createBodies.forEach { (url, body) ->
            call(url, token, HttpMethod.POST, body.withTeam(TEAM_2)).andExpect { status { isForbidden() } }
            call(url, token, HttpMethod.POST, body.withTeam(TEAM_1)).andExpect { status { isCreated() } }
        }
        createBodies.forEach { (url, body) ->
            call(url, token, HttpMethod.POST, body.replace("from-token", "without-team"))
                .andExpect { status { isCreated() } }
        }

        val teams = transaction {
            listOf(
                Monitor.selectAll().where { Monitor.name eq "without-team" }.single()[Monitor.teamId],
                Maintenance.selectAll().where { Maintenance.name eq "without-team" }.single()[Maintenance.teamId],
                StatusPage.selectAll().where { StatusPage.name eq "without-team" }.single()[StatusPage.teamId],
            )
        }
        assertThat(teams).containsOnly(1u)

        listOf("/v1/maintenance", "/v1/status-page").forEach { url ->
            val withTeam = call("$url?teamId=$TEAM_1", token).andExpect { status { isOk() } }
            val withoutTeam = call(url, token).andExpect {
                status { isOk() }
                jsonPath("$.numberOfItems") { value(greaterThanOrEqualTo(2)) }
            }
            assertThat(withoutTeam.andReturn().response.contentAsString)
                .isEqualTo(withTeam.andReturn().response.contentAsString)
        }
    }

    @Test
    @MockUser
    @ClearInitDatabase
    fun `logins still have to name the team`() {
        createBodies.forEach { (url, body) ->
            mockMvc.post(url) {
                contentType = MediaType.APPLICATION_JSON
                content = body
            }.andExpect { status { isBadRequest() } }
        }
        listOf("/v1/maintenance", "/v1/status-page").forEach { url ->
            mockMvc.get(url).andExpect { status { isBadRequest() } }
            mockMvc.get("$url?teamId=$TEAM_1").andExpect { status { isOk() } }
            mockMvc.get("$url?teamId=$TEAM_2").andExpect { status { isForbidden() } }
        }
    }

    @Test
    @ClearInitDatabase
    fun `pipeline starts and finishes a maintenance`() {
        val token = token(ApiTokenScope.MAINTENANCE_WRITE)

        val response = call("/v1/maintenance", token, HttpMethod.POST, createBodies.getValue("/v1/maintenance"))
            .andExpect { status { isCreated() } }
            .andReturn().response.contentAsString
        val id = puJsonMapper.readTree(response)["id"].asString()

        call("/v1/maintenance/$id/finish", token, HttpMethod.POST).andExpect { status { isNoContent() } }
        call("/v1/maintenance/$id", token).andExpect {
            status { isOk() }
            jsonPath("$.endedAt") { exists() }
        }
    }

    @Test
    @ClearInitDatabase
    fun `lists every tag once, also if the team has several members`() {
        transaction {
            assertThat(TeamUser.selectAll().where { TeamUser.teamId eq 1u.toULong() }.count()).isGreaterThan(1)
            listOf("api", "web").forEach { tag ->
                Tag.insert {
                    it[teamId] = 1u.toULong()
                    it[name] = tag
                    it[variant] = TagVariant.RED
                }
            }
        }

        call("/v1/tag?sort=name_asc", token(ApiTokenScope.TAG_READ)).andExpect {
            status { isOk() }
            jsonPath("$.numberOfItems") { value(2) }
            jsonPath("$.data[*].name") { value(contains("api", "web")) }
        }
    }

    // Management

    @Test
    @ClearInitDatabase
    fun `a demotion at the same time leaves no token behind`() {
        val executor = Executors.newSingleThreadExecutor()
        try {
            val creation = transaction {
                TeamUser.update({ TeamUser.userId eq USER1_ID.toULong() }) { it[role] = TeamRole.MEMBER }
                apiTokenService.revokeAllOfTeamUser(teamId = 1u, userId = USER1_ID.toULong())

                executor.submit { token() }.also {
                    // Waits for the demotion instead of creating a token that is never revoked
                    assertThat(blocksAnotherTransaction()).isTrue()
                    assertThat(it.isDone).isFalse()
                }
            }

            assertThatThrownBy { creation.get(10, TimeUnit.SECONDS) }
                .hasCauseInstanceOf(ForbiddenException::class.java)
            assertThat(transaction { ApiToken.selectAll().count() }).isZero()
        } finally {
            executor.shutdownNow()
        }
    }

    @Test
    @MockAdmin
    @ClearInitDatabase
    fun `system admins can tell apart the teams in which they can create tokens`() {
        mockMvc.get("/v1/team?role=ADMIN").andExpect {
            jsonPath("$.data[?(@.id == '$TEAM_1')]") { isNotEmpty() }
        }
        mockMvc.get("/v1/team?role=ADMIN&memberOnly=true").andExpect {
            status { isOk() }
            jsonPath("$.data[?(@.id == '$TEAM_1')]") { isEmpty() }
        }
        mockMvc.get("/v1/team/$TEAM_1").andExpect {
            jsonPath("$.role") { value("ADMIN") }
            jsonPath("$.membershipRole") { value(null) }
        }

        transaction { addTeamUser(userId = 1u, teamId = 1u) }
        mockMvc.get("/v1/team?role=ADMIN&memberOnly=true").andExpect {
            jsonPath("$.data[?(@.id == '$TEAM_1')]") { isNotEmpty() }
        }
        mockMvc.get("/v1/team/$TEAM_1").andExpect { jsonPath("$.membershipRole") { value("ADMIN") } }
    }

    @Test
    @MockUser
    @ClearInitDatabase
    fun `removing or demoting a member revokes their tokens of that team`() {
        fun addToken() {
            transaction {
                TeamUser.update({ TeamUser.userId eq 3u.toULong() }) { it[role] = TeamRole.ADMIN }
            }
            token(ApiTokenScope.MONITOR_READ, publicUserId = MockUsers.USER2)
            assertThat(transaction { ApiToken.selectAll().count() }).isEqualTo(1)
        }

        addToken()
        mockMvc.put("/v1/team/$TEAM_1/user") {
            contentType = MediaType.APPLICATION_JSON
            content = UpdateTeamUserDto(userId = MockUsers.USER2, role = TeamRole.MEMBER).toJSON()
        }.andExpect { status { isOk() } }
        assertThat(transaction { ApiToken.selectAll().count() }).isZero()

        addToken()
        mockMvc.delete("/v1/team/$TEAM_1/user/${MockUsers.USER2}").andExpect { status { isOk() } }
        assertThat(transaction { ApiToken.selectAll().count() }).isZero()
    }

    @Test
    @MockUser
    @ClearInitDatabase
    fun `team admin sees and revokes tokens of others but can not rename them`() {
        transaction { TeamUser.update({ TeamUser.userId eq 3u.toULong() }) { it[role] = TeamRole.ADMIN } }
        token(ApiTokenScope.MONITOR_READ, publicUserId = MockUsers.USER2)
        val id = transaction { ApiToken.selectAll().single()[ApiToken.publicId] }

        mockMvc.get("/v1/api-token").andExpect { jsonPath("$.numberOfItems") { value(0) } }
        mockMvc.get("/v1/api-token?teamId=$TEAM_1").andExpect {
            jsonPath("$.numberOfItems") { value(1) }
            jsonPath("$.data[0].user.id") { value(MockUsers.USER2) }
        }
        rename(id).andExpect { status { isNotFound() } }
        mockMvc.delete("/v1/api-token/$id").andExpect { status { isOk() } }
        mockMvc.delete("/v1/api-token/$id").andExpect { status { isNotFound() } }
    }

    @Test
    @MockUser(MockUsers.USER2)
    @ClearInitDatabase
    fun `team member can not revoke tokens of others`() {
        token()
        val id = transaction { ApiToken.selectAll().single()[ApiToken.publicId] }

        mockMvc.delete("/v1/api-token/$id").andExpect { status { isNotFound() } }
        mockMvc.delete("/v1/api-token?teamId=$TEAM_1").andExpect { status { isForbidden() } }
        mockMvc.delete("/v1/api-token").andExpect { status { isOk() } }
        assertThat(transaction { ApiToken.selectAll().count() }).isEqualTo(1)
    }

    @Test
    @MockUser
    @ClearInitDatabase
    fun `team admin revokes all tokens of the team but none of another team`() {
        transaction {
            TeamUser.update({ TeamUser.userId eq 3u.toULong() }) { it[role] = TeamRole.ADMIN }
            addTeamUser(userId = USER1_ID, teamId = TEAM_2_ID)
        }
        token()
        token(publicUserId = MockUsers.USER2)
        token(teamId = TEAM_2_ID)

        mockMvc.delete("/v1/api-token?teamId=$TEAM_1").andExpect { status { isOk() } }
        assertThat(transaction { ApiToken.selectAll().single()[ApiToken.teamId] }).isEqualTo(TEAM_2_ID.toULong())
    }

    @Test
    @MockUser
    @ClearInitDatabase
    fun `owner renames a token and revokes all of them`() {
        token()
        token()
        val id = transaction { ApiToken.selectAll().first()[ApiToken.publicId] }

        rename(id).andExpect {
            status { isOk() }
            jsonPath("$.name") { value("Renamed") }
        }
        mockMvc.delete("/v1/api-token").andExpect { status { isOk() } }
        assertThat(transaction { ApiToken.selectAll().count() }).isZero()
    }

    /** Waits up to ten seconds until another transaction waits for a row changed by this one */
    private fun JdbcTransaction.blocksAnotherTransaction(): Boolean {
        val deadline = Instant.now().plusSeconds(10)
        while (Instant.now() < deadline) {
            // Unlike `pg_stat_activity`, `pg_locks` is not cached for the rest of the transaction
            val blocks = exec(
                "SELECT EXISTS (SELECT FROM pg_locks WHERE NOT granted AND transactionid = pg_current_xact_id()::xid)",
            ) { it.next() && it.getBoolean(1) }
            if (blocks == true) return true
            Thread.sleep(20)
        }
        return false
    }

    /** Bodies without a `teamId` */
    private val createBodies = mapOf(
        "/v1/monitor" to """
            {
              "name": "from-token",
              "testIntervalSeconds": 60,
              "upsideDown": false,
              "data": {"_type": "TCP", "host": "127.0.0.1", "port": 80},
              "notificationMethodIds": [],
              "tags": []
            }
        """,
        "/v1/maintenance" to """
            {
              "title": "from-token",
              "monitorIds": ["$TEAM_1_MONITOR"],
              "startNow": true,
              "timeZone": "UTC",
              "visibility": "INTERNAL",
              "alertBehavior": "SUPPRESS"
            }
        """,
        "/v1/status-page" to """{"name": "from-token", "slug": "from-token", "groups": [], "domainNames": []}""",
    )

    private fun String.withTeam(teamId: String) = replaceFirst("{", """{"teamId": "$teamId",""")

    private fun createDto(
        scopes: Set<ApiTokenScope> = setOf(ApiTokenScope.MONITOR_READ),
        expiresAt: Instant? = Instant.now().plusSeconds(3600),
    ) = CreateApiTokenDto(teamId = TEAM_1, name = "CI", scopes = scopes, expiresAt = expiresAt)

    private fun create(dto: CreateApiTokenDto = createDto()) = create(dto.toJSON())

    private fun create(json: String) = mockMvc.post("/v1/api-token") {
        contentType = MediaType.APPLICATION_JSON
        content = json
    }

    private fun rename(id: String) = mockMvc.put("/v1/api-token") {
        contentType = MediaType.APPLICATION_JSON
        content = UpdateApiTokenDto(id = id, name = "Renamed").toJSON()
    }

    private fun ResultActionsDsl.created(): CreatedApiTokenResponse =
        puJsonMapper.readValue(andReturn().response.contentAsByteArray)

    private fun token(
        vararg scopes: ApiTokenScope = arrayOf(ApiTokenScope.MONITOR_READ),
        publicUserId: String = MockUsers.USER1,
        teamId: UInt = 1u,
    ): String {
        val user = transaction {
            User.selectAll().where { User.publicId eq publicUserId }.single().let { User.rowToUserRecord(it) }
        }
        return apiTokenService.create(user, teamId = teamId.toULong(), dto = createDto(scopes = scopes.toSet())).first
    }

    private fun call(url: String, token: String, method: HttpMethod = HttpMethod.GET, json: String? = null) =
        mockMvc.request(method, url) {
            header(HttpHeaders.AUTHORIZATION, "Bearer $token")
            json?.let {
                contentType = MediaType.APPLICATION_JSON
                content = it
            }
        }

    private fun addTeamUser(userId: UInt, teamId: UInt) = TeamUser.insert {
        it[TeamUser.userId] = userId.toULong()
        it[TeamUser.teamId] = teamId.toULong()
        it[role] = TeamRole.ADMIN
    }
}
