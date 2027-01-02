package org.poweruptime.backend.monitor.checker

import com.sun.net.httpserver.HttpExchange
import com.sun.net.httpserver.HttpServer
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.Mockito.mock
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.http.HttpHeader
import org.poweruptime.backend.features.monitor.checkers.http.HttpJsonAssertion
import org.poweruptime.backend.features.monitor.checkers.http.HttpJsonAssertionOperator
import org.poweruptime.backend.features.monitor.checkers.http.HttpMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.http.HttpMonitorDataAuthType
import org.poweruptime.backend.features.monitor.checkers.http.HttpMonitorDataContentType
import org.poweruptime.backend.features.monitor.checkers.http.HttpMonitorDataMethod
import org.poweruptime.backend.features.monitor.checkers.http.HttpMonitorDataRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import org.poweruptime.backend.features.team.service.TeamSettingService
import java.net.InetAddress
import java.net.InetSocketAddress

/** What is sent to and expected from a server, without the network */
class HttpMonitorExpectationTest {
    private val checker = HttpMonitorChecker(mock(TeamSettingService::class.java))
    private lateinit var server: HttpServer
    private var respond: (HttpExchange) -> String = { "" }

    @BeforeEach
    fun start() {
        server = HttpServer.create(InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0).apply {
            createContext("/") { exchange ->
                val body = respond(exchange).toByteArray()
                exchange.sendResponseHeaders(200, if (body.isEmpty()) -1 else body.size.toLong())
                exchange.responseBody.use { it.write(body) }
            }
            start()
        }
    }

    @AfterEach
    fun stop() = server.stop(0)

    private fun check(change: HttpMonitorDataRecord.() -> HttpMonitorDataRecord): CheckResultDto = checker.execute(
        ModelFactory.getTestMonitor(MonitorType.HTTP),
        HttpMonitorDataRecord(
            url = "http://127.0.0.1:${server.address.port}/",
            method = HttpMonitorDataMethod.GET,
            contentType = HttpMonitorDataContentType.JSON,
            allowedStatusCodeRanges = listOf("200 - 299"),
        ).change(),
    )

    @Test
    fun `custom headers are sent and replace the default ones`() {
        lateinit var exchange: HttpExchange
        respond = { current -> "OK".also { exchange = current } }

        val result = check {
            copy(
                headers = listOf(
                    HttpHeader("X-Api-Key", "secret"),
                    HttpHeader("X-Many", "1"),
                    HttpHeader("x-many", "2"),
                    HttpHeader("accept", "application/health+json"),
                ),
            )
        }

        assertThat(result.isUp).isTrue()
        assertThat(exchange.requestHeaders["X-Api-Key"]).containsExactly("secret")
        assertThat(exchange.requestHeaders["X-Many"]).containsExactly("1", "2")
        assertThat(exchange.requestHeaders["Accept"]).containsExactly("application/health+json")
    }

    @Test
    fun `bearer token is sent`() {
        respond = { it.requestHeaders.getFirst("Authorization") }

        val result = check {
            copy(authType = HttpMonitorDataAuthType.BEARER, bearerToken = "abc", searchTerm = "Bearer abc")
        }

        assertThat(result.isUp).isTrue()
    }

    @Test
    fun `inverted search term must not be found`() {
        respond = { "Fatal error" }
        assertThat(check { copy(searchTerm = "error", searchTermInverted = true) }).satisfies({
            assertThat(it.isUp).isFalse()
            assertThat(it.title).isEqualTo("Search term found in body")
        })
        assertThat(check { copy(searchTerm = "warning", searchTermInverted = true) }.isUp).isTrue()

        respond = { "" }
        assertThat(check { copy(searchTerm = "error", searchTermInverted = true) }.isUp).isTrue()
    }

    @Test
    fun `slow responses fail if the time is limited`() {
        respond = { "OK".also { Thread.sleep(300) } }

        assertThat(check { copy(maxResponseTimeMs = 200) }).satisfies({
            assertThat(it.isUp).isFalse()
            assertThat(it.title).isEqualTo("Response took too long")
            assertThat(it.pingMs).isGreaterThan(200)
        })
        assertThat(check { copy(maxResponseTimeMs = 4000) }.isUp).isTrue()
        assertThat(check { this }.isUp).isTrue()
    }

    private fun checkJson(path: String, operator: HttpJsonAssertionOperator, value: String? = null) =
        check { copy(jsonAssertions = listOf(HttpJsonAssertion(path, operator, value))) }

    @Test
    fun `json assertions`() {
        respond = {
            """{"status": "ok", "count": 3, "ratio": 1.50, "asText": "10", "ready": true, "nothing": null,
                "tags": ["a", "b"], "services": [{"name": "db", "up": true}, {"name": "mail", "up": false}]}"""
        }

        fun expectUp(path: String, operator: HttpJsonAssertionOperator, value: String? = null) =
            assertThat(checkJson(path, operator, value).isUp).describedAs("$path $operator $value").isTrue()

        fun expectDown(path: String, operator: HttpJsonAssertionOperator, value: String? = null) =
            assertThat(checkJson(path, operator, value).isUp).describedAs("$path $operator $value").isFalse()

        expectUp("$.status", HttpJsonAssertionOperator.EQUALS, "ok")
        expectDown("$.status", HttpJsonAssertionOperator.EQUALS, "OK")
        expectUp("$.ready", HttpJsonAssertionOperator.EQUALS, "true")
        expectUp("$.ratio", HttpJsonAssertionOperator.EQUALS, "1.5")
        expectUp("$.nothing", HttpJsonAssertionOperator.EQUALS, "null")
        expectUp("$.status", HttpJsonAssertionOperator.NOT_EQUALS, "down")
        expectDown("$.services[*].up", HttpJsonAssertionOperator.NOT_EQUALS, "false")
        expectUp("$.services[?(@.name == 'db')].up", HttpJsonAssertionOperator.EQUALS, "true")
        expectUp("$.tags", HttpJsonAssertionOperator.CONTAINS, "b")
        expectDown("$.tags", HttpJsonAssertionOperator.CONTAINS, "c")
        expectUp("$.status", HttpJsonAssertionOperator.CONTAINS, "o")
        expectUp("$.count", HttpJsonAssertionOperator.GREATER_THAN, "2.5")
        expectUp("$.count", HttpJsonAssertionOperator.GREATER_THAN, " 2.5 ")
        expectDown("$.count", HttpJsonAssertionOperator.GREATER_THAN, "3")
        expectUp("$.asText", HttpJsonAssertionOperator.LESS_THAN, "11")
        expectDown("$.status", HttpJsonAssertionOperator.LESS_THAN, "11")
        expectUp("$.nothing", HttpJsonAssertionOperator.EXISTS)
        expectDown("$.missing", HttpJsonAssertionOperator.EXISTS)
        expectDown("$.missing", HttpJsonAssertionOperator.NOT_EQUALS, "a")
        expectDown("$.services[?(@.name == 'x')].up", HttpJsonAssertionOperator.EXISTS)
    }

    @Test
    fun `json assertions explain what is wrong`() {
        respond = { """{"status": "degraded"}""" }
        assertThat(checkJson("$.status", HttpJsonAssertionOperator.EQUALS, "ok")).satisfies({
            assertThat(it.title).isEqualTo("JSON not as expected")
            assertThat(it.message).isEqualTo("Expected $.status to equal 'ok', but it is 'degraded'")
        })

        respond = { "<html></html>" }
        assertThat(checkJson("$.status", HttpJsonAssertionOperator.EXISTS).title)
            .isEqualTo("Response is not valid JSON")
    }
}
