package org.poweruptime.backend.features.apiToken

import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.javatime.timestamp
import org.poweruptime.backend.core.models.BigintIdTable
import org.poweruptime.backend.core.models.HasModifiers
import org.poweruptime.backend.core.models.HasName
import org.poweruptime.backend.core.models.HasPublicId
import org.poweruptime.backend.core.models.bigint
import org.poweruptime.backend.core.models.createdAt
import org.poweruptime.backend.core.models.name
import org.poweruptime.backend.core.models.nanoId
import org.poweruptime.backend.core.models.updatedAt
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.core.utils.NANO_ID_SMALL_LENGTH
import org.poweruptime.backend.features.authentication.model.User
import org.poweruptime.backend.features.authentication.model.UserRecord
import org.poweruptime.backend.features.authentication.model.rowToUserRecord
import org.poweruptime.backend.features.team.model.Team
import org.poweruptime.backend.features.team.model.TeamRecord
import org.poweruptime.backend.features.team.model.rowToTeamRecord
import java.time.Instant

object ApiToken : BigintIdTable("api_token"), HasPublicId, HasModifiers, HasName {
    override val publicId = nanoId("public_id", NANO_ID_SMALL_LENGTH)
    override val createdAt = createdAt()
    override val updatedAt = updatedAt()
    override val name = name()

    val userId = bigint("user_id").references(User.id).index()
    val teamId = bigint("team_id").references(Team.id).index()

    // Only the hash is stored, the token itself is shown once after creation
    val tokenHash = varchar("token_hash", Database.SHA_256_HEX_LENGTH).uniqueIndex()
    val scopes = array<String>("scopes")
    val expiresAt = timestamp("expires_at").nullable()
    val lastUsedAt = timestamp("last_used_at").nullable()
}

data class ApiTokenRecord(
    val id: ULong,
    val publicId: String,
    val createdAt: Instant,
    val name: String,
    val userId: ULong,
    val teamId: ULong,
    val scopes: Set<ApiTokenScope>,
    val expiresAt: Instant?,
    val lastUsedAt: Instant?,
)

data class ApiTokenJoinUserAndTeamRecord(val apiToken: ApiTokenRecord, val user: UserRecord, val team: TeamRecord)

fun ApiToken.rowToApiTokenRecord(row: ResultRow): ApiTokenRecord = ApiTokenRecord(
    id = row[id].value,
    publicId = row[publicId],
    createdAt = row[createdAt],
    name = row[name],
    userId = row[userId],
    teamId = row[teamId],
    scopes = row[scopes].map(ApiTokenScope::fromValue).toSet(),
    expiresAt = row[expiresAt],
    lastUsedAt = row[lastUsedAt],
)

fun ApiToken.rowToApiTokenJoinUserAndTeamRecord(row: ResultRow): ApiTokenJoinUserAndTeamRecord =
    ApiTokenJoinUserAndTeamRecord(
        apiToken = rowToApiTokenRecord(row),
        user = User.rowToUserRecord(row),
        team = Team.rowToTeamRecord(row),
    )
