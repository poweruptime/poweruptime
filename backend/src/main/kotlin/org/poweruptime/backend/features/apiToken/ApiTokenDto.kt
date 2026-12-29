package org.poweruptime.backend.features.apiToken

import jakarta.validation.constraints.Future
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotEmpty
import jakarta.validation.constraints.Size
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.features.team.dto.TeamMinResponse
import org.poweruptime.backend.features.user.UserMinResponse
import java.time.Instant

data class CreateApiTokenDto(
    @get:NotBlank val teamId: String,
    @get:NotBlank @get:Size(min = Database.MIN_NAME_LENGTH, max = Database.MAX_NAME_LENGTH) val name: String,
    @get:NotEmpty val scopes: Set<ApiTokenScope>,
    // The token never expires if this is missing
    @get:Future val expiresAt: Instant?,
)

data class UpdateApiTokenDto(
    @get:NotBlank val id: String,
    @get:NotBlank @get:Size(min = Database.MIN_NAME_LENGTH, max = Database.MAX_NAME_LENGTH) val name: String,
)

data class ApiTokenResponse(
    val id: String,
    val name: String,
    val user: UserMinResponse,
    val team: TeamMinResponse,
    val scopes: List<ApiTokenScope>,
    val createdAt: Instant,
    val expiresAt: Instant?,
    val lastUsedAt: Instant?,
) {
    constructor(it: ApiTokenJoinUserAndTeamRecord) : this(
        id = it.apiToken.publicId,
        name = it.apiToken.name,
        user = UserMinResponse(it.user),
        team = TeamMinResponse(it.team),
        scopes = it.apiToken.scopes.sorted(),
        createdAt = it.apiToken.createdAt,
        expiresAt = it.apiToken.expiresAt,
        lastUsedAt = it.apiToken.lastUsedAt,
    )
}

/** The only response that contains the token itself */
data class CreatedApiTokenResponse(val token: String, val apiToken: ApiTokenResponse)
