package org.poweruptime.backend.features.monitor.checkers.http

import com.jayway.jsonpath.JsonPath
import io.github.oshai.kotlinlogging.KotlinLogging
import org.apache.hc.client5.http.config.ConnectionConfig
import org.apache.hc.client5.http.config.RequestConfig
import org.apache.hc.client5.http.impl.classic.HttpClientBuilder
import org.apache.hc.client5.http.impl.io.PoolingHttpClientConnectionManagerBuilder
import org.apache.hc.client5.http.ssl.DefaultClientTlsStrategy
import org.apache.hc.client5.http.ssl.NoopHostnameVerifier
import org.apache.hc.core5.ssl.SSLContexts
import org.apache.hc.core5.util.Timeout
import org.poweruptime.backend.configuration.puObjectMapper
import org.poweruptime.backend.core.utils.addBasicAuthString
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorChecker
import org.poweruptime.backend.features.monitor.checkers.MonitoringResultHandler
import org.poweruptime.backend.features.monitor.checkers.ssl.SSLCertificateMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.ssl.SSLCertificateMonitorDataRecord
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import org.poweruptime.backend.features.team.service.TeamSettingService
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpMethod
import org.springframework.http.HttpStatus
import org.springframework.http.HttpStatusCode
import org.springframework.http.client.HttpComponentsClientHttpRequestFactory
import org.springframework.web.client.RestClient
import org.springframework.web.client.RestClientResponseException
import org.springframework.web.client.toEntity
import tools.jackson.core.JacksonException

class HttpMonitorChecker(private val teamSettingService: TeamSettingService) : MonitorChecker(MonitorType.HTTP) {
    private val logger = KotlinLogging.logger {}

    override fun execute(monitor: MonitorRecord, data: MonitorData): CheckResultDto {
        data as HttpMonitorDataRecord

        if (data.certificateExpiry) {
            val certificateExpiryResult = SSLCertificateMonitorChecker(
                teamSettingService,
            ).execute(
                monitor,
                data = SSLCertificateMonitorDataRecord(
                    url = data.url,
                    validDaysLeft = data.certificateValidDaysLeft,
                ),
            )
            if (!certificateExpiryResult.isUp) {
                return certificateExpiryResult
            }
        }

        logger.debug {
            "Sending http request for monitor '${monitor.name}' with id " +
                "'${monitor.id}', url: '${data.url}'"
        }

        val result = MonitoringResultHandler()

        return try {
            val httpResponse = makeHttpRequest(data)

            if (!data
                    .getAllowedStatusCodesRanges()
                    .isStatusCodeAllowed(httpResponse.statusCode)
            ) {
                return result.error(
                    httpResponse.title,
                    httpResponse.message,
                )
            }

            // Before the answer is searched, which is not the time of the server
            val answer = result.success(httpResponse.title, httpResponse.message)

            if (data.maxResponseTimeMs != null && answer.pingMs > data.maxResponseTimeMs) {
                return result.error(
                    "Response took too long",
                    "${answer.pingMs} ms instead of at most ${data.maxResponseTimeMs} ms",
                    answer.pingMs,
                )
            }

            checkSearchTerm(data, httpResponse, result)
                ?: checkJson(data, httpResponse, result)
                ?: answer
        } catch (ex: RestClientResponseException) {
            result.error(
                "${ex.statusCode.value()} - ${ex.statusText}",
                ex.responseBodyAsString,
            )
        } catch (ex: Exception) {
            result.error("Connection error", ex.message)
        }
    }

    /** Returns null if everything is as expected */
    private fun checkSearchTerm(
        data: HttpMonitorDataRecord,
        response: HttpResponse,
        result: MonitoringResultHandler,
    ): CheckResultDto? {
        if (data.searchTerm.isNullOrEmpty()) return null

        if (data.searchTermInverted) {
            val isFound = response.responseBody?.contains(data.searchTerm) == true
            return if (isFound) result.error("Search term found in body", response.responseBody) else null
        }

        return when {
            response.responseBody == null -> result.error("HTTP Body not found")

            !response.responseBody.contains(data.searchTerm) -> result.error(
                "Search term not found in body",
                response.responseBody,
            )

            else -> null
        }
    }

    /** Returns null if everything is as expected */
    private fun checkJson(
        data: HttpMonitorDataRecord,
        response: HttpResponse,
        result: MonitoringResultHandler,
    ): CheckResultDto? {
        if (data.jsonAssertions.isEmpty()) return null

        val json = try {
            val body = response.responseBody ?: return result.error("HTTP Body not found")
            // The parser of JsonPath also accepts texts that are no JSON
            JsonPath.parse(puObjectMapper.readValue(body, Any::class.java))
        } catch (_: JacksonException) {
            return result.error("Response is not valid JSON", response.responseBody)
        }
        val problems = data.jsonAssertions.mapNotNull { it.findProblem(json) }
        if (problems.isEmpty()) return null
        return result.error("JSON not as expected", problems.joinToString("\n"))
    }

