package org.poweruptime.backend.features.mail.emails

import org.poweruptime.backend.features.apiToken.ApiTokenJoinUserAndTeamRecord
import org.poweruptime.backend.features.apiToken.ApiTokenScope
import org.poweruptime.backend.features.mail.Email
import org.thymeleaf.context.Context
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter

private val expiryFormatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm 'UTC'").withZone(ZoneOffset.UTC)

data class ApiTokenCreatedEmail(
    val created: ApiTokenJoinUserAndTeamRecord,
    override val cc: Set<String>? = null,
    override val bcc: Set<String>? = null,
) : Email {
    override val to = setOf(created.user.email)

    override val subject = "A new API token was created"

    override val context = Context().apply {
        setVariable("email", created.user.email)
        setVariable("name", created.user.name)
        setVariable("tokenName", created.apiToken.name)
        setVariable("teamName", created.team.name)
        setVariable("scopes", created.apiToken.scopes.sorted().joinToString(transform = ApiTokenScope::value))
        setVariable("expiresAt", created.apiToken.expiresAt?.let(expiryFormatter::format) ?: "never")
    }

    override val templateName = "api-token-created"
}
