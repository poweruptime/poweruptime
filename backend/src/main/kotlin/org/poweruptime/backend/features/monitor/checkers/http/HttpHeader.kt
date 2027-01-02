package org.poweruptime.backend.features.monitor.checkers.http

import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import kotlinx.serialization.Serializable
import org.poweruptime.backend.core.utils.Database

@Serializable
data class HttpHeader(
    @get:NotNull
    @get:Size(min = 1, max = Database.MAX_HTTP_HEADER_NAME_LENGTH)
    @get:Pattern(regexp = Database.HTTP_HEADER_NAME_REGEX)
    val name: String,
    @get:NotNull
    @get:Size(max = Database.MAX_HTTP_HEADER_VALUE_LENGTH)
    @get:Pattern(regexp = Database.HTTP_HEADER_VALUE_REGEX)
    val value: String,
)
