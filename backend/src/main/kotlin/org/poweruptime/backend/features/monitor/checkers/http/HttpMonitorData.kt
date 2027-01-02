package org.poweruptime.backend.features.monitor.checkers.http

import com.fasterxml.jackson.annotation.JsonIgnore
import jakarta.validation.Constraint
import jakarta.validation.ConstraintValidator
import jakarta.validation.ConstraintValidatorContext
import jakarta.validation.Payload
import jakarta.validation.Valid
import jakarta.validation.constraints.AssertTrue
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import kotlinx.serialization.json.Json
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.update
import org.jetbrains.exposed.v1.json.jsonb
import org.poweruptime.backend.core.ListItemRegex
import org.poweruptime.backend.core.models.enumerationByCode
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.core.MonitorDataTable
import org.poweruptime.backend.features.monitor.model.MonitorType
import kotlin.reflect.KClass

object HttpMonitorData : MonitorDataTable(MonitorType.HTTP) {
    val url = varchar("http_url", Database.MAX_URL_LENGTH)
    val method = enumerationByCode<HttpMonitorDataMethod>("http_method")
    val contentType = enumerationByCode<HttpMonitorDataContentType>("http_content_type")

    val allowedStatusCodeRanges = array<String>("http_allowed_status_code_ranges")

    val maxRedirects = long("http_max_redirects").nullable()
    val ignoreTLS = bool("http_ignore_tls").clientDefault { false }
    val certificateExpiry = bool("http_certificate_expiry").clientDefault { false }
    val certificateValidDaysLeft = long("http_certificate_valid_days_left").nullable()
    val domainExpiry = bool("http_domain_expiry").clientDefault { false }
    val domainValidDaysLeft = long("http_domain_valid_days_left").nullable()

    val body = text("http_body").nullable()
    val searchTerm = text("http_search_term").nullable()
    val searchTermInverted = bool("http_search_term_inverted").clientDefault { false }
    val headers = jsonb<List<HttpHeader>>("http_headers", Json.Default)
    val jsonAssertions = jsonb<List<HttpJsonAssertion>>("http_json_assertions", Json.Default)
    val maxResponseTimeMs = long("http_max_response_time_ms").nullable()
    val authType = enumerationByCode<HttpMonitorDataAuthType>("http_auth_type").nullable()

    val basicAuthDataUsername = varchar("http_basic_auth_username", Database.MAX_BASIC_AUTH_LENGTH).nullable()
    val basicAuthDataPassword = varchar("http_basic_auth_password", Database.MAX_BASIC_AUTH_LENGTH).nullable()
    val bearerToken = varchar("http_bearer_token", Database.MAX_BEARER_TOKEN_LENGTH).nullable()

    override fun rowToRecord(row: ResultRow): HttpMonitorDataRecord = HttpMonitorDataRecord(
        url = row[url],
        method = row[method],
        contentType = row[contentType],
        allowedStatusCodeRanges = row[allowedStatusCodeRanges],
        maxRedirects = row[maxRedirects],
        ignoreTLS = row[ignoreTLS],
        certificateExpiry = row[certificateExpiry],
        certificateValidDaysLeft = row[certificateValidDaysLeft],
        domainExpiry = row[domainExpiry],
        domainValidDaysLeft = row[domainValidDaysLeft],
        body = row[body],
        searchTerm = row[searchTerm],
        searchTermInverted = row[searchTermInverted],
        headers = row[headers],
        jsonAssertions = row[jsonAssertions],
        maxResponseTimeMs = row[maxResponseTimeMs],
        authType = row[authType],
        basicAuthDataUsername = row[basicAuthDataUsername],
        basicAuthDataPassword = row[basicAuthDataPassword],
        bearerToken = row[bearerToken],
    )

    override fun insert(monitorId: ULong, data: MonitorData) {
        data as HttpMonitorDataRecord

        insert {
            it[id] = monitorId
            it[url] = data.url
            it[method] = data.method
            it[contentType] = data.contentType
            it[allowedStatusCodeRanges] = data.allowedStatusCodeRanges
            it[maxRedirects] = data.maxRedirects
            it[ignoreTLS] = data.ignoreTLS
            it[certificateExpiry] = data.certificateExpiry
            it[certificateValidDaysLeft] = data.certificateValidDaysLeft
            it[domainExpiry] = data.domainExpiry
            it[domainValidDaysLeft] = data.domainValidDaysLeft
            it[body] = data.body
            it[searchTerm] = data.searchTerm
            it[searchTermInverted] = data.searchTermInverted
            it[headers] = data.headers
            it[jsonAssertions] = data.jsonAssertions
            it[maxResponseTimeMs] = data.maxResponseTimeMs
            it[authType] = data.authType
            it[basicAuthDataUsername] = data.basicAuthDataUsername
            it[basicAuthDataPassword] = data.basicAuthDataPassword
            it[bearerToken] = data.bearerToken
        }
    }

