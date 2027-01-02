package org.poweruptime.backend.notification

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.ValueSource
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.features.notification.core.NotificationMethodDataAppriseConverter
import org.poweruptime.backend.features.notification.core.NotificationMethodDataAppriseDto
import org.poweruptime.backend.features.notification.model.NotificationMethodData
import org.poweruptime.backend.features.notification.notificationMethods.ntfy.NtfyNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.teams.TeamsNotificationMethodDataRecord
import org.poweruptime.backend.features.notification.notificationMethods.telegram.TelegramNotificationMethodDataRecord

class NotificationMethodDataAppriseConverterTest {
    private fun convert(data: NotificationMethodData): NotificationMethodDataAppriseDto =
        NotificationMethodDataAppriseConverter.getByType(data._type).convert(data)

    @Test
    fun `telegram addresses a chat with a topic`() {
        assertThat(convert(TelegramNotificationMethodDataRecord("123:abc", "-100123:42")))
            .isEqualTo(NotificationMethodDataAppriseDto("tgram://123%3Aabc/-100123%3A42"))
    }

    @Test
    fun `teams keeps the encoded signature`() {
        val url = "https://prod-1.westeurope.logic.azure.com:443/workflows/abc/triggers/manual/paths/invoke"

        assertThat(convert(TeamsNotificationMethodDataRecord("$url?api-version=2016-06-01&sp=%2Frun&sig=a-b_c%3D")))
            .isEqualTo(
                NotificationMethodDataAppriseDto(
                    url,
                    mapOf("api-version" to "2016-06-01", "sp" to "%2Frun", "sig" to "a-b_c%3D"),
                ),
            )
    }

    @Test
    fun `ntfy uses the encryption and the port of the server`() {
        assertThat(convert(NtfyNotificationMethodDataRecord("https://ntfy.sh", "alerts", null)))
            .isEqualTo(NotificationMethodDataAppriseDto("ntfys://ntfy.sh/alerts", mapOf("mode" to "private")))
        assertThat(convert(NtfyNotificationMethodDataRecord("http://my_ntfy:8080/", "alerts", "")))
            .isEqualTo(NotificationMethodDataAppriseDto("ntfy://my_ntfy:8080/alerts", mapOf("mode" to "private")))
    }

    @Test
    fun `ntfy signs in with the encoded access token`() {
        assertThat(convert(NtfyNotificationMethodDataRecord("https://ntfy.sh", "alerts", "tk_a&b")).extras)
            .isEqualTo(mapOf("mode" to "private", "auth" to "token", "token" to "tk_a%26b"))
    }

    @ParameterizedTest
    @ValueSource(strings = ["123456", "-1001234567890", "@my_channel", "-1001234567890:42"])
    fun `accepts telegram chats`(chatId: String) {
        assertThat(chatId).matches(Database.TELEGRAM_CHAT_ID_REGEX)
    }

    @ParameterizedTest
    @ValueSource(strings = ["my_channel", "https://t.me/my_channel", "-100:", "@"])
    fun `rejects other telegram chats`(chatId: String) {
        assertThat(chatId).doesNotMatch(Database.TELEGRAM_CHAT_ID_REGEX)
    }

    @Test
    fun `rejects the webhooks that teams no longer supports`() {
        assertThat("https://acme.webhook.office.com/webhookb2/a@b/IncomingWebhook/c/d")
            .doesNotMatch(Database.TEAMS_URL_REGEX)
    }
}
