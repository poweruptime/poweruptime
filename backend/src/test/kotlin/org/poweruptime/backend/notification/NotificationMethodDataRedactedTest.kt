package org.poweruptime.backend.notification

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.MethodSource
import org.poweruptime.backend.configuration.toJSON
import org.poweruptime.backend.features.mail.EmailSecurity
import org.poweruptime.backend.features.notification.core.NotificationMethodType
import org.poweruptime.backend.features.notification.model.NotificationMethodData
import org.poweruptime.backend.features.notification.notificationMethods.apprise.AppriseNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.discord.DiscordNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.email.EmailNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.ntfy.NtfyNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.slack.SlackNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.teams.TeamsNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.telegram.TelegramNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.webhook.WebhookNotificationMethodDataRecord

class NotificationMethodDataRedactedTest {
    @ParameterizedTest
    @MethodSource("all")
    fun `hides every secret`(data: NotificationMethodData) {
        assertThat(data.toJSON()).contains("geheim")
        assertThat(data.redacted().toJSON()).doesNotContain("geheim").contains("********")
        assertThat(data.redacted()._type).isEqualTo(data._type)
    }

    @Test
    fun `hides a header without a name completely`() {
        val data = WebhookNotificationMethodDataRecord(
            "https://test.at",
            null,
            listOf("Bearer geheim", "Bearer geheim:x", "X-Team: geheim"),
        )

        assertThat(data.redacted().headers).containsExactly("********", "********", "X-Team: ********")
    }

    @Test
    fun `covers every type`() {
        assertThat(all().map { it._type }).containsExactlyInAnyOrderElementsOf(NotificationMethodType.entries)
    }

    companion object {
        @JvmStatic
        fun all(): List<NotificationMethodData> = listOf(
            AppriseNotificationMethodDataRecord("tgram://geheim/1"),
            DiscordNotificationMethodDataRecord("https://discord.com/api/webhooks/1/geheim", "name"),
            EmailNotificationMethodDataRecord(
                to = setOf("test@test.at"),
                host = "mail.test.at",
                port = 1234,
                username = "test",
                password = "geheim",
                security = EmailSecurity.TLS,
                ignoreTLSErrors = false,
                cc = null,
                bcc = null,
            ),
            NtfyNotificationMethodDataRecord("https://user:geheim@ntfy.sh", "geheim", "geheim"),
            SlackNotificationMethodDataRecord("https://hooks.slack.com/services/geheim"),
            TeamsNotificationMethodDataRecord("https://test.at/workflows/1/invoke?sig=geheim"),
            TelegramNotificationMethodDataRecord("1:geheim", "-100"),
            WebhookNotificationMethodDataRecord("https://test.at/geheim", "geheim", listOf("Authorization: geheim")),
        )
    }
}
