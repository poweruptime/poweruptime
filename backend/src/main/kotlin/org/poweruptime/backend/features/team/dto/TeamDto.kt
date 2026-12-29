package org.poweruptime.backend.features.team.dto

import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.features.fileUpload.FileResponse
import org.poweruptime.backend.features.monitor.dto.MonitorDashboardResponse
import org.poweruptime.backend.features.team.model.TeamRecord
import org.poweruptime.backend.features.team.model.TeamRole
import java.time.Instant

data class TeamMinResponse(val id: String, val name: String, val image: FileResponse?) {
    constructor(team: TeamRecord) : this(
        id = team.publicId,
        name = team.name,
        image = team.image?.let { FileResponse(it) },
    )
}

data class TeamResponse(
    val id: String,
    val name: String,
    val image: FileResponse?,
    val deleted: Instant?,
    val personal: Boolean,
    val yourPersonal: Boolean,
    val dashboard: MonitorDashboardResponse,
) {
    constructor(team: TeamRecord, yourPersonal: Boolean, dashboard: MonitorDashboardResponse) : this(
        id = team.publicId,
        name = team.name,
        image = team.image?.let { FileResponse(it) },
        deleted = team.deleted,
        personal = team.personalUserId != null,
        yourPersonal = yourPersonal,
        dashboard,
    )
}

data class TeamMaxResponse(
    val id: String,
    val name: String,
    val image: FileResponse?,
    val deleted: Instant?,
    val personal: Boolean,
    val yourPersonal: Boolean,
    val dashboard: MonitorDashboardResponse,
    val role: TeamRole,
    @get:Schema(description = "Missing for global admins who are not a member of the team")
    val membershipRole: TeamRole?,
) {
    constructor(
        team: TeamRecord,
        yourPersonal: Boolean,
        dashboard: MonitorDashboardResponse,
        role: TeamRole,
        membershipRole: TeamRole?,
    ) : this(
        id = team.publicId,
        name = team.name,
        image = team.image?.let { FileResponse(it) },
        deleted = team.deleted,
        personal = team.personalUserId != null,
        yourPersonal = yourPersonal,
        dashboard,
        role,
        membershipRole,
    )
}

data class CreateTeamDto(
    @get:NotBlank @get:Size(min = Database.MIN_NAME_LENGTH, max = Database.MAX_NAME_LENGTH) val name: String,
    val imageId: String? = null,
)

data class UpdateTeamDto(
    @get:NotNull val id: String,
    @get:NotBlank @get:Size(min = Database.MIN_NAME_LENGTH, max = Database.MAX_NAME_LENGTH) val name: String,
    val imageId: String? = null,
)
