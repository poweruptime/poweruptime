package org.poweruptime.backend.features.monitor.checkers.domain

import com.github.benmanes.caffeine.cache.Caffeine
import com.github.benmanes.caffeine.cache.Ticker
import org.apache.hc.client5.http.psl.DomainType
import org.apache.hc.client5.http.psl.PublicSuffixMatcherLoader
import org.poweruptime.backend.configuration.puObjectMapper
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.features.monitor.checkers.CHECK_TIMEOUT_MS
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import java.io.IOException
import java.net.HttpURLConnection
import java.net.IDN
import java.net.SocketTimeoutException
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.time.Duration
import java.time.Instant
import java.time.OffsetDateTime
import java.util.concurrent.CompletableFuture
import java.util.concurrent.CompletionException
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.ExecutionException
import java.util.concurrent.TimeUnit
import java.util.concurrent.TimeoutException

private const val BOOTSTRAP_URL = "https://data.iana.org/rdap/dns.json"
private val timeout = Duration.ofSeconds(8)

/** Far more than any of them needs */
private const val MAX_RESPONSE_BYTES = 4L * 1024 * 1024
private val limitedBodyHandler =
    HttpResponse.BodyHandlers.limiting(HttpResponse.BodyHandlers.ofString(), MAX_RESPONSE_BYTES)

private val registeredDomainRegex = Regex(Database.REGISTERED_DOMAIN_REGEX)

sealed interface DomainExpiry {
    data class Expires(val at: Instant) : DomainExpiry

    data class Unknown(val reason: Reason, val title: String, val message: String) : DomainExpiry

    enum class Reason { NOT_PUBLISHED, NOT_FOUND, UNREACHABLE }
}

@Configuration
class DomainExpiryConfiguration {
    @Bean
    fun domainExpiryLookup() = DomainExpiryLookup()
}

/**
 * The domain that somebody registered for [host], such as `example.co.uk` for `www.example.co.uk`. Null if there is
 * none, as for IP addresses and the names of containers.
 */
fun registeredDomainOf(host: String): String? {
    val name = try {
        IDN.toASCII(host.removeSuffix("."))
    } catch (_: IllegalArgumentException) {
        return null
    }
    // Only ICANN, because the domain of a page like example.github.io is the one of its provider
    return PublicSuffixMatcherLoader
        .getDefault()
        .getDomainRoot(name, DomainType.ICANN)
        ?.takeIf(registeredDomainRegex::matches)
}

/**
 * Asks the registry of a domain when it expires, with RDAP, the successor of WHOIS.
 *
 * The date hardly ever changes and registries limit the number of requests, so answers are kept for some hours.
 */
class DomainExpiryLookup(
    private val bootstrapUrl: String = BOOTSTRAP_URL,
    private val ticker: Ticker = Ticker.systemTicker(),
) {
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

    private val answers = cacheFor(Duration.ofHours(12)).build<String, DomainExpiry>()

    /** Monitors of the same domain wait for the same request */
    private val running = ConcurrentHashMap<String, CompletableFuture<DomainExpiry>>()

    /** For when the registry can't be reached. The date only gets wrong in the good direction, by a renewal. */
    private val lastExpiries = cacheFor(Duration.ofDays(7)).build<String, DomainExpiry.Expires>()

    /** What [lookUpOrUnknown] answered without the registry */
    private val substitutes = cacheFor(Duration.ofMinutes(15)).build<String, DomainExpiry>()

    /** @throws IOException if the registry can't be reached and the date isn't known from before */
    fun lookUp(domain: String): DomainExpiry {
        val name = domain.lowercase()
        return try {
            answers.getIfPresent(name) ?: requestOnce(name)
        } catch (e: IOException) {
            lastExpiries.getIfPresent(name) ?: throw e
        }
    }

    /**
     * For checks that are mainly about something else. They must neither fail nor wait each time because of a registry
     * that can't be reached, so it gets a break then.
     */
    fun lookUpOrUnknown(domain: String): DomainExpiry {
        val name = domain.lowercase()
        // Another monitor may have reached the registry in the meantime
        (answers.getIfPresent(name) ?: substitutes.getIfPresent(name))?.let { return it }

        return try {
            lookUp(name)
        } catch (e: Exception) {
            DomainExpiry.Unknown(
                DomainExpiry.Reason.UNREACHABLE,
                "Registry not reachable",
                "The registry of $name can't be reached: ${e.message}",
            )
        }.also {
            // Everything that came from the registry is in the other cache
            if (answers.getIfPresent(name) == null) substitutes.put(name, it)
        }
    }

    private fun requestOnce(domain: String): DomainExpiry {
        val request = CompletableFuture<DomainExpiry>()
        running.putIfAbsent(domain, request)?.let { other ->
            return try {
                other.join()
            } catch (e: CompletionException) {
                throw e.cause ?: e
            }
        }

        // Another request may have ended in the meantime
        val result = runCatching { answers.getIfPresent(domain) ?: request(domain) }
        running.remove(domain)
        result.fold(request::complete, request::completeExceptionally)
        return result.getOrThrow()
    }

    private fun request(domain: String): DomainExpiry = fetch(domain).also {
        answers.put(domain, it)
        // A date from before would hide that the domain is gone
        if (it is DomainExpiry.Expires) lastExpiries.put(domain, it) else lastExpiries.invalidate(domain)
    }

    private fun fetch(domain: String): DomainExpiry {
        val servers = servers.get("all") { fetchServers() }
        val server = generateSequence(domain.substringAfter('.', "")) { it.substringAfter('.', "") }
            .takeWhile { it.isNotEmpty() }
            .firstNotNullOfOrNull(servers::get)
            ?: return DomainExpiry.Unknown(
                DomainExpiry.Reason.NOT_PUBLISHED,
                "Domain ending not supported",
                "The registry of .${domain.substringAfterLast('.')} doesn't publish when domains expire",
            )

        val response = get("${server.removeSuffix("/")}/domain/$domain")
        if (response.statusCode() == HttpURLConnection.HTTP_NOT_FOUND) {
            return DomainExpiry.Unknown(
                DomainExpiry.Reason.NOT_FOUND,
                "Domain not found",
                "The registry doesn't know $domain",
            )
        }
        response.requireOk()

        val expiresAt = puObjectMapper
            .readTree(response.body())
            .path("events")
            .values()
            .firstOrNull { it.path("eventAction").asString("") == "expiration" }
            ?.let { OffsetDateTime.parse(it.path("eventDate").asString("")).toInstant() }
            ?: return DomainExpiry.Unknown(
                DomainExpiry.Reason.NOT_PUBLISHED,
                "No expiry date",
                "The registry doesn't tell when $domain expires",
            )
        return DomainExpiry.Expires(expiresAt)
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

    private fun cacheFor(duration: Duration) =
        Caffeine.newBuilder().ticker(ticker).expireAfterWrite(duration).maximumSize(10_000)
}
