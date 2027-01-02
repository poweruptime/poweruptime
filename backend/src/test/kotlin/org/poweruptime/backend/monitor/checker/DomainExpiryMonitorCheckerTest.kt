package org.poweruptime.backend.monitor.checker

import com.sun.net.httpserver.HttpServer
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.Mockito.mock
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.features.monitor.checkers.domain.DomainExpiryMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.domain.DomainExpiryMonitorDataRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import org.poweruptime.backend.features.team.service.TeamSettingService
import java.net.InetAddress
import java.net.InetSocketAddress
import java.time.Duration
import java.time.Instant
import java.time.ZoneId

class DomainExpiryMonitorCheckerTest {
    private lateinit var server: HttpServer
    private val requests = mutableListOf<String>()

    /** By path */
    private val answers = mutableMapOf<String, Pair<Int, String>>()
    private val url get() = "http://127.0.0.1:${server.address.port}"
    private val teamSettingService = mock(TeamSettingService::class.java) { ZoneId.of("UTC") }

    @BeforeEach
    fun start() {
        server = HttpServer.create(InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0).apply {
            createContext("/") { exchange ->
                requests += exchange.requestURI.path
                val (code, text) = answers[exchange.requestURI.path] ?: (404 to "")
                exchange.sendResponseHeaders(code, text.length.toLong().takeIf { it > 0 } ?: -1)
                exchange.responseBody.use { it.write(text.toByteArray()) }
            }
            start()
        }
        answers["/dns.json"] = 200 to """{"services": [[["com", "net"], ["$url/com/"]], [["co.uk"], ["$url/uk/"]]]}"""
    }

    @AfterEach
    fun stop() = server.stop(0)

    private var nanos = 0L

    private fun checker() = DomainExpiryMonitorChecker(teamSettingService, "$url/dns.json") { nanos }

    private fun DomainExpiryMonitorChecker.check(domain: String, validDaysLeft: Long? = null) = execute(
        ModelFactory.getTestMonitor(MonitorType.DOMAIN_EXPIRY),
        DomainExpiryMonitorDataRecord(domain, validDaysLeft),
    )

    private fun expiresIn(days: Long) = 200 to """{"events": [{"eventAction": "registration", "eventDate":
        "1995-08-14T04:00:00Z"}, {"eventAction": "expiration", "eventDate":
        "${Instant.now().plus(Duration.ofDays(days)).plusSeconds(60)}"}]}"""

    @Test
    fun `tells how many days are left`() {
        answers["/com/domain/example.com"] = expiresIn(20)
        answers["/uk/domain/example.co.uk"] = expiresIn(-20)

        checker().check("Example.com").let {
            assertThat(it.isUp).isTrue()
            assertThat(it.message).startsWith("Example.com expires in 20 day(s) on ")
        }
        assertThat(checker().check("example.com", 20).isUp).isTrue()
        assertThat(checker().check("example.com", 21).title).isEqualTo("Domain expires soon")
        assertThat(checker().check("example.co.uk").title).isEqualTo("Domain expired")
    }

    @Test
    fun `explains why there is no date`() {
        answers["/com/domain/no-date.com"] = 200 to "{}"
        answers["/com/domain/limited.com"] = 429 to ""

        assertThat(checker().check("unknown.com").title).isEqualTo("Domain not found")
        assertThat(checker().check("no-date.com").title).isEqualTo("No expiry date")
        assertThat(checker().check("example.at").title).isEqualTo("Domain ending not supported")
        assertThat(checker().check("limited.com").message).isEqualTo("127.0.0.1 answered with status code 429")
    }

    @Test
    fun `remembers the date while the registry is down, but not if the domain is gone`() {
        val checker = checker()
        fun checkNextDay() = checker.check("example.com").also { nanos += Duration.ofDays(1).toNanos() }

        answers["/com/domain/example.com"] = expiresIn(20)
        assertThat(checkNextDay().isUp).isTrue()
        answers["/com/domain/example.com"] = 500 to ""
        assertThat(checkNextDay().isUp).isTrue()

        answers["/com/domain/example.com"] = 404 to " ".repeat(5 * 1024 * 1024)
        assertThat(checkNextDay().title).isEqualTo("Domain not found")
        answers["/com/domain/example.com"] = 500 to ""
        assertThat(checkNextDay().isUp).isFalse()
    }

    @Test
    fun `endless answers fail`() {
        answers["/com/domain/example.com"] = 200 to " ".repeat(5 * 1024 * 1024)
        assertThat(checker().check("example.com").title).isEqualTo("Connection error")
    }

    @Test
    fun `asks the registry only once, but again after an error`() {
        val checker = checker()
        answers["/com/domain/example.com"] = 500 to ""
        assertThat(checker.check("example.com").isUp).isFalse()

        answers["/com/domain/example.com"] = expiresIn(20)
        repeat(3) { assertThat(checker.check("example.com").isUp).isTrue() }

        assertThat(requests).containsExactly("/dns.json", "/com/domain/example.com", "/com/domain/example.com")
    }
}
