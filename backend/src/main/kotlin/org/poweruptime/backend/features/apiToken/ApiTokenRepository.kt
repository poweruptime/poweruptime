package org.poweruptime.backend.features.apiToken

import org.jetbrains.exposed.v1.core.JoinType
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.greater
import org.jetbrains.exposed.v1.core.isNull
import org.jetbrains.exposed.v1.core.less
import org.jetbrains.exposed.v1.core.or
import org.jetbrains.exposed.v1.jdbc.andWhere
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.update
import org.poweruptime.backend.core.domain.Page
import org.poweruptime.backend.core.domain.pageQuery
import org.poweruptime.backend.core.dto.Pageable
import org.poweruptime.backend.core.exceptions.BadRequestException
import org.poweruptime.backend.features.authentication.model.User
import org.poweruptime.backend.features.fileUpload.File
import org.poweruptime.backend.features.team.model.Team
import org.poweruptime.backend.features.team.model.TeamRole
import org.poweruptime.backend.features.team.model.TeamUser
import java.time.Instant

private fun ApiToken.joinUserAndTeam() = join(User, JoinType.INNER, ApiToken.userId, User.id)
    .join(Team, JoinType.INNER, ApiToken.teamId, Team.id)
    .join(File, JoinType.LEFT, Team.imageId, File.id)

fun ApiToken.findAll(pageable: Pageable, userId: ULong?, teamId: ULong?): Page<ApiTokenJoinUserAndTeamRecord> {
    val query = joinUserAndTeam().selectAll().where { Team.deleted.isNull() }
    userId?.let { query.andWhere { ApiToken.userId eq it } }
    teamId?.let { query.andWhere { ApiToken.teamId eq it } }

    return pageQuery(
        query,
        pageable,
        sort = {
            when (it) {
                "name" -> ApiToken.name
                "user.name" -> User.name
                "team.name" -> Team.name
                "createdAt" -> ApiToken.createdAt
                "expiresAt" -> ApiToken.expiresAt
                "lastUsedAt" -> ApiToken.lastUsedAt
                else -> throw BadRequestException("""Sort parameter "$it" not found""")
            }
        },
        map = { rowToApiTokenJoinUserAndTeamRecord(it) },
    )
}

fun ApiToken.findJoinUserAndTeamByPublicId(publicId: String): ApiTokenJoinUserAndTeamRecord? = joinUserAndTeam()
    .selectAll()
    .where { (ApiToken.publicId eq publicId) and Team.deleted.isNull() }
    .limit(1)
    .firstOrNull()
    ?.let { rowToApiTokenJoinUserAndTeamRecord(it) }

/** Only returns tokens whose owner is still active and still an admin of the team */
fun ApiToken.findUsableByHash(tokenHash: String, now: Instant): ApiTokenJoinUserAndTeamRecord? = joinUserAndTeam()
    .join(TeamUser, JoinType.INNER, ApiToken.teamId, TeamUser.teamId) { TeamUser.userId eq ApiToken.userId }
    .selectAll()
    .where {
        (ApiToken.tokenHash eq tokenHash) and
            (ApiToken.expiresAt.isNull() or (ApiToken.expiresAt greater now)) and
            (User.activated eq true) and
            User.deleted.isNull() and
            Team.deleted.isNull() and
            (TeamUser.role eq TeamRole.ADMIN)
    }.limit(1)
    .firstOrNull()
    ?.let { rowToApiTokenJoinUserAndTeamRecord(it) }

/** Keeps the membership unchanged until the end of the transaction. False if the user is no admin of the team. */
fun TeamUser.lockAdmin(teamId: ULong, userId: ULong): Boolean = selectAll()
    .where { (TeamUser.teamId eq teamId) and (TeamUser.userId eq userId) and (TeamUser.role eq TeamRole.ADMIN) }
    .forUpdate()
    .any()

fun ApiToken.updateLastUsedAt(id: ULong, now: Instant, ifBefore: Instant): Int = update({
    (ApiToken.id eq id) and (ApiToken.lastUsedAt.isNull() or (ApiToken.lastUsedAt less ifBefore))
}) {
    it[lastUsedAt] = now
}

fun ApiToken.deleteByUserId(userId: ULong): Int = deleteWhere { ApiToken.userId eq userId }

fun ApiToken.deleteByTeamId(teamId: ULong): Int = deleteWhere { ApiToken.teamId eq teamId }

fun ApiToken.deleteByTeamAndUserId(teamId: ULong, userId: ULong): Int = deleteWhere {
    (ApiToken.teamId eq teamId) and (ApiToken.userId eq userId)
}

fun ApiToken.deleteExpiredBefore(before: Instant): Int = deleteWhere { expiresAt less before }
