package org.poweruptime.backend.monitor.checker

import com.sun.net.httpserver.HttpServer
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.Mockito.mock
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.features.monitor.checkers.domain.DomainExpiry
import org.poweruptime.backend.features.monitor.checkers.domain.DomainExpiryLookup
import org.poweruptime.backend.features.monitor.checkers.domain.DomainExpiryMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.domain.DomainExpiryMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.domain.registeredDomainOf
import org.poweruptime.backend.features.monitor.model.MonitorType
import org.poweruptime.backend.features.team.service.TeamSettingService
import java.net.InetAddress
import java.net.InetSocketAddress
import java.time.Duration
import java.time.Instant
import java.time.ZoneId
import java.util.concurrent.Executors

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

    private fun lookup() = DomainExpiryLookup("$url/dns.json") { nanos }

    private fun checker() = DomainExpiryMonitorChecker(teamSettingService, lookup())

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

    @Test
    fun `finds the registered domain of a host`() {
        assertThat(registeredDomainOf("WWW.Example.com.")).isEqualTo("example.com")
        assertThat(registeredDomainOf("a.b.example.co.uk")).isEqualTo("example.co.uk")
        assertThat(registeredDomainOf("www.münchen.de")).isEqualTo("xn--mnchen-3ya.de")
        // The name of the page belongs to GitHub
        assertThat(registeredDomainOf("somebody.github.io")).isEqualTo("github.io")

        for (host in listOf(
            "localhost", "backend", "app.internal", "10.0.0.1", "[::1]", "co.uk", "", "a..b",
            "ä".repeat(
                99,
            ),
        )) {
            assertThat(registeredDomainOf(host)).describedAs(host).isNull()
        }
    }

    @Test
    fun `gives a registry that is down a break, if the check is about something else`() {
        val lookup = lookup()
        answers["/com/domain/example.com"] = 500 to ""
        repeat(3) {
            assertThat((lookup.lookUpOrUnknown("example.com") as DomainExpiry.Unknown).reason)
                .isEqualTo(DomainExpiry.Reason.UNREACHABLE)
        }
        assertThat(requests).containsExactly("/dns.json", "/com/domain/example.com")

        answers["/com/domain/example.com"] = expiresIn(20)
        nanos += Duration.ofMinutes(16).toNanos()
        repeat(3) { assertThat(lookup.lookUpOrUnknown("example.com")).isInstanceOf(DomainExpiry.Expires::class.java) }
        assertThat(requests).hasSize(3)

        // The date from before is still good while the registry is down
        answers["/com/domain/example.com"] = 500 to ""
        nanos += Duration.ofDays(1).toNanos()
        repeat(3) { assertThat(lookup.lookUpOrUnknown("example.com")).isInstanceOf(DomainExpiry.Expires::class.java) }
        assertThat(requests).hasSize(4)

        answers["/com/domain/broken.com"] = 200 to "<html>"
        assertThat(lookup.lookUpOrUnknown("broken.com")).isInstanceOf(DomainExpiry.Unknown::class.java)
    }

    @Test
    fun `uses what another monitor learned during the break`() {
        val lookup = lookup()
        answers["/com/domain/example.com"] = 500 to ""
        assertThat(lookup.lookUpOrUnknown("example.com")).isInstanceOf(DomainExpiry.Unknown::class.java)

        answers["/com/domain/example.com"] = expiresIn(20)
        lookup.lookUp("example.com")
        assertThat(lookup.lookUpOrUnknown("example.com")).isInstanceOf(DomainExpiry.Expires::class.java)
    }

    @Test
    fun `monitors of the same domain share a request`() {
        val lookup = lookup()
        answers["/com/domain/example.com"] = expiresIn(20)

        val results = Executors.newVirtualThreadPerTaskExecutor().use { executor ->
            (1..20).map { executor.submit<DomainExpiry> { lookup.lookUp("example.com") } }.map { it.get() }
        }

        assertThat(results).hasSize(20).allMatch { it is DomainExpiry.Expires }
        assertThat(requests).containsExactly("/dns.json", "/com/domain/example.com")
    }
}
