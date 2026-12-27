package org.poweruptime.backend.auth

import dev.turingcomplete.kotlinonetimepassword.GoogleAuthenticator
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Nested
import org.junit.jupiter.api.Test
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.ValueSource
import org.mockito.Mockito
import org.poweruptime.backend.configuration.toJSON
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.MockUser
import org.poweruptime.backend.core.MockUsers
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.core.getMFACode
import org.poweruptime.backend.core.resource.CustomHttpHeader
import org.poweruptime.backend.core.toDto
import org.poweruptime.backend.features.authentication.JwtResponse
import org.poweruptime.backend.features.authentication.LoginDto
import org.poweruptime.backend.features.authentication.model.UserRecord
import org.poweruptime.backend.features.authentication.service.MFAService
import org.poweruptime.backend.features.mail.emails.MFALowBackupCodesEmail
import org.poweruptime.backend.features.mail.service.SystemEmailService
import org.poweruptime.backend.features.profile.dto.ConfirmMFADto
import org.poweruptime.backend.features.profile.dto.SetupMFAResponse
import org.poweruptime.backend.features.user.service.UserService
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.MediaType
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.delete
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.post
import org.springframework.transaction.PlatformTransactionManager
import org.springframework.transaction.support.TransactionTemplate
import java.util.Date
import java.util.concurrent.CompletableFuture

