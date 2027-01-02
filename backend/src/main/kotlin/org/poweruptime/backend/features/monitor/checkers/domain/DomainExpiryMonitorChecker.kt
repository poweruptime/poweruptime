package org.poweruptime.backend.features.monitor.checkers.domain

import com.github.benmanes.caffeine.cache.Caffeine
import com.github.benmanes.caffeine.cache.Ticker
import org.poweruptime.backend.configuration.puObjectMapper
import org.poweruptime.backend.core.utils.DateTimeUtils
import org.poweruptime.backend.features.monitor.checkers.CHECK_TIMEOUT_MS
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorChecker
import org.poweruptime.backend.features.monitor.checkers.MonitoringResultHandler
import org.poweruptime.backend.features.monitor.checkers.explainFailures
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import org.poweruptime.backend.features.team.service.TeamSettingService
import java.io.IOException
import java.net.HttpURLConnection
import java.net.SocketTimeoutException
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.time.Duration
import java.time.Instant
import java.time.OffsetDateTime
import java.util.concurrent.ExecutionException
import java.util.concurrent.TimeUnit
import java.util.concurrent.TimeoutException

private const val BOOTSTRAP_URL = "https://data.iana.org/rdap/dns.json"
private val timeout = Duration.ofSeconds(8)

/** Far more than any of them needs */
private const val MAX_RESPONSE_BYTES = 4L * 1024 * 1024
private val limitedBodyHandler =
    HttpResponse.BodyHandlers.limiting(HttpResponse.BodyHandlers.ofString(), MAX_RESPONSE_BYTES)

/**
 * Asks the registry of a domain when it expires, with RDAP, the successor of WHOIS.
 *
 * The date hardly ever changes and registries limit the number of requests, so answers are kept for some hours.
 */
class DomainExpiryMonitorChecker(
    private val teamSettingService: TeamSettingService,
    private val bootstrapUrl: String = BOOTSTRAP_URL,
    private val ticker: Ticker = Ticker.systemTicker(),
) : MonitorChecker(MonitorType.DOMAIN_EXPIRY) {
    private val httpClient = HttpClient
        .newBuilder()
        .connectTimeout(Duration.ofMillis(CHECK_TIMEOUT_MS.toLong()))
        .followRedirects(HttpClient.Redirect.NORMAL)
        .build()

    /** The RDAP servers of all top-level domains that have one */
    private val servers =
        Caffeine.newBuilder()
            .expireAfterWrite(Duration.ofDays(1))
            .build<String, Map<String, String>>()
    private val answers = cache<LookupResult>(Duration.ofHours(12))

    /** For when the registry can't be reached. The date only gets wrong in the good direction, by a renewal. */
    private val lastExpiries = cache<LookupResult.Expires>(Duration.ofDays(7))

    private sealed interface LookupResult {
        data class Expires(val at: Instant) : LookupResult

        data class Failed(val title: String, val message: String) : LookupResult
    }

    override fun execute(monitor: MonitorRecord, data: MonitorData): CheckResultDto {
        data as DomainExpiryMonitorDataRecord

        val result = MonitoringResultHandler()
        return result.explainFailures {
            when (val answer = lookUp(data.domain.lowercase())) {
                is LookupResult.Failed -> result.error(answer.title, answer.message)
                is LookupResult.Expires -> checkExpiry(monitor, data, answer.at, result)
            }
        }
    }

    private fun checkExpiry(
        monitor: MonitorRecord,
        data: DomainExpiryMonitorDataRecord,
        expiresAt: Instant,
        result: MonitoringResultHandler,
    ): CheckResultDto {
        val now = Instant.now()
        val daysLeft = Duration.between(now, expiresAt).toDays()
        val date = expiresAt
            .atZone(teamSettingService.getTimeZone(monitor.teamId))
            .format(DateTimeUtils.simpleDateTimeFormatter)

        return when {
            !now.isBefore(expiresAt) -> result.error("Domain expired", "${data.domain} expired on $date")

            daysLeft < (data.validDaysLeft ?: 0) -> result.error(
                "Domain expires soon",
                "${data.domain} expires in $daysLeft day(s) on $date",
            )

            else -> result.success("Domain registered", "${data.domain} expires in $daysLeft day(s) on $date")
        }
    }

    private fun lookUp(domain: String): LookupResult {
        answers.getIfPresent(domain)?.let { return it }

        return try {
            request(domain).also {
                answers.put(domain, it)
                // A date from before would hide that the domain is gone
                if (it is LookupResult.Expires) lastExpiries.put(domain, it) else lastExpiries.invalidate(domain)
            }
        } catch (e: IOException) {
            lastExpiries.getIfPresent(domain) ?: throw e
        }
    }

    private fun request(domain: String): LookupResult {
        val servers = servers.get("all") { fetchServers() }
        val server = generateSequence(domain.substringAfter('.', "")) { it.substringAfter('.', "") }
            .takeWhile { it.isNotEmpty() }
            .firstNotNullOfOrNull(servers::get)
            ?: return LookupResult.Failed(
                "Domain ending not supported",
                "The registry of .${domain.substringAfterLast('.')} doesn't publish when domains expire",
            )

        val response = get("${server.removeSuffix("/")}/domain/$domain")
        if (response.statusCode() == HttpURLConnection.HTTP_NOT_FOUND) {
            return LookupResult.Failed("Domain not found", "The registry doesn't know $domain")
        }
        response.requireOk()

        val expiresAt = puObjectMapper
            .readTree(response.body())
            .path("events")
            .values()
            .firstOrNull { it.path("eventAction").asString("") == "expiration" }
            ?.let { OffsetDateTime.parse(it.path("eventDate").asString("")).toInstant() }
            ?: return LookupResult.Failed("No expiry date", "The registry doesn't tell when $domain expires")
        return LookupResult.Expires(expiresAt)
    }

    /** `{"services": [[["com", "net"], ["https://rdap.example.com/"]]]}` */
    private fun fetchServers(): Map<String, String> = puObjectMapper
        .readTree(get(bootstrapUrl).requireOk().body())
        .path("services")
        .values()
        .flatMap { service ->
            val urls = service.path(1).values().map { it.asString("") }
            val url = urls.firstOrNull { it.startsWith("https://") } ?: urls.firstOrNull()
            service.path(0).values().mapNotNull { ending -> url?.let { ending.asString("").lowercase() to it } }
        }.toMap()

    private fun get(url: String): HttpResponse<String> {
        val response = httpClient.sendAsync(
            HttpRequest
                .newBuilder(URI(url))
                .header("Accept", "application/rdap+json, application/json")
                .build(),
            { response ->
                // Whatever is on such a page, the domain is gone
                if (response.statusCode() == HttpURLConnection.HTTP_NOT_FOUND) {
                    HttpResponse.BodySubscribers.replacing("")
                } else {
                    limitedBodyHandler.apply(response)
                }
            },
        )
        return try {
            // The timeout of a request ends with its headers, this one includes the body
            response.get(timeout.toMillis(), TimeUnit.MILLISECONDS)
        } catch (e: ExecutionException) {
            throw e.cause ?: e
        } catch (_: TimeoutException) {
            response.cancel(true)
            throw SocketTimeoutException("${URI(url).host} took too long to answer")
        }
    }

    private fun HttpResponse<String>.requireOk() = also {
        if (statusCode() != HttpURLConnection.HTTP_OK) {
            throw IOException("${uri().host} answered with status code ${statusCode()}")
        }
    }

    private fun <T : Any> cache(duration: Duration) =
        Caffeine.newBuilder().ticker(ticker).expireAfterWrite(duration).maximumSize(10_000).build<String, T>()
}