    data class HttpResponse(
        val statusCode: HttpStatusCode,
        val title: String,
        val message: String? = null,
        val responseBody: String? = null,
    )

    private fun makeHttpRequest(httpMonitorCheckerData: HttpMonitorDataRecord): HttpResponse {
        val requestFactory = buildHttpClientRequestFactory(
            httpMonitorCheckerData,
        )

        val customRestClient = RestClient
            .builder()
            .requestFactory(requestFactory)
            .build()

        return try {
            val entity = customRestClient
                .method(httpMonitorCheckerData.method.toHttpMethod())
                .uri(httpMonitorCheckerData.url)
                .headers { it.applyHeaders(httpMonitorCheckerData) }
                .body(httpMonitorCheckerData.body.orEmpty())
                .retrieve()
                .toEntity<String>()

            val httpStatus = try {
                HttpStatus.valueOf(entity.statusCode.value())
            } catch (_: IllegalArgumentException) {
                HttpStatus.valueOf(200)
            }

            HttpResponse(
                httpStatus,
                httpStatus.let { "${it.value()} - ${it.reasonPhrase}" },
                responseBody = entity.body,
            )
        } catch (ex: RestClientResponseException) {
            HttpResponse(
                HttpStatusCode.valueOf(ex.statusCode.value()),
                "${ex.statusCode.value()} - ${ex.statusText}",
                responseBody = ex.responseBodyAsString,
            )
        }
    }

    private fun buildHttpClientRequestFactory(
        httpMonitorCheckerData: HttpMonitorDataRecord,
    ): HttpComponentsClientHttpRequestFactory {
        val connectionConfig = ConnectionConfig
            .custom()
            .setConnectTimeout(Timeout.ofMilliseconds(4000))
            .setSocketTimeout(Timeout.ofMilliseconds(4000))
            .build()

        val connectionManager = PoolingHttpClientConnectionManagerBuilder
            .create()
            .setDefaultConnectionConfig(connectionConfig)

        val requestConfig = RequestConfig
            .custom()
            .apply {
                if (httpMonitorCheckerData.maxRedirects == null) {
                    setRedirectsEnabled(false)
                } else {
                    setRedirectsEnabled(true)
                    setMaxRedirects(
                        httpMonitorCheckerData.maxRedirects.toInt(),
                    )
                }

                setConnectionRequestTimeout(Timeout.ofMilliseconds(4000))
                setResponseTimeout(Timeout.ofMilliseconds(4000))
            }.build()

        if (httpMonitorCheckerData.ignoreTLS) {
            connectionManager.setTlsSocketStrategy(
                DefaultClientTlsStrategy(
                    SSLContexts
                        .custom()
                        .loadTrustMaterial(null) { _, _ -> true }
                        .build(),
                    NoopHostnameVerifier.INSTANCE,
                ),
            )
        }

        val httpClient = HttpClientBuilder
            .create()
            .setDefaultRequestConfig(requestConfig)
            .setConnectionManager(connectionManager.build())
            .addResponseInterceptorFirst { response, _, _ ->
                response.removeHeaders("Content-Encoding")
            }.build()

        return HttpComponentsClientHttpRequestFactory(httpClient)
    }

    private fun HttpHeaders.applyHeaders(httpMonitorCheckerData: HttpMonitorDataRecord) {
        add("Accept", "*/*")
        add(
            "Content-Type",
            when (httpMonitorCheckerData.contentType) {
                HttpMonitorDataContentType.HTML -> "text/html"

                HttpMonitorDataContentType.JSON ->
                    "application/json"

                HttpMonitorDataContentType.XML -> "application/xml"
            },
        )

        httpMonitorCheckerData.authType?.let {
            when (it) {
                HttpMonitorDataAuthType.BASIC -> addBasicAuthString(
                    httpMonitorCheckerData.basicAuthDataUsername!!,
                    httpMonitorCheckerData.basicAuthDataPassword!!,
                )

                HttpMonitorDataAuthType.BEARER -> setBearerAuth(httpMonitorCheckerData.bearerToken!!)
            }
        }

        // Last, so that they can replace the ones above
        httpMonitorCheckerData.headers
            .groupBy({ it.name.lowercase() }, { it })
            .values
            .forEach { headers -> put(headers.first().name, headers.map { it.value }) }
    }

    private fun HttpMonitorDataMethod.toHttpMethod() = when (this) {
        HttpMonitorDataMethod.GET -> HttpMethod.GET
        HttpMonitorDataMethod.POST -> HttpMethod.POST
        HttpMonitorDataMethod.PUT -> HttpMethod.PUT
        HttpMonitorDataMethod.PATCH -> HttpMethod.PATCH
        HttpMonitorDataMethod.DELETE -> HttpMethod.DELETE
        HttpMonitorDataMethod.HEAD -> HttpMethod.HEAD
        HttpMonitorDataMethod.OPTIONS -> HttpMethod.OPTIONS
    }

    private fun List<IntRange>.isStatusCodeAllowed(statusCode: HttpStatusCode): Boolean {
        val code = statusCode.value()
        return any { code in it }
    }
}