class MFAIntegrationTest(
    @Autowired private val mockMvc: MockMvc,
    @Autowired private val mfaService: MFAService,
    @Autowired private val userService: UserService,
    @Autowired private val passwordEncoder: PasswordEncoder,
    @Autowired private val transactionManager: PlatformTransactionManager,
) : BaseTestWithReusingContainers() {
    @Nested
    @DisplayName("API Get /v1/profile/mfa")
    inner class SetupMFA {
        @Test
        fun `test if secured`() {
            mockMvc.get("/v1/profile/mfa").andExpect {
                status { isUnauthorized() }
            }
        }

        @Test
        @MockUser(MockUsers.USER2)
        fun `test if success not existing`() {
            mockMvc.get("/v1/profile/mfa").andExpect {
                status { isOk() }
                content {
                    jsonPath("$.base32Secret") { exists() }
                }
            }
        }

        @Test
        @MockUser(MockUsers.USER3)
        fun `test if success existing but inactive`() {
            mockMvc.get("/v1/profile/mfa").andExpect {
                status { isOk() }
                content {
                    jsonPath("$.base32Secret") { exists() }
                }
            }
        }

        @Test
        @MockUser(MockUsers.USER4)
        fun `test if fails when already confirmed`() {
            mockMvc.get("/v1/profile/mfa").andExpect {
                status { isBadRequest() }
            }
        }
    }

    @Nested
    @DisplayName("API Post /v1/profile/mfa")
    inner class ConfirmMFA {
        @Test
        fun `test if secured`() {
            mockMvc.post("/v1/profile/mfa").andExpect {
                status { isUnauthorized() }
            }
        }

        @Test
        @MockUser(MockUsers.USER3)
        fun `test if fails if not setup`() {
            mockMvc.post("/v1/profile/mfa").andExpect {
                status { isBadRequest() }
            }
        }

        @Test
        @MockUser(MockUsers.USER4)
        fun `test if fails if already confirmed`() {
            mockMvc
                .post("/v1/profile/mfa") {
                    content = ConfirmMFADto(
                        code = "123456",
                    ).toJSON()
                    contentType = MediaType.APPLICATION_JSON
                }.andExpect {
                    status { isBadRequest() }
                }
        }

        @Test
        @MockUser(MockUsers.USER3)
        fun `test if fails if wrong code`() {
            mockMvc
                .post("/v1/profile/mfa") {
                    content = ConfirmMFADto(
                        code = "123456",
                    ).toJSON()
                    contentType = MediaType.APPLICATION_JSON
                }.andExpect {
                    status { isBadRequest() }
                }
        }
    }

    @Test
    @MockUser(MockUsers.USER2)
    fun `test delete fails if not setup`() {
        mockMvc.delete("/v1/profile/mfa").andExpect {
            status { isBadRequest() }
        }
    }

    @Nested
    @DisplayName("Backup codes")
    inner class BackupCodes {
        private fun createWithBackupCodes(): Pair<UserRecord, List<String>> {
            val user = userService.create(ModelFactory.getCreateUserDto(), forcePasswordChange = false)
            val mfa = mfaService.create(user.id, null)
            val backupCodes = mfaService.activate(mfa.id, getMFACode(mfa.secret))
            return userService.getById(user.id) to backupCodes
        }

        @Test
        fun `test a code works for only one of several logins at the same time`() {
            val (user, backupCodes) = createWithBackupCodes()

            val successes = (0..<6)
                .map {
                    CompletableFuture.supplyAsync {
                        runCatching { mfaService.validate(user, backupCodes.first()) }.isSuccess
                    }
                }.count { it.join() }

            assertThat(successes).isEqualTo(1)
        }

        @Test
        fun `test email about few remaining codes counts only unused codes`() {
            val (user, backupCodes) = createWithBackupCodes()
            val systemEmailService = Mockito.mock(SystemEmailService::class.java)
            val service = MFAService(passwordEncoder, systemEmailService)

            backupCodes.take(7).forEach { code ->
                TransactionTemplate(transactionManager).executeWithoutResult { service.validate(user, code) }
            }

            val counts = Mockito
                .mockingDetails(systemEmailService)
                .invocations
                .map { (it.arguments[0] as MFALowBackupCodesEmail).backupCodesCount }
            assertThat(counts).containsExactly(4, 3)
        }
    }

    @Nested
    @DisplayName("Codes of the app")
    inner class Codes {
        private val windowInMilliseconds = 30_000L

        // Otherwise the current code could be the previous one before it is checked
        private fun waitForNewWindow(): Long {
            val untilNext = windowInMilliseconds - System.currentTimeMillis() % windowInMilliseconds
            if (untilNext < 5_000) {
                Thread.sleep(untilNext)
            }
            return System.currentTimeMillis()
        }

        private fun loginWithCodeOf(window: Int): Int {
            val user = userService.create(
                ModelFactory.getCreateUserDto(activated = true),
                forcePasswordChange = false,
            )
            val mfa = mfaService.create(user.id, null)
            mfaService.activate(mfa.id, getMFACode(mfa.secret, Date()))
            // Only now, so that the time for creating the user does not count
            val now = waitForNewWindow()

            return mockMvc
                .post("/v1/auth/login") {
                    contentType = MediaType.APPLICATION_JSON
                    content = LoginDto(email = user.email, password = "TestPassword123").toJSON()
                    headers {
                        set(
                            CustomHttpHeader.MFA_CODE,
                            getMFACode(mfa.secret, Date(now + window * windowInMilliseconds)),
                        )
                    }
                }.andReturn()
                .response
                .status
        }

        @ParameterizedTest
        @ValueSource(ints = [-1, 0, 1])
        fun `test the neighbouring codes are accepted`(window: Int) {
            assertThat(loginWithCodeOf(window)).isEqualTo(200)
        }

        @ParameterizedTest
        @ValueSource(ints = [-2, 2])
        fun `test other codes are refused`(window: Int) {
            assertThat(loginWithCodeOf(window)).isEqualTo(403)
        }
    }

    @Test
    @MockUser(MockUsers.USER3)
    fun `test if success setup, confirm, delete and setup again`() {
        val response = mockMvc
            .get("/v1/profile/mfa") {
                contentType = MediaType.APPLICATION_JSON
            }.andExpect {
                status { isOk() }
                content {
                    jsonPath("$.base32Secret") { exists() }
                }
            }.andReturn()
            .toDto<SetupMFAResponse>()

        // Make explicit a login attempt, so we definitely have the new mfa in the user auth object
        val jwtResponse = mockMvc
            .post("/v1/auth/login") {
                content = LoginDto(
                    email = "test3@test.org",
                    password = "test1234",
                    sessionInformation = null,
                    stayLoggedIn = false,
                ).toJSON()
                contentType = MediaType.APPLICATION_JSON
            }.andReturn()
            .toDto<JwtResponse>()

        mockMvc
            .post("/v1/profile/mfa") {
                headers {
                    setBearerAuth(jwtResponse.accessToken)
                }
                content = ConfirmMFADto(
                    code = GoogleAuthenticator(
                        base32secret = response.base32Secret.toByteArray(),
                    ).generate(),
                ).toJSON()
                contentType = MediaType.APPLICATION_JSON
            }.andExpect {
                status { isOk() }
                content {
                    jsonPath("$.backupCodes") { exists() }
                    jsonPath("$.backupCodes.length()") { value(10) }
                    jsonPath("$.backupCodes[0]") { exists() }
                }
            }

        mockMvc
            .delete("/v1/profile/mfa") {
                contentType = MediaType.APPLICATION_JSON
                headers {
                    setBearerAuth(jwtResponse.accessToken)
                    set(
                        CustomHttpHeader.MFA_CODE,
                        GoogleAuthenticator(
                            base32secret = response.base32Secret.toByteArray(),
                        ).generate(),
                    )
                }
            }.andExpect {
                status { isOk() }
            }

        val response2 = mockMvc
            .get("/v1/profile/mfa") {
                contentType = MediaType.APPLICATION_JSON
            }.andExpect {
                status { isOk() }
                content {
                    jsonPath("$.base32Secret") { exists() }
                }
            }.andReturn()
            .toDto<SetupMFAResponse>()

        assertThat(response.base32Secret).isNotEqualTo(response2.base32Secret)
    }
}
