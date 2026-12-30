package org.poweruptime.backend.features.maintenance.resource

import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.Parameter
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.poweruptime.backend.configuration.BEARER_AUTH
import org.poweruptime.backend.core.REQUIRED_AUTH
import org.poweruptime.backend.core.SYSTEM_ROLE_ADMIN
import org.poweruptime.backend.core.dto.Pageable
import org.poweruptime.backend.core.dto.PaginatedResponse
import org.poweruptime.backend.core.dto.toDto
import org.poweruptime.backend.features.apiToken.ApiTokenScope
import org.poweruptime.backend.features.apiToken.RequiresApiTokenScope
import org.poweruptime.backend.features.apiToken.TEAM_ID_DESCRIPTION
import org.poweruptime.backend.features.apiToken.teamIdOrOfApiToken
import org.poweruptime.backend.features.authentication.permission.MAINTENANCE_ADMIN
import org.poweruptime.backend.features.authentication.permission.MAINTENANCE_MEMBER
import org.poweruptime.backend.features.authentication.permission.Permission
import org.poweruptime.backend.features.authentication.permission.PermissionsService
import org.poweruptime.backend.features.authentication.permission.TEAM_ADMIN
import org.poweruptime.backend.features.authentication.permission.TEAM_MEMBER
import org.poweruptime.backend.features.authentication.permission.throwIfNotPartOf
import org.poweruptime.backend.features.maintenance.dto.CreateMaintenanceDto
import org.poweruptime.backend.features.maintenance.dto.EditActiveMaintenanceDto
import org.poweruptime.backend.features.maintenance.dto.MaintenanceResponse
import org.poweruptime.backend.features.maintenance.dto.PublishMaintenanceUpdateDto
import org.poweruptime.backend.features.maintenance.dto.UpdateMaintenanceDto
import org.poweruptime.backend.features.maintenance.model.MaintenanceState
import org.poweruptime.backend.features.maintenance.service.MaintenanceService
import org.poweruptime.backend.features.team.service.TeamService
import org.springdoc.core.annotations.ParameterObject
import org.springframework.http.HttpStatus
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/v1/maintenance")
@Tag(name = "Maintenance API")
class MaintenanceController(
    private val maintenanceService: MaintenanceService,
    private val teamService: TeamService,
    private val permissionsService: PermissionsService,
) {
    @Operation(
        summary = "Get all maintenances of team",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $TEAM_MEMBER",
    )
    @RequiresApiTokenScope(ApiTokenScope.MAINTENANCE_READ)
    @GetMapping
    @ResponseStatus(HttpStatus.OK)
    fun getAll(
        auth: Authentication,
        @ParameterObject pageable: Pageable,
        @Parameter(description = TEAM_ID_DESCRIPTION)
        @RequestParam("teamId") requestedTeamId: String?,
        @Parameter(description = "All states if it is empty")
        @RequestParam("states") states: List<MaintenanceState>?,
        @Parameter(description = "Part of the title or of the name of an affected monitor")
        @RequestParam("search") search: String?,
    ): PaginatedResponse<MaintenanceResponse> {
        val publicTeamId = auth.teamIdOrOfApiToken(requestedTeamId)
        auth.throwIfNotPartOf { permissionsService.isPartOf(it, publicTeamId, Permission.Team) }

        val teamId = teamService.getIdByPublicId(publicTeamId)
        return maintenanceService.getAllPaginated(pageable, teamId, states, search).toDto {
            MaintenanceResponse(it, maintenanceService.getMonitors(it.id))
        }
    }

    @Operation(
        summary = "Get maintenance",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $TEAM_MEMBER",
    )
    @PreAuthorize("hasPermission(#publicId, '$MAINTENANCE_MEMBER')")
    @RequiresApiTokenScope(ApiTokenScope.MAINTENANCE_READ)
    @GetMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    fun get(@PathVariable("id") publicId: String): MaintenanceResponse =
        maintenanceService.getByPublicId(publicId).let {
            MaintenanceResponse(it, maintenanceService.getMonitors(it.id))
        }

    @Operation(
        summary = "Create maintenance",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $TEAM_ADMIN",
    )
    @PreAuthorize("hasPermission(#dto.teamId, '$TEAM_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MAINTENANCE_WRITE)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun create(@RequestBody @Valid dto: CreateMaintenanceDto): MaintenanceResponse =
        maintenanceService.create(dto).let {
            MaintenanceResponse(it, maintenanceService.getMonitors(it.id))
        }

    @Operation(
        summary = "Update maintenance",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $MAINTENANCE_ADMIN",
    )
    @PreAuthorize("hasPermission(#dto.id, '$MAINTENANCE_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MAINTENANCE_WRITE)
    @PutMapping
    @ResponseStatus(HttpStatus.OK)
    fun update(@RequestBody @Valid dto: UpdateMaintenanceDto): MaintenanceResponse =
        maintenanceService.update(dto).let {
            MaintenanceResponse(it, maintenanceService.getMonitors(it.id))
        }

    @Operation(
        summary = "Delete maintenance",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $MAINTENANCE_ADMIN",
    )
    @PreAuthorize("hasPermission(#publicId, '$MAINTENANCE_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MAINTENANCE_WRITE)
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    fun delete(@PathVariable("id") publicId: String) {
        maintenanceService.delete(publicId)
    }

    @Operation(summary = "Edit active maintenance", security = [SecurityRequirement(name = BEARER_AUTH)])
    @PreAuthorize("hasPermission(#publicId, '$MAINTENANCE_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MAINTENANCE_WRITE)
    @PutMapping("/{id}/active")
    fun editActive(
        @PathVariable("id") publicId: String,
        @RequestBody @Valid dto: EditActiveMaintenanceDto,
    ): MaintenanceResponse {
        maintenanceService.editActive(publicId, dto)
        return get(publicId)
    }

    @Operation(summary = "End maintenance now", security = [SecurityRequirement(name = BEARER_AUTH)])
    @PreAuthorize("hasPermission(#publicId, '$MAINTENANCE_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MAINTENANCE_WRITE)
    @PostMapping("/{id}/finish")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun finish(@PathVariable("id") publicId: String) = maintenanceService.finish(publicId)

    @Operation(summary = "Publish a maintenance update", security = [SecurityRequirement(name = BEARER_AUTH)])
    @PreAuthorize("hasPermission(#publicId, '$MAINTENANCE_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MAINTENANCE_WRITE)
    @PostMapping("/{id}/updates")
    fun publishUpdate(
        @PathVariable("id") publicId: String,
        @RequestBody @Valid dto: PublishMaintenanceUpdateDto,
    ): MaintenanceResponse {
        maintenanceService.publish(publicId, dto.body)
        return get(publicId)
    }

    @Operation(summary = "Edit a maintenance update", security = [SecurityRequirement(name = BEARER_AUTH)])
    @PreAuthorize("hasPermission(#publicId, '$MAINTENANCE_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MAINTENANCE_WRITE)
    @PutMapping("/{id}/updates/{updateId}")
    fun editUpdate(
        @PathVariable("id") publicId: String,
        @PathVariable updateId: String,
        @RequestBody @Valid dto: PublishMaintenanceUpdateDto,
    ): MaintenanceResponse {
        maintenanceService.editUpdate(publicId, updateId, dto.body)
        return get(publicId)
    }

    @Operation(summary = "Delete a maintenance update", security = [SecurityRequirement(name = BEARER_AUTH)])
    @PreAuthorize("hasPermission(#publicId, '$MAINTENANCE_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MAINTENANCE_WRITE)
    @DeleteMapping("/{id}/updates/{updateId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteUpdate(@PathVariable("id") publicId: String, @PathVariable updateId: String) =
        maintenanceService.deleteUpdate(publicId, updateId)
}