    override fun update(monitorId: ULong, data: MonitorData) {
        data as HttpMonitorDataRecord

        update({ id eq monitorId }) {
            it[url] = data.url
            it[method] = data.method
            it[contentType] = data.contentType
            it[allowedStatusCodeRanges] = data.allowedStatusCodeRanges
            it[maxRedirects] = data.maxRedirects
            it[ignoreTLS] = data.ignoreTLS
            it[certificateExpiry] = data.certificateExpiry
            it[certificateValidDaysLeft] = data.certificateValidDaysLeft
            it[domainExpiry] = data.domainExpiry
            it[domainValidDaysLeft] = data.domainValidDaysLeft
            it[body] = data.body
            it[searchTerm] = data.searchTerm
            it[searchTermInverted] = data.searchTermInverted
            it[headers] = data.headers
            it[jsonAssertions] = data.jsonAssertions
            it[maxResponseTimeMs] = data.maxResponseTimeMs
            it[authType] = data.authType
            it[basicAuthDataUsername] = data.basicAuthDataUsername
            it[basicAuthDataPassword] = data.basicAuthDataPassword
            it[bearerToken] = data.bearerToken
        }
    }

    init {
        registerTable(this)
    }
}

data class HttpMonitorDataRecord(
    @get:NotBlank
    @get:Size(min = Database.MIN_URL_LENGTH, max = Database.MAX_URL_LENGTH)
    @get:Pattern(regexp = Database.LENIENT_URL_REGEX)
    val url: String,
    @get:NotNull
    val method: HttpMonitorDataMethod,
    @get:NotNull
    val contentType: HttpMonitorDataContentType,
    @get:NotNull
    @get:Size(min = Database.MIN_STATUS_CODES)
    @get:ListItemRegex(
        pattern = Database.STATUS_CODE_REGEX,
        message = "Each StatusCode range must be in the form “XXX - YYY”",
    )
    @get:StatusCodeRangeOrder
    val allowedStatusCodeRanges: List<String>,
    @get:Min(Database.MIN_REDIRECTS)
    @get:Max(Database.MAX_REDIRECTS)
    val maxRedirects: Long? = null,
    @get:NotNull
    val ignoreTLS: Boolean = false,
    @get:NotNull
    val certificateExpiry: Boolean = false,
    @get:Min(Database.MIN_VALID_DAYS_LEFT)
    @get:Max(Database.MAX_VALID_DAYS_LEFT)
    val certificateValidDaysLeft: Long? = null,
    /** Also checks when the registered domain of [url] expires */
    @get:NotNull
    val domainExpiry: Boolean = false,
    @get:Min(Database.MIN_VALID_DAYS_LEFT)
    @get:Max(Database.MAX_VALID_DAYS_LEFT)
    val domainValidDaysLeft: Long? = null,
    val body: String? = null,
    val searchTerm: String? = null,
    /** The answer must not contain [searchTerm] */
    @get:NotNull
    val searchTermInverted: Boolean = false,
    @get:Valid
    @get:Size(max = Database.MAX_HTTP_HEADERS)
    val headers: List<HttpHeader> = emptyList(),
    @get:Valid
    @get:Size(max = Database.MAX_JSON_ASSERTIONS)
    val jsonAssertions: List<HttpJsonAssertion> = emptyList(),
    @get:Min(Database.MIN_RESPONSE_TIME_MS)
    @get:Max(Database.MAX_RESPONSE_TIME_MS)
    val maxResponseTimeMs: Long? = null,
    val authType: HttpMonitorDataAuthType? = null,
    @get:Size(max = Database.MAX_BASIC_AUTH_LENGTH)
    val basicAuthDataUsername: String? = null,
    @get:Size(max = Database.MAX_BASIC_AUTH_LENGTH)
    val basicAuthDataPassword: String? = null,
    @get:Size(max = Database.MAX_BEARER_TOKEN_LENGTH)
    val bearerToken: String? = null,
) : MonitorData(MonitorType.HTTP) {
    /** The server can't sign in with a part of them only */
    @get:JsonIgnore
    @get:AssertTrue(message = "The credentials of the chosen authentication are missing")
    val isAuthComplete: Boolean get() = when (authType) {
        HttpMonitorDataAuthType.BASIC -> !basicAuthDataUsername.isNullOrBlank() &&
            !basicAuthDataPassword.isNullOrBlank()

        HttpMonitorDataAuthType.BEARER -> !bearerToken.isNullOrBlank()

        null -> true
    }

    @JsonIgnore
    fun getAllowedStatusCodesRanges(): List<IntRange> = allowedStatusCodeRanges.map { statusCodeRange ->
        val parts = statusCodeRange.split("-").map(String::trim)
        require(parts.size == 2)

        parts[0].toInt()..parts[1].toInt()
    }
}

@Target(
    AnnotationTarget.FIELD,
    AnnotationTarget.PROPERTY_GETTER,
    AnnotationTarget.VALUE_PARAMETER,
)
@Retention(AnnotationRetention.RUNTIME)
@Constraint(validatedBy = [StatusCodeRangeOrderValidator::class])
@MustBeDocumented
annotation class StatusCodeRangeOrder(
    val message: String = "Each status‐code range must have start =< end",
    val groups: Array<KClass<*>> = [],
    val payload: Array<KClass<out Payload>> = [],
)

class StatusCodeRangeOrderValidator : ConstraintValidator<StatusCodeRangeOrder, List<String>> {
    override fun isValid(value: List<String>?, context: ConstraintValidatorContext): Boolean {
        // null==valid here; @NotNull handles null if you've added it
        if (value == null) return true

        return value.all { rangeStr ->
            val parts = rangeStr.split("-").map(String::trim)
            if (parts.size != 2) return@all false

            val start = parts[0].toIntOrNull() ?: return@all false
            val end = parts[1].toIntOrNull() ?: return@all false

            start <= end
        }
    }
}
