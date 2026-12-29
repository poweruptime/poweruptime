package org.poweruptime.backend.features.apiToken

import org.poweruptime.backend.features.authentication.model.SystemRole
import org.poweruptime.backend.features.authentication.service.AuthService
import org.springframework.security.authentication.AbstractAuthenticationToken
import org.springframework.security.authentication.AuthenticationProvider
import org.springframework.security.core.Authentication
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException
import org.springframework.security.oauth2.server.resource.authentication.BearerTokenAuthenticationToken
import org.springframework.stereotype.Component
import org.springframework.web.bind.MissingServletRequestParameterException

/** Always has the USER role, even if the owner is a system admin, so that every team permission check applies */
class ApiTokenAuthentication(
    private val authDetails: AuthService.AuthDetails,
    val teamId: ULong,
    val publicTeamId: String,
    val scopes: Set<ApiTokenScope>,
) : AbstractAuthenticationToken(SystemRole.USER.grantedAuthorities) {
    init {
        isAuthenticated = true
    }

    override fun getPrincipal(): AuthService.AuthDetails = authDetails

    override fun getCredentials(): Any? = null

    fun hasScope(required: ApiTokenScope): Boolean = scopes.any { it.grants(required) }

    companion object {
        private const val serialVersionUID = 1L

        fun current(): ApiTokenAuthentication? = SecurityContextHolder.getContext().authentication.apiToken()
    }
}

/** Null if the request was made with a login instead of an API token */
fun Authentication?.apiToken(): ApiTokenAuthentication? = this as? ApiTokenAuthentication

/** A token works for one team only, so it can leave out the `teamId` parameter. Logins have to send it. */
fun Authentication.teamIdOrOfApiToken(publicTeamId: String?): String = publicTeamId
    ?: apiToken()?.publicTeamId
    ?: throw MissingServletRequestParameterException("teamId", "String")

/** Same as [teamIdOrOfApiToken] as a default value in request bodies. Blank for logins, so validation rejects it. */
fun teamIdOfApiToken(): String = ApiTokenAuthentication.current()?.publicTeamId.orEmpty()

const val TEAM_ID_DESCRIPTION = "Required unless the request is made with an API token, which uses its own team."

@Component
class ApiTokenAuthenticationProvider(private val apiTokenService: ApiTokenService) : AuthenticationProvider {
    override fun authenticate(authentication: Authentication): Authentication? {
        val token = (authentication as BearerTokenAuthenticationToken).token
        if (!token.startsWith(API_TOKEN_PREFIX)) {
            // Not an API token, the JWT provider is next
            return null
        }

        val (apiToken, user, team) = apiTokenService.findUsableAndMarkAsUsed(token)
            ?: throw InvalidBearerTokenException("Invalid API token")

        return ApiTokenAuthentication(
            authDetails = AuthService.AuthDetails(user),
            teamId = team.id,
            publicTeamId = team.publicId,
            scopes = apiToken.scopes,
        ).apply { details = authentication.details }
    }

    override fun supports(authentication: Class<*>): Boolean =
        BearerTokenAuthenticationToken::class.java.isAssignableFrom(authentication)
}
