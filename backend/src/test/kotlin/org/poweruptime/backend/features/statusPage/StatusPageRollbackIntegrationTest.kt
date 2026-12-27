package org.poweruptime.backend.features.statusPage

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ClearInitDatabase
import org.poweruptime.backend.core.exceptions.NotFoundException
import org.poweruptime.backend.features.statusPage.dto.CreateStatusPageDto
import org.poweruptime.backend.features.statusPage.dto.StatusPageGroupDto
import org.poweruptime.backend.features.statusPage.service.StatusPageService
import org.springframework.beans.factory.annotation.Autowired

class StatusPageRollbackIntegrationTest(@Autowired private val statusPageService: StatusPageService) :
    BaseTestWithReusingContainers() {
    @Test
    @ClearInitDatabase
    fun `test an error halfway through saves nothing`() {
        assertThrows<NotFoundException> {
            statusPageService.create(
                CreateStatusPageDto(
                    teamId = "Ew1uauhgwaMR",
                    name = "Half a status page",
                    slug = "half-a-status-page",
                    groups = listOf(
                        StatusPageGroupDto(name = "Group", description = null, monitorIds = listOf("unknown")),
                    ),
                    description = null,
                    footer = null,
                    imageId = null,
                    domainNames = emptySet(),
                ),
            )
        }

        assertThat(statusPageService.findBySlug("half-a-status-page")).isNull()
    }
}
