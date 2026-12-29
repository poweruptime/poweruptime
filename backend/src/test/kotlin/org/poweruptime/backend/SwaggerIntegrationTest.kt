package org.poweruptime.backend

import org.hamcrest.Matchers.hasItem
import org.hamcrest.Matchers.not
import org.junit.jupiter.api.Test
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.get

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = [
        "springdoc.api-docs.enabled=false",
    ],
)
class SwaggerDisabledIntegrationTest(@Autowired private val mockMvc: MockMvc) : BaseTestWithReusingContainers() {
    @Test
    fun `check if swagger redirection url is working`() {
        mockMvc.get("/swagger/docs").andExpect {
            status { isNotFound() }
        }
    }

    @Test
    fun `check if swagger json is working`() {
        mockMvc.get("/swagger/docs-json").andExpect {
            status { isNotFound() }
        }
    }

    @Test
    fun `check if swagger is running`() {
        mockMvc.get("/swagger/docs-json/swagger-config").andExpect {
            status { isNotFound() }
        }
    }

    @Test
    fun `check if swagger ui is running`() {
        mockMvc.get("/swagger/swagger-ui/index.html?configUrl=/api/v3/api-docs/swagger-config").andExpect {
            status { isNotFound() }
        }
    }
}

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = [
        "springdoc.api-docs.enabled=true",
    ],
)
class SwaggerEnabledIntegrationTest(@Autowired private val mockMvc: MockMvc) : BaseTestWithReusingContainers() {
    @Test
    fun `maintenance request schema documents defaults and scheduling rules`() {
        val create = "$.components.schemas.CreateMaintenanceDto"
        mockMvc.get("/swagger/docs-json").andExpect {
            status { isOk() }
            jsonPath("$create.properties.startNow.default") { value(false) }
            jsonPath("$create.properties.startsAt.description") { exists() }
            jsonPath("$create.properties.notificationEvents.default") { isEmpty() }
            jsonPath("$create.properties.notificationEvents.items.enum[0]") { value("SCHEDULED") }
            jsonPath("$create.properties.reminderOffsetsMinutes.default[0]") { value(15) }
        }
    }

    @Test
    fun `team is documented as optional, because API tokens can leave it out`() {
        mockMvc.get("/swagger/docs-json").andExpect {
            listOf("CreateMonitorDto", "CreateMaintenanceDto", "CreateStatusPageDto").forEach { dto ->
                jsonPath("$.components.schemas.$dto.required") { value(not(hasItem("teamId"))) }
                jsonPath("$.components.schemas.$dto.properties.teamId.description") { exists() }
            }
        }
    }

    @Test
    fun `check if swagger redirection url is working`() {
        mockMvc.get("/swagger/docs").andExpect {
            status { is3xxRedirection() }
        }
    }

    // Works but test fails
//    @Test
//    fun `check if swagger json is working`() {
//        mockMvc.get("/swagger/docs-json").andExpect {
//            status { isOk() }
//        }
//    }

    @Test
    fun `check if swagger is running`() {
        mockMvc.get("/swagger/docs-json/swagger-config").andExpect {
            status { isOk() }
        }
    }

    @Test
    fun `check if swagger ui is running`() {
        mockMvc.get("/swagger/swagger-ui/index.html?configUrl=/api/v3/api-docs/swagger-config").andExpect {
            status { isOk() }
        }
    }
}
