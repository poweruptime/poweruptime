package org.poweruptime.backend.features.apiToken

import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.poweruptime.backend.configuration.BEARER_AUTH
import org.poweruptime.backend.core.dto.Pageable
import org.poweruptime.backend.core.dto.PaginatedResponse
import org.poweruptime.backend.core.dto.toDto
import org.poweruptime.backend.core.exceptions.ForbiddenException
import org.poweruptime.backend.core.exceptions.NotFoundException
import org.poweruptime.backend.core.resource.CustomHttpHeader
import org.poweruptime.backend.features.authentication.permission.Permission
import org.poweruptime.backend.features.authentication.permission.PermissionsService
import org.poweruptime.backend.features.authentication.permission.throwIfNotPartOf
import org.poweruptime.backend.features.authentication.service.MFAService
import org.poweruptime.backend.features.authentication.service.isAdmin
import org.poweruptime.backend.features.authentication.service.publicUserId
import org.poweruptime.backend.features.authentication.service.user
import org.poweruptime.backend.features.authentication.service.userId
import org.poweruptime.backend.features.info.instanceSetting.InstanceSettingService
import org.poweruptime.backend.features.team.service.TeamService
import org.springdoc.core.annotations.ParameterObject
import org.springframework.http.HttpStatus
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestHeader
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/v1/api-token")
@Tag(name = "API Token API")
class ApiTokenController(
    private val apiTokenService: ApiTokenService,
    private val mfaService: MFAService,
    private val permissionsService: PermissionsService,
    private val teamService: TeamService,
    private val instanceSettingService: InstanceSettingService,
) {
    @Operation(
        summary = "Get API tokens",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "Returns your own tokens, or all tokens of a team if you are an admin of it.",
    )
    @GetMapping
    @ResponseStatus(HttpStatus.OK)
    fun getAll(
        auth: Authentication,
        @ParameterObject pageable: Pageable,
        @RequestParam("teamId") publicTeamId: String?,
    ): PaginatedResponse<ApiTokenResponse> {
        publicTeamId?.let {
            auth.throwIfNotPartOf { publicUserId -> permissionsService.isAdminOf(publicUserId, it, Permission.Team) }
        }

        return apiTokenService
            .getAllPaginated(
                pageable = pageable,
                userId = if (publicTeamId == null) auth.userId() else null,
                teamId = publicTeamId?.let { teamService.getIdByPublicId(it) },
            ).toDto { ApiTokenResponse(it) }
    }

    @Operation(
        summary = "Create API token",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "You have to be an admin member of the team. The token is only returned here. " +
            "An instance setting controls whether users that are not system admins can create tokens.",
    )
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun create(
        auth: Authentication,
        @RequestHeader(CustomHttpHeader.MFA_CODE) mfaCode: String?,
        @RequestBody @Valid dto: CreateApiTokenDto,
    ): CreatedApiTokenResponse {
        if (!auth.isAdmin() && !instanceSettingService.getUserAllowedToCreateApiTokens()) {
            throw ForbiddenException("Users are not allowed to create API tokens", "API_TOKEN_CREATION_DISABLED")
        }

        // Also for system admins, because their tokens would not work without the membership
        if (!permissionsService.isAdminOf(auth.publicUserId(), dto.teamId, Permission.Team)) {
            throw ForbiddenException("Only admins of the team can create API tokens")
        }

        mfaService.validate(auth.user(), mfaCode)

        val (token, apiToken) = apiTokenService.create(
            user = auth.user(),
            teamId = teamService.getIdByPublicId(dto.teamId),
            dto = dto,
        )
        return CreatedApiTokenResponse(token = token, apiToken = ApiTokenResponse(apiToken))
    }

    @Operation(summary = "Rename own API token", security = [SecurityRequirement(name = BEARER_AUTH)])
    @PutMapping
    @ResponseStatus(HttpStatus.OK)
    fun rename(auth: Authentication, @RequestBody @Valid dto: UpdateApiTokenDto): ApiTokenResponse {
        if (apiTokenService.getByPublicId(dto.id).apiToken.userId != auth.userId()) {
            throw NotFoundException()
        }

        return ApiTokenResponse(apiTokenService.rename(dto.id, dto.name))
    }

    @Operation(
        summary = "Revoke API token",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "Possible for the owner and for admins of the team.",
    )
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    fun revoke(auth: Authentication, @PathVariable("id") publicId: String) {
        val (apiToken, _, team) = apiTokenService.getByPublicId(publicId)

        val isAllowed = apiToken.userId == auth.userId() ||
            auth.isAdmin() ||
            permissionsService.isAdminOf(auth.publicUserId(), team.publicId, Permission.Team)
        if (!isAllowed) {
            throw NotFoundException()
        }

        apiTokenService.revoke(apiToken.id)
    }

    @Operation(
        summary = "Revoke all API tokens",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "Revokes your own tokens, or all tokens of a team if you are an admin of it.",
    )
    @DeleteMapping
    @ResponseStatus(HttpStatus.OK)
    fun revokeAll(auth: Authentication, @RequestParam("teamId") publicTeamId: String?) {
        if (publicTeamId == null) {
            apiTokenService.revokeAllOfUser(auth.userId())
            return
        }

        auth.throwIfNotPartOf { permissionsService.isAdminOf(it, publicTeamId, Permission.Team) }
        apiTokenService.revokeAllOfTeam(teamService.getIdByPublicId(publicTeamId))
    }
}
