package org.poweruptime.backend.features.apiToken

import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.update
import org.poweruptime.backend.core.domain.Page
import org.poweruptime.backend.core.dto.Pageable
import org.poweruptime.backend.core.exceptions.ForbiddenException
import org.poweruptime.backend.core.utils.orThrowNotFound
import org.poweruptime.backend.features.authentication.model.UserRecord
import org.poweruptime.backend.features.mail.emails.ApiTokenCreatedEmail
import org.poweruptime.backend.features.mail.service.SystemEmailService
import org.poweruptime.backend.features.team.model.TeamUser
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.security.MessageDigest
import java.security.SecureRandom
import java.time.Instant
import java.util.Base64
import java.util.HexFormat

const val API_TOKEN_PREFIX = "pu_"
private const val API_TOKEN_RANDOM_BYTES = 32
private const val LAST_USED_PRECISION_IN_SECONDS = 60L

@Service
@Transactional(readOnly = true)
class ApiTokenService(private val systemEmailService: SystemEmailService) {
    private val secureRandom = SecureRandom()

    fun getAllPaginated(
        pageable: Pageable,
        userId: ULong? = null,
        teamId: ULong? = null,
    ): Page<ApiTokenJoinUserAndTeamRecord> = ApiToken.findAll(pageable, userId = userId, teamId = teamId)

    fun getByPublicId(publicId: String): ApiTokenJoinUserAndTeamRecord =
        ApiToken.findJoinUserAndTeamByPublicId(publicId).orThrowNotFound()

    /** Returns the token itself, which can't be read again later, together with its record */
    @Transactional
    fun create(user: UserRecord, teamId: ULong, dto: CreateApiTokenDto): Pair<String, ApiTokenJoinUserAndTeamRecord> {
        // The lock makes a demotion or removal at the same time wait, so that it also revokes this token
        if (!TeamUser.lockAdmin(teamId = teamId, userId = user.id)) {
            throw ForbiddenException("Only admins of the team can create API tokens")
        }

        val token = generateToken()

        val publicId = ApiToken.insert {
            it[ApiToken.name] = dto.name
            it[ApiToken.userId] = user.id
            it[ApiToken.teamId] = teamId
            it[ApiToken.tokenHash] = hash(token)
            it[ApiToken.scopes] = dto.scopes.sorted().map(ApiTokenScope::value)
            it[ApiToken.expiresAt] = dto.expiresAt
        }[ApiToken.publicId]

        val created = getByPublicId(publicId)
        systemEmailService.queueEmail(ApiTokenCreatedEmail(created))

        return token to created
    }

    @Transactional
    fun rename(publicId: String, name: String): ApiTokenJoinUserAndTeamRecord {
        ApiToken.update({ ApiToken.publicId eq publicId }) {
            it[ApiToken.name] = name
            it[ApiToken.updatedAt] = Instant.now()
        }
        return getByPublicId(publicId)
    }

    @Transactional
    fun revoke(id: ULong): Int = ApiToken.deleteWhere { ApiToken.id eq id }

    @Transactional
    fun revokeAllOfUser(userId: ULong): Int = ApiToken.deleteByUserId(userId)

    @Transactional
    fun revokeAllOfTeam(teamId: ULong): Int = ApiToken.deleteByTeamId(teamId)

    @Transactional
    fun revokeAllOfTeamUser(teamId: ULong, userId: ULong): Int = ApiToken.deleteByTeamAndUserId(teamId, userId)

    @Transactional
    fun clearExpiredBefore(before: Instant): Int = ApiToken.deleteExpiredBefore(before)

    @Transactional
    fun findUsableAndMarkAsUsed(token: String): ApiTokenJoinUserAndTeamRecord? {
        val now = Instant.now()

        return ApiToken.findUsableByHash(hash(token), now)?.also {
            val threshold = now.minusSeconds(LAST_USED_PRECISION_IN_SECONDS)
            val lastUsedAt = it.apiToken.lastUsedAt
            if (lastUsedAt == null || lastUsedAt < threshold) {
                ApiToken.updateLastUsedAt(it.apiToken.id, now = now, ifBefore = threshold)
            }
        }
    }

    private fun generateToken(): String {
        val bytes = ByteArray(API_TOKEN_RANDOM_BYTES).also(secureRandom::nextBytes)
        return API_TOKEN_PREFIX + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes)
    }

    // A fast hash is enough, because the token is random and too long to guess
    private fun hash(token: String): String =
        HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.toByteArray()))
}
