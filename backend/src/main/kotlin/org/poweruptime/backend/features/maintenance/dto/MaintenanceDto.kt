package org.poweruptime.backend.features.maintenance.dto

import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.features.apiToken.TEAM_ID_DESCRIPTION
import org.poweruptime.backend.features.apiToken.teamIdOfApiToken
import org.poweruptime.backend.features.maintenance.model.MaintenanceAlertBehavior
import org.poweruptime.backend.features.maintenance.model.MaintenanceNotificationEvent
import org.poweruptime.backend.features.maintenance.model.MaintenanceRecord
import org.poweruptime.backend.features.maintenance.model.MaintenanceState
import org.poweruptime.backend.features.maintenance.model.MaintenanceUpdateRecord
import org.poweruptime.backend.features.maintenance.model.MaintenanceVisibility
import org.poweruptime.backend.features.maintenance.model.stateAt
import org.poweruptime.backend.features.monitor.dto.MonitorMinResponse
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import java.time.Instant

data class MaintenanceResponse(
    val id: String,
    val state: MaintenanceState,
    val title: String,
    val internalDescription: String?,
    val publicDescription: String?,
    val updates: List<MaintenanceUpdateRecord>,
    val startsAt: Instant,
    val endsAt: Instant?,
    val timeZone: String,
    val visibility: MaintenanceVisibility,
    val alertBehavior: MaintenanceAlertBehavior,
    val notificationEvents: List<MaintenanceNotificationEvent>,
    val reminderOffsetsMinutes: List<Int>,
    val startedAt: Instant?,
    val endedAt: Instant?,
    val deleted: Instant?,
    val monitors: List<MonitorMinResponse>,
) {
    constructor(maintenance: MaintenanceRecord, monitors: List<MonitorRecord>) : this(
        id = maintenance.publicId,
        state = maintenance.stateAt(Instant.now()),
        title = maintenance.title,
        internalDescription = maintenance.internalDescription,
        publicDescription = maintenance.publicDescription,
        updates = maintenance.updates,
        startsAt = maintenance.startsAt,
        endsAt = maintenance.endsAt,
        timeZone = maintenance.timeZone,
        visibility = maintenance.visibility,
        alertBehavior = maintenance.alertBehavior,
        notificationEvents = maintenance.notificationEvents,
        reminderOffsetsMinutes = maintenance.reminderOffsetsMinutes,
        startedAt = maintenance.startedAt,
        endedAt = maintenance.endedAt,
        deleted = maintenance.deleted,
        monitors = monitors.map { MonitorMinResponse(it) },
    )
}

data class PublicMaintenanceResponse(
    val id: String,
    val state: MaintenanceState,
    val title: String,
    val description: String?,
    val updates: List<MaintenanceUpdateRecord>,
    val startsAt: Instant,
    val endsAt: Instant?,
    val timeZone: String,
    val monitors: List<MonitorMinResponse>,
) {
    constructor(maintenance: MaintenanceRecord, monitors: List<MonitorRecord>) : this(
        id = maintenance.publicId,
        state = maintenance.stateAt(Instant.now()),
        title = maintenance.title,
        description = maintenance.publicDescription,
        updates = maintenance.updates,
        startsAt = maintenance.startsAt,
        endsAt = maintenance.endsAt,
        timeZone = maintenance.timeZone,
        monitors = monitors.map { MonitorMinResponse(it) },
    )
}

data class CreateMaintenanceDto(
    @get:Schema(description = TEAM_ID_DESCRIPTION, requiredMode = Schema.RequiredMode.NOT_REQUIRED)
    @get:NotBlank val teamId: String = teamIdOfApiToken(),
    @get:NotBlank @get:Size(min = Database.MIN_NAME_LENGTH, max = Database.MAX_NAME_LENGTH) val title: String,
    val internalDescription: String?,
    val publicDescription: String? = null,
    @get:Schema(description = "Required unless startNow is true. Ignored for immediate starts.")
    val startsAt: Instant?,
    @get:Schema(description = "Omit for indefinite maintenance. Must be in the future and after the start.")
    val endsAt: Instant?,
    @get:NotBlank val timeZone: String,
    @get:NotNull val visibility: MaintenanceVisibility,
    @get:NotNull val alertBehavior: MaintenanceAlertBehavior,
    @get:Schema(description = "Select at least one monitor belonging to this team.")
    @get:NotNull val monitorIds: List<String>,
    @get:Schema(requiredMode = Schema.RequiredMode.NOT_REQUIRED, defaultValue = "false")
    val startNow: Boolean = false,
    @get:Schema(
        description = "Lifecycle notifications to send. Omit or send an empty list to disable all three events.",
        requiredMode = Schema.RequiredMode.NOT_REQUIRED,
        defaultValue = "[]",
    )
    val notificationEvents: List<MaintenanceNotificationEvent> = emptyList(),
    @get:Schema(requiredMode = Schema.RequiredMode.NOT_REQUIRED, defaultValue = "[15]")
    val reminderOffsetsMinutes: List<Int> = listOf(15),
)

data class UpdateMaintenanceDto(
    @get:NotNull val id: String,
    @get:NotBlank @get:Size(min = Database.MIN_NAME_LENGTH, max = Database.MAX_NAME_LENGTH) val title: String,
    val internalDescription: String?,
    val publicDescription: String? = null,
    @get:NotNull val startsAt: Instant,
    @get:Schema(description = "Omit for indefinite maintenance. Must be in the future and after the start.")
    val endsAt: Instant?,
    @get:NotBlank val timeZone: String,
    @get:NotNull val visibility: MaintenanceVisibility,
    @get:NotNull val alertBehavior: MaintenanceAlertBehavior,
    @get:Schema(description = "Select at least one monitor belonging to this team.")
    @get:NotNull val monitorIds: List<String>,
    @get:Schema(
        description = "Lifecycle notifications to send. Omit or send an empty list to disable all three events.",
        requiredMode = Schema.RequiredMode.NOT_REQUIRED,
        defaultValue = "[]",
    )
    val notificationEvents: List<MaintenanceNotificationEvent> = emptyList(),
    @get:Schema(requiredMode = Schema.RequiredMode.NOT_REQUIRED, defaultValue = "[15]")
    val reminderOffsetsMinutes: List<Int> = listOf(15),
)

data class EditActiveMaintenanceDto(
    @get:Schema(description = "Omit for indefinite maintenance. A scheduled end can only be extended.")
    val endsAt: Instant?,
    val internalDescription: String?,
    val publicDescription: String?,
)

data class PublishMaintenanceUpdateDto(@get:NotBlank val body: String)
