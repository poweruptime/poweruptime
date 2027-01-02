package org.poweruptime.backend.features.monitor.resource

import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.poweruptime.backend.configuration.BEARER_AUTH
import org.poweruptime.backend.core.REQUIRED_AUTH
import org.poweruptime.backend.core.SYSTEM_ROLE_ADMIN
import org.poweruptime.backend.core.domain.findIdByPublicIdOrThrow
import org.poweruptime.backend.core.dto.CloneDto
import org.poweruptime.backend.core.dto.Pageable
import org.poweruptime.backend.core.dto.PaginatedResponse
import org.poweruptime.backend.core.dto.toDto
import org.poweruptime.backend.core.exceptions.ForbiddenException
import org.poweruptime.backend.features.apiToken.ApiTokenScope
import org.poweruptime.backend.features.apiToken.RequiresApiTokenScope
import org.poweruptime.backend.features.apiToken.apiToken
import org.poweruptime.backend.features.authentication.permission.*
import org.poweruptime.backend.features.authentication.permission.PermissionsService
import org.poweruptime.backend.features.authentication.permission.ensureAllInTeam
import org.poweruptime.backend.features.authentication.permission.throwIfNotPartOf
import org.poweruptime.backend.features.authentication.service.publicUserId
import org.poweruptime.backend.features.authentication.service.userId
import org.poweruptime.backend.features.monitor.checkers.domain.DomainExpiryLookup
import org.poweruptime.backend.features.monitor.checkers.domain.registeredDomainOf
import org.poweruptime.backend.features.monitor.core.TimeOption
import org.poweruptime.backend.features.monitor.dto.*
import org.poweruptime.backend.features.monitor.model.MonitorRecordJoinTeamRecord
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.model.MonitorType
import org.poweruptime.backend.features.monitor.service.CheckResultStatisticsService
import org.poweruptime.backend.features.monitor.service.MonitorDataService
import org.poweruptime.backend.features.monitor.service.MonitorService
import org.poweruptime.backend.features.monitor.service.myFormat
import org.poweruptime.backend.features.notification.service.NotificationMethodService
import org.poweruptime.backend.features.tag.TagService
import org.poweruptime.backend.features.team.model.Team
import org.poweruptime.backend.features.team.service.TeamService
import org.springdoc.core.annotations.ParameterObject
import org.springframework.http.HttpStatus
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.bind.annotation.*

const val LAST_CHECK_RESULTS_COUNT = 22

