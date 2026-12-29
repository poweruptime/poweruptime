package org.poweruptime.backend.mail

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.core.NonHeadlessSpringBootContextLoader
import org.poweruptime.backend.features.apiToken.ApiTokenJoinUserAndTeamRecord
import org.poweruptime.backend.features.apiToken.ApiTokenRecord
import org.poweruptime.backend.features.apiToken.ApiTokenScope
import org.poweruptime.backend.features.mail.emails.ApiTokenCreatedEmail
import org.poweruptime.backend.features.mail.emails.EmailChangeNewEmail
import org.poweruptime.backend.features.mail.emails.EmailChangeOldEmail
import org.poweruptime.backend.features.mail.emails.EmailChangedEmail
import org.poweruptime.backend.features.mail.emails.InviteUserEmail
import org.poweruptime.backend.features.mail.emails.JoinTeamEmail
import org.poweruptime.backend.features.mail.emails.PasswordChangedEmail
import org.poweruptime.backend.features.mail.emails.PasswordResetEmail
import org.poweruptime.backend.features.mail.emails.TestEmail
import org.poweruptime.backend.features.mail.service.EmailTemplateService
import org.poweruptime.backend.features.team.model.TeamRecord
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.test.context.ContextConfiguration
import java.awt.Desktop
import java.awt.GraphicsEnvironment
import java.io.File
import java.io.PrintWriter
import java.time.Instant

@ContextConfiguration(loader = NonHeadlessSpringBootContextLoader::class)
class MailRenderUnitTests(@Autowired val emailTemplateService: EmailTemplateService) :
    BaseTestWithReusingContainers() {
    val openHTML = !GraphicsEnvironment.isHeadless()

    private fun String.openInBrowser(filename: String? = null): String {
        if (!openHTML) {
            return this
        }

        val file = File("/tmp/email${filename?.let { "_$it" }}.html")
        file.createNewFile()

        PrintWriter(file).use { p ->
            p.println(this)
        }

        Desktop.getDesktop().open(file)

        return this
    }

    @Test
    fun `test mail`() {
        val testMail = emailTemplateService.getRenderedMail(TestEmail())
        println("plain: ${testMail.plain}")
        println("html: ${testMail.html.openInBrowser("test")}")
    }

    @Test
    fun `test email change new`() {
        val testMail = emailTemplateService.getRenderedMail(
            EmailChangeNewEmail(
                user = ModelFactory.getTestUser(name = "Peter Berger", email = "peter.berger@gmail1234.com"),
                newEmail = "test@changed.com",
                confirmToken = "abcdf1234",
            ),
        )
        println("plain: ${testMail.plain}")
        println("html: ${testMail.html.openInBrowser("email_change_new")}")
    }

    @Test
    fun `test email change old`() {
        val testMail = emailTemplateService.getRenderedMail(
            EmailChangeOldEmail(
                user = ModelFactory.getTestUser(name = "Peter Berger", email = "peter.berger@gmail1234.com"),
                cancelToken = "abcdf1234",
            ),
        )
        println("plain: ${testMail.plain}")
        println("html: ${testMail.html.openInBrowser("email_change_old")}")
    }

    @Test
    fun `test email changed`() {
        val testMail = emailTemplateService.getRenderedMail(
            EmailChangedEmail(
                user = ModelFactory.getTestUser(name = "Peter Berger", email = "test@changed.com"),
            ),
        )
        println("plain: ${testMail.plain}")
        println("html: ${testMail.html.openInBrowser("email_changed")}")
    }

    @Test
    fun `test invite user`() {
        val testMail = emailTemplateService.getRenderedMail(
            InviteUserEmail(
                inviter = ModelFactory.getTestUser(name = "Peter Berger", email = "peter.berger@gmail1234.com"),
                invitee = ModelFactory.getTestUser(),
                onetimePassword = "token1234",
            ),
        )
        println("plain: ${testMail.plain}")
        println("html: ${testMail.html.openInBrowser("invite_user")}")
    }

    @Test
    fun `test api token created`() {
        val now = Instant.parse("2026-01-02T03:04:05Z")
        val testMail = emailTemplateService.getRenderedMail(
            ApiTokenCreatedEmail(
                ApiTokenJoinUserAndTeamRecord(
                    apiToken = ApiTokenRecord(
                        id = 1u,
                        publicId = "token",
                        createdAt = now,
                        name = "CI pipeline",
                        userId = 1u,
                        teamId = 1u,
                        scopes = setOf(ApiTokenScope.MAINTENANCE_WRITE, ApiTokenScope.MONITOR_READ),
                        expiresAt = now,
                        lastUsedAt = null,
                    ),
                    user = ModelFactory.getTestUser(name = "Peter Berger", email = "test@changed.com"),
                    team = TeamRecord(
                        id = 1u,
                        publicId = "team",
                        createdAt = now,
                        updatedAt = now,
                        deleted = null,
                        personalUserId = null,
                        imageId = null,
                        image = null,
                        name = "Platform",
                    ),
                ),
            ),
        )

        listOf(testMail.plain, testMail.html).forEach {
            assertThat(it)
                .contains("Peter Berger", "CI pipeline", "Platform", "monitor:read, maintenance:write")
                .contains("2026-01-02 03:04 UTC")
        }
        println("html: ${testMail.html.openInBrowser("api_token_created")}")
    }

    @Test
    fun `test password changed`() {
        val testMail = emailTemplateService.getRenderedMail(
            PasswordChangedEmail(
                user = ModelFactory.getTestUser(name = "Peter Berger", email = "test@changed.com"),
            ),
        )
        println("plain: ${testMail.plain}")
        println("html: ${testMail.html.openInBrowser("password_changed")}")
    }

    @Test
    fun `test password reset`() {
        val testMail = emailTemplateService.getRenderedMail(
            PasswordResetEmail(
                user = ModelFactory.getTestUser(
                    name = "Peter Berger",
                    email = "peter.berger@gmail1234.com",
                ),
                resetToken = "securetesttoken",
            ),
        )
        println("plain: ${testMail.plain}")
        println("html: ${testMail.html.openInBrowser("reset_password")}")
    }

    @Test
    fun `test join team`() {
        val testMail = emailTemplateService.getRenderedMail(
            JoinTeamEmail(
                inviterTeam = ModelFactory.getTestTeam(),
                inviter = ModelFactory.getTestUser(name = "Peter Berger", email = "peter.berger@gmail1234.com"),
                invitee = ModelFactory.getTestUser(),
                token = "token1234",
            ),
        )
        println("plain: ${testMail.plain}")
        println("html: ${testMail.html.openInBrowser("invite_team")}")
    }
}
