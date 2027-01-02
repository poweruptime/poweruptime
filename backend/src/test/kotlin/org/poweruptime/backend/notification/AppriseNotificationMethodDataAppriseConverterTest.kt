package org.poweruptime.backend.notification

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.ValueSource
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.features.notification.core.NotificationMethodDataAppriseDto
import org.poweruptime.backend.features.notification.notificationMethods.apprise.AppriseNotificationMethodDataAppriseConverter
import org.poweruptime.backend.features.notification.notificationMethods.apprise.AppriseNotificationMethodDataRecord

class AppriseNotificationMethodDataAppriseConverterTest {
    private fun convert(url: String): NotificationMethodDataAppriseDto =
        AppriseNotificationMethodDataAppriseConverter().convert(AppriseNotificationMethodDataRecord(url))

    @Test
    fun `a url without a query has no extras`() {
        assertThat(convert("tgram://123:abc/456")).isEqualTo(
            NotificationMethodDataAppriseDto("tgram://123:abc/456", emptyMap()),
        )
    }

    @Test
    fun `keeps every query value as it was entered`() {
        assertThat(convert("ntfys://host/topic?priority=high&token=abc==&tags=&plain")).isEqualTo(
            NotificationMethodDataAppriseDto(
                "ntfys://host/topic",
                mapOf("priority" to "high", "token" to "abc==", "tags" to "", "plain" to ""),
            ),
        )
    }

    @ParameterizedTest
    @ValueSource(
        strings = [
            "tgram://123456789:abcdefg_hijklmnop/-1001234567890",
            "ntfys://host/topic",
            "matrixs://user:pass@host/#room",
            "workflows://host/id/signature",
            "https://discord.com/api/webhooks/1/abc",
            "46elks://user:password@host/15551234567",
            "syslog://",
        ],
    )
    fun `accepts the schemes of Apprise`(url: String) {
        assertThat(url).matches(Database.APPRISE_URL_REGEX)
    }

    @ParameterizedTest
    @ValueSource(strings = ["", "host/topic", "://host", "+abc://host", "json:/host", "json://host/a path"])
    fun `rejects everything else`(url: String) {
        assertThat(url).doesNotMatch(Database.APPRISE_URL_REGEX)
    }
}
