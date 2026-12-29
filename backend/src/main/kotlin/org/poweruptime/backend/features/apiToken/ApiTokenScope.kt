package org.poweruptime.backend.features.apiToken

import com.fasterxml.jackson.annotation.JsonCreator
import com.fasterxml.jackson.annotation.JsonValue

enum class ApiTokenScope(val value: String, private val includes: ApiTokenScope? = null) {
    MONITOR_READ("monitor:read"),
    MONITOR_WRITE("monitor:write", includes = MONITOR_READ),
    MAINTENANCE_READ("maintenance:read"),
    MAINTENANCE_WRITE("maintenance:write", includes = MAINTENANCE_READ),
    STATUS_PAGE_READ("status-page:read"),
    STATUS_PAGE_WRITE("status-page:write", includes = STATUS_PAGE_READ),
    CHECK_RESULT_READ("check-result:read"),
    TAG_READ("tag:read"),
    ;

    fun grants(required: ApiTokenScope): Boolean = this == required || includes == required

    @JsonValue
    fun toValue(): String = value

    companion object {
        @JvmStatic
        @JsonCreator
        fun fromValue(value: String): ApiTokenScope = entries.firstOrNull { it.value == value }
            ?: throw IllegalArgumentException("Unknown API token scope: $value")
    }
}

/**
 * Opens an endpoint for API tokens that hold [value].
 * Endpoints without this annotation reject every API token.
 */
@Target(AnnotationTarget.FUNCTION)
@Retention(AnnotationRetention.RUNTIME)
annotation class RequiresApiTokenScope(val value: ApiTokenScope)