@RestController
@RequestMapping("/v1/monitor")
@Tag(name = "Monitor API")
class MonitorController(
    private val monitorService: MonitorService,
    private val teamService: TeamService,
    private val monitorDataService: MonitorDataService,
    private val notificationMethodService: NotificationMethodService,
    private val tagService: TagService,
    private val checkResultStatisticsService: CheckResultStatisticsService,
    private val permissionsService: PermissionsService,
    private val domainExpiryLookup: DomainExpiryLookup,
) {
    @Operation(
        summary = "Get monitor",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $TEAM_MEMBER",
    )
    @PreAuthorize("hasPermission(#publicId, '$MONITOR_MEMBER')")
    @RequiresApiTokenScope(ApiTokenScope.MONITOR_READ)
    @GetMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    fun get(@PathVariable("id") publicId: String): MonitorMaxResponse =
        monitorService.getIdByPublicId(publicId).let { id ->
            monitorService.getJoinTeamById(id).toMaxResponse()
        }

    @Suppress("LongMethod")
    @Operation(
        summary = "Get all monitors",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $TEAM_MEMBER",
    )
    @RequiresApiTokenScope(ApiTokenScope.MONITOR_READ)
    @GetMapping
    @ResponseStatus(HttpStatus.OK)
    fun getAll(
        auth: Authentication,
        @ParameterObject pageable: Pageable,
        @RequestParam("teamId") requestedTeamId: String?,
        @RequestParam("name") name: String?,
        @RequestParam("enabledNotificationMethodIds") publicEnabledNotificationMethodIds: Set<String>?,
        @RequestParam("statuses") statuses: List<MonitorStatus>?,
        @RequestParam("types") types: List<MonitorType>?,
        @RequestParam("tags") tags: List<String>?,
        @RequestParam("deleted") deleted: Boolean = false,
    ): PaginatedResponse<MonitorResponse> {
        // An API token only sees its own team
        val publicTeamId = requestedTeamId ?: auth.apiToken()?.publicTeamId

        publicTeamId?.let {
            auth.throwIfNotPartOf { publicUserId ->
                permissionsService.isPartOf(publicUserId, it, Permission.Team)
            }
        }

        val teamId = publicTeamId?.let { teamService.getIdByPublicId(publicTeamId) }

        val monitors = monitorService.getAllPaginated(
            pageable = pageable,
            teamId = teamId,
            userId = if (publicTeamId == null) auth.userId() else null,
            statuses = statuses,
            types = types,
            name = name,
            tags = tags,
            enabledNotificationMethodIds = publicEnabledNotificationMethodIds?.toList()?.let { publicIds ->
                notificationMethodService.getIdsByPublicIds(publicIds).also {
                    if (teamId != null) {
                        notificationMethodService
                            .getByPublicId(
                                publicIds,
                            ).ensureAllInTeam(teamId) { it.teamId }
                    } else {
                        if (!permissionsService.isPartOfByIds(
                                auth.publicUserId(),
                                publicIds,
                                Permission.NotificationMethod,
                            )
                        ) {
                            throw ForbiddenException()
                        }
                    }
                }
            },
            deleted = deleted,
        )

        val monitorIds = monitors
            .map {
                it.monitor.id
            }.content

        val tagsPerMonitor = tagService.getByMonitorId(monitorIds)
        val oneDayUptimePerMonitor =
            checkResultStatisticsService.calculateRecentUptimeByMonitorId(monitorIds, TimeOption.ONE_DAY)

        return monitors.toDto {
            MonitorResponse(
                monitor = it.monitor,
                team = it.team,
                tags = tagsPerMonitor[it.monitor.id].orEmpty(),
                oneDayUptime = oneDayUptimePerMonitor[it.monitor.id]?.myFormat(),
            )
        }
    }

    @Operation(
        summary = "Add monitor",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $TEAM_ADMIN",
    )
    @PreAuthorize("hasPermission(#dto.teamId, '$TEAM_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MONITOR_WRITE)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun create(@RequestBody @Valid dto: CreateMonitorDto): MonitorFullResponse =
        monitorService.create(dto).toFullResponse()

    @Operation(
        summary = "Update monitor",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $MONITOR_ADMIN",
    )
    @PreAuthorize("hasPermission(#dto.id, '$MONITOR_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MONITOR_WRITE)
    @PutMapping
    @ResponseStatus(HttpStatus.OK)
    fun update(@RequestBody @Valid dto: UpdateMonitorDto): MonitorFullResponse =
        monitorService.update(dto).toFullResponse()

    @Operation(
        summary = "Clone a monitor with notification methods and tags",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $MONITOR_ADMIN",
    )
    @PreAuthorize("hasPermission(#publicId, '$MONITOR_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MONITOR_WRITE)
    @PutMapping("/{id}/clone")
    @ResponseStatus(HttpStatus.OK)
    fun clone(
        auth: Authentication,
        @PathVariable(
            "id",
        ) publicId: String,
        @RequestBody @Valid cloneDto: CloneDto,
    ): MonitorFullResponse = monitorService
        .clone(
            publicMonitorId = publicId,
            teamId = cloneDto.teamId?.also { publicTeamId ->
                if (!permissionsService.isAdminOf(auth.publicUserId(), publicTeamId, Permission.Team)) {
                    throw ForbiddenException()
                }
            }?.let { publicTeamId ->
                teamService.getIdByPublicId(publicTeamId)
            },
        ).toFullResponse()

    @Operation(
        summary = "Delete monitor",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $MONITOR_ADMIN",
    )
    @PreAuthorize("hasPermission(#publicId, '$MONITOR_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MONITOR_WRITE)
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    fun delete(@PathVariable("id") publicId: String) {
        val id = monitorService.getIdByPublicId(publicId)
        monitorService.deleteById(id)
    }

    @Operation(
        summary = "Undelete monitor",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $MONITOR_ADMIN",
    )
    @PreAuthorize("hasPermission(#publicId, '$MONITOR_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MONITOR_WRITE)
    @DeleteMapping("/{id}/undo")
    @ResponseStatus(HttpStatus.OK)
    fun undelete(@PathVariable("id") publicId: String): MonitorFullResponse =
        monitorService.getIdByPublicId(publicId, includeDeleted = true).let { id ->
            monitorService.undeleteById(id).toFullResponse()
        }

    @Operation(
        summary = "Start previously paused or in maintenance monitor",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $MONITOR_ADMIN",
    )
    @PreAuthorize("hasPermission(#publicId, '$MONITOR_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MONITOR_WRITE)
    @PutMapping("/{id}/start")
    @ResponseStatus(HttpStatus.OK)
    fun start(@PathVariable("id") publicId: String): MonitorFullResponse =
        monitorService.getIdByPublicId(publicId).let { id ->
            monitorService.start(id).toFullResponse()
        }

    @Operation(
        summary = "Pause monitor",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $MONITOR_ADMIN",
    )
    @PreAuthorize("hasPermission(#publicId, '$MONITOR_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MONITOR_WRITE)
    @PutMapping("/{id}/pause")
    @ResponseStatus(HttpStatus.OK)
    fun pause(@PathVariable("id") publicId: String): MonitorFullResponse =
        monitorService.getIdByPublicId(publicId).let { id ->
            monitorService.pause(id).toFullResponse()
        }

    @Operation(
        summary = "Set monitor to maintenance",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $MONITOR_ADMIN",
    )
    @PreAuthorize("hasPermission(#publicId, '$MONITOR_ADMIN')")
    @RequiresApiTokenScope(ApiTokenScope.MONITOR_WRITE)
    @PutMapping("/{id}/maintenance")
    @ResponseStatus(HttpStatus.OK)
    fun maintenance(@PathVariable("id") publicId: String): MonitorFullResponse =
        monitorService.getIdByPublicId(publicId).let { id ->
            monitorService.maintenance(id).toFullResponse()
        }

    @Operation(
        summary = "Get checker",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH $SYSTEM_ROLE_ADMIN | $TEAM_MEMBER",
    )
    @RequiresApiTokenScope(ApiTokenScope.MONITOR_READ)
    @GetMapping("/dashboard")
    @ResponseStatus(HttpStatus.OK)
    @Transactional(readOnly = true)
    fun getDashboard(auth: Authentication, @RequestParam("teamId") requestedTeamId: String?): MonitorDashboardResponse {
        // An API token only sees its own team
        val publicTeamId = requestedTeamId ?: auth.apiToken()?.publicTeamId

        publicTeamId?.let { publicTeamId ->
            auth.throwIfNotPartOf { publicUserId ->
                permissionsService.isPartOf(publicUserId, publicTeamId, Permission.Team)
            }

            return monitorService.getTeamDashboard(Team.findIdByPublicIdOrThrow(publicTeamId))
        }

        return monitorService.getUserDashboard(auth.userId())
    }

    @Operation(
        summary = "Get when the domain of a host expires",
        security = [SecurityRequirement(name = BEARER_AUTH)],
        description = "$REQUIRED_AUTH Tells in advance if a monitor can check it",
    )
    @RequiresApiTokenScope(ApiTokenScope.MONITOR_READ)
    @GetMapping("/domain-expiry")
    @ResponseStatus(HttpStatus.OK)
    fun getDomainExpiry(@RequestParam("host") host: String): DomainExpiryResponse =
        registeredDomainOf(host)?.let { DomainExpiryResponse(it, domainExpiryLookup.lookUpOrUnknown(it)) }
            ?: DomainExpiryResponse(DomainExpiryStatus.NO_DOMAIN, domain = null, expiresAt = null)

    fun MonitorRecordJoinTeamRecord.toMaxResponse() = MonitorMaxResponse(
        monitor = monitor,
        data = monitorDataService.findByIdAndType(monitor.id, monitor.type),
        team = team,
        notificationMethods = notificationMethodService.getByMonitorId(monitor.id),
        tags = tagService.getByMonitorId(monitor.id),
        statistics = checkResultStatisticsService.uptimeStatisticsDto(monitor.id),
    )

    fun MonitorRecordJoinTeamRecord.toFullResponse() = MonitorFullResponse(
        monitor = monitor,
        data = monitorDataService.findByIdAndType(monitor.id, monitor.type),
        team = team,
        notificationMethods = notificationMethodService.getByMonitorId(monitor.id),
        tags = tagService.getByMonitorId(monitor.id),
        statistics = checkResultStatisticsService.uptimeStatisticsDto(monitor.id),
        lastCheckResults = checkResultStatisticsService.getLastByMonitorId(monitor.id, LAST_CHECK_RESULTS_COUNT),
        oneDayUptime = checkResultStatisticsService
            .calculateRecentUptimeByMonitorId(
                monitor.id,
                TimeOption.ONE_DAY,
            ).myFormat(),
    )
}
