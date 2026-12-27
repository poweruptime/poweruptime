package org.poweruptime.backend.features.info.versionChecker.service

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.mockito.Mockito
import org.poweruptime.backend.amqp.RabbitMQService
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ClearInitDatabase
import org.poweruptime.backend.features.info.InfoService
import org.poweruptime.backend.features.info.instanceSetting.InstanceSettingService
import org.poweruptime.backend.features.info.versionChecker.dto.VersionCheckResponse
import org.poweruptime.backend.features.mail.EmailDto
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.test.context.bean.override.mockito.MockitoBean

class VersionCheckerIntegrationTest(
    @Autowired private val versionChecker: VersionChecker,
    @Autowired private val infoService: InfoService,
    @Autowired private val instanceSettingService: InstanceSettingService,
) : BaseTestWithReusingContainers() {
    @MockitoBean
    lateinit var gitHubVersionService: GitHubVersionService

    @MockitoBean
    lateinit var rabbitMQService: RabbitMQService

    @Test
    @ClearInitDatabase
    fun `admins get one message per new version`() {
        instanceSettingService.setVersionCheckEnabled(true)
        instanceSettingService.setVersionCheckAdminMailEnabled(true)
        Mockito
            .`when`(gitHubVersionService.fetchLatestVersion(infoService.version))
            .thenReturn(VersionCheckResponse(version = "999.0.0", date = "2026-01-01"))

        versionChecker.checkAndSendNewVersionMail()
        versionChecker.checkAndSendNewVersionMail()

        val queued = Mockito.mockingDetails(rabbitMQService).invocations.map { it.arguments[0] as EmailDto }
        assertThat(queued).hasSize(1)
        assertThat(queued.single().to).containsExactly("admin@admin.org")
    }
}
