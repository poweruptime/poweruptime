package org.poweruptime.backend.auth

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.poweruptime.backend.configuration.toJSON
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.core.toDto
import org.poweruptime.backend.core.utils.Config
import org.poweruptime.backend.features.authentication.JwtResponse
import org.poweruptime.backend.features.authentication.LoginDto
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.web.server.LocalServerPort
import org.springframework.http.MediaType
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.post
import org.springframework.util.LinkedMultiValueMap
import org.springframework.web.client.RestClient

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = [
        "poweruptime.rate-limit.enabled=true",
        // Long enough that the limit does not grow again during a test
        "poweruptime.rate-limit.duration-in-seconds=3600",
    ],
)
class RateLimitEnabledIntegrationTest(
    @Autowired private val mvc: MockMvc,
    @LocalServerPort private val port: Int,
    @Value(Config.RATE_LIMIT_TRIES) val rateLimitTries: Long,
) : BaseTestWithReusingContainers() {
    // Real requests, because the server itself reads the header. The local address is a trusted proxy.
    private val client by lazy { RestClient.create("http://localhost:$port/api") }

    private fun loginThroughProxy(forwardedFor: String): Int = client
        .post()
        .uri("/v1/auth/login")
        .header("X-Forwarded-For", forwardedFor)
        .contentType(MediaType.APPLICATION_JSON)
        .body(LoginDto(email = "unknown@test.org", password = "wrong-password").toJSON())
        .exchange { _, response -> response.statusCode.value() }

    @Test
    fun `test clients behind one proxy have separate limits`() {
        repeat(rateLimitTries.toInt() + 5) { loginThroughProxy("203.0.113.1") }

        assertThat(loginThroughProxy("203.0.113.1")).isEqualTo(429)
        assertThat(loginThroughProxy("203.0.113.2")).isEqualTo(401)
    }

    @Test
    fun `test clients cannot choose their own address`() {
        // The proxy adds the real address at the end
        repeat(rateLimitTries.toInt() + 5) { loginThroughProxy("198.51.100.$it, 203.0.113.3") }

        listOf("198.51.100.200, 203.0.113.3", "10.0.0.7, 203.0.113.3", "203.0.113.3").forEach {
            assertThat(loginThroughProxy(it)).isEqualTo(429)
        }
        assertThat(loginThroughProxy("198.51.100.200")).isEqualTo(401)
    }

    @Test
    fun `test limit per user reaches the client as too many requests`() {
        val accessToken = mvc
            .post("/v1/auth/login") {
                content = ModelFactory.getAdminSignInDto().toJSON()
                contentType = MediaType.APPLICATION_JSON
                // The other tests use up the limit of the default address
                with { it.apply { remoteAddr = "203.0.113.4" } }
            }.andReturn()
            .toDto<JwtResponse>()
            .accessToken

        val responses = (0..rateLimitTries).map {
            client
                .post()
                .uri("/v1/file")
                .headers { it.setBearerAuth(accessToken) }
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(LinkedMultiValueMap(mapOf("other" to listOf("value"))))
                .exchange { _, response -> response.statusCode.value() to String(response.body.readAllBytes()) }
        }

        assertThat(responses.dropLast(1).map { it.first }).doesNotContain(401, 429)
        assertThat(responses.last().first).isEqualTo(429)
        assertThat(responses.last().second).contains("\"codeName\":\"TOO_MANY_REQUESTS\"")
    }

    @Test
    fun `check if rate limit is enabled`() {
        repeat(rateLimitTries.toInt() + 20) {
            mvc.post("/v1/auth/login") {
                content = LoginDto(
                    email = "admin@admin.org",
                    password = "admin",
                ).toJSON()
                contentType = MediaType.APPLICATION_JSON
            }
        }

        mvc
            .post("/v1/auth/login") {
                content = LoginDto(
                    email = "admin@admin.org",
                    password = "admin",
                ).toJSON()
                contentType = MediaType.APPLICATION_JSON
            }.andExpect {
                status { isTooManyRequests() }
            }
    }
}

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = [
        "poweruptime.rate-limit.enabled=true",
        "poweruptime.rate-limit.duration-in-seconds=3600",
        // Like in the compose files, so the local address is not the proxy
        "server.tomcat.remoteip.internal-proxies=10.187.94.2/32",
    ],
)
class RateLimitOtherProxyIntegrationTest(
    @LocalServerPort private val port: Int,
    @Value(Config.RATE_LIMIT_TRIES) val rateLimitTries: Long,
) : BaseTestWithReusingContainers() {
    private val client by lazy { RestClient.create("http://localhost:$port/api") }

    @Test
    fun `test only the proxy can report the address of a client`() {
        val statuses = (0..rateLimitTries).map {
            client
                .post()
                .uri("/v1/auth/login")
                .header("X-Forwarded-For", "203.0.113.$it")
                .contentType(MediaType.APPLICATION_JSON)
                .body(LoginDto(email = "unknown@test.org", password = "wrong-password").toJSON())
                .exchange { _, response -> response.statusCode.value() }
        }

        assertThat(statuses.dropLast(1)).doesNotContain(429)
        assertThat(statuses.last()).isEqualTo(429)
    }
}

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = [
        "poweruptime.rate-limit.enabled=false",
    ],
)
class RateLimitDisabledIntegrationTest(
    @Autowired private val mvc: MockMvc,
    @Value(Config.RATE_LIMIT_TRIES) val rateLimitTries: Long,
) : BaseTestWithReusingContainers() {
    @Test
    fun `check if rate limit is disabled`() {
        repeat((rateLimitTries + 2).toInt()) {
            mvc
                .post("/v1/auth/login") {
                    content = LoginDto(
                        email = "admin@admin.org",
                        password = "admin1234",
                    ).toJSON()
                    contentType = MediaType.APPLICATION_JSON
                }.andExpect {
                    status { isOk() }
                }
        }
    }
}
