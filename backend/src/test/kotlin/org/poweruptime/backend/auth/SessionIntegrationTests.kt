package org.poweruptime.backend.auth

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.poweruptime.backend.configuration.toJSON
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ClearInitDatabase
import org.poweruptime.backend.core.MockAdmin
import org.poweruptime.backend.core.MockUser
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.core.toDto
import org.poweruptime.backend.features.authentication.JwtResponse
import org.poweruptime.backend.features.authentication.service.AuthService
import org.poweruptime.backend.features.authentication.service.SessionService
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.MediaType
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.delete
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.post
import java.time.Instant

class SessionIntegrationTests(
    @Autowired private val mvc: MockMvc,
    @Autowired private val sessionService: SessionService,
    @Autowired private val authService: AuthService,
) : BaseTestWithReusingContainers() {
    private fun login(): JwtResponse = mvc
        .post("/v1/auth/login") {
            content = ModelFactory.getAdminSignInDto().toJSON()
            contentType = MediaType.APPLICATION_JSON
        }.andReturn()
        .toDto<JwtResponse>()

    private fun refresh(refreshToken: String?) = mvc.post("/v1/auth/refresh") {
        content = mapOf("refreshToken" to refreshToken, "sessionInformation" to "TestTestTestTest").toJSON()
        contentType = MediaType.APPLICATION_JSON
    }

    @Test
    @ClearInitDatabase
    fun `test success`() {
        // Make explicit a login attempt, so we definitely have a session stored
        val jwtResponse = mvc
            .post("/v1/auth/login") {
                content = ModelFactory.getAdminSignInDto().toJSON()
                contentType = MediaType.APPLICATION_JSON
            }.andReturn()
            .toDto<JwtResponse>()

        mvc
            .get("/v1/profile/sessions") {
                headers {
                    setBearerAuth(jwtResponse.accessToken)
                }
            }.andExpect {
                status { isOk() }
                content {
                    contentType(MediaType.APPLICATION_JSON)
                    jsonPath("$.data") { isArray() }
                    jsonPath("$.numberOfItems") { value(1) }
                }
            }
    }

    @Test
    fun `test fail without auth`() {
        mvc.get("/v1/user/sessions").andExpect {
            status { isUnauthorized() }
        }
    }

    @Test
    @MockUser
    fun `test delete fail session of another user`() {
        val refreshToken = login().refreshToken!!
        val session = sessionService.getByTokenOrThrow(refreshToken)
        // Having a session of their own must not help
        sessionService.createSessionIfNeeded(true, "TestTestTestTest", authService.getByEmail("test1@test.org"))

        mvc.delete("/v1/profile/sessions/${session.publicId}").andExpect {
            status { isNotFound() }
        }

        refresh(refreshToken).andExpect { status { isOk() } }
    }

    @Test
    fun `test reused refresh token ends the session`() {
        val firstToken = login().refreshToken
        val secondToken = refresh(firstToken).andReturn().toDto<JwtResponse>().refreshToken

        refresh(firstToken).andExpect { status { isUnauthorized() } }
        refresh(secondToken).andExpect { status { isUnauthorized() } }
    }

    @Test
    @ClearInitDatabase
    fun `test refresh marks the session as recently used`() {
        val oldestToken = login().refreshToken!!
        val oldest = sessionService.getByTokenOrThrow(oldestToken)
        val newest = login()

        refresh(oldestToken).andExpect { status { isOk() } }

        assertThat(sessionService.getByTokenOrThrow(oldestToken).updatedAt).isAfter(oldest.updatedAt)
        mvc
            .get("/v1/profile/sessions?sort=updatedAt_desc") {
                headers {
                    setBearerAuth(newest.accessToken)
                }
            }.andExpect {
                status { isOk() }
                jsonPath("$.data[0].id") { value(oldest.publicId) }
            }
    }

    @Test
    @ClearInitDatabase
    fun `test clear old sessions with refresh tokens`() {
        val refreshToken = login().refreshToken

        assertThat(sessionService.clearSessionsOlderThan(Instant.now().minusSeconds(3600))).isZero()
        refresh(refreshToken).andExpect { status { isOk() } }

        assertThat(sessionService.clearSessionsOlderThan(Instant.now().plusSeconds(3600))).isPositive()
    }

    @Test
    @MockAdmin
    fun `test delete fail not existing session`() {
        mvc.delete("/v1/user/sessions/1111111").andExpect {
            status { isNotFound() }
        }
    }
}
