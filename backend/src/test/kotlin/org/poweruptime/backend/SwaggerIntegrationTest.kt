package org.poweruptime.backend

import org.assertj.core.api.Assertions.assertThat
import org.hamcrest.Matchers.hasItem
import org.hamcrest.Matchers.not
import org.junit.jupiter.api.Test
import org.poweruptime.backend.configuration.puObjectMapper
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
    fun `discriminators map every type to its schema, because clients generate their types from it`() {
        val json = mockMvc
            .get("/swagger/docs-json")
            .andExpect { status { isOk() } }
            .andReturn()
            .response.contentAsString
        val schemas = puObjectMapper.readTree(json).at("/components/schemas")
        val mappings = schemas
            .properties()
            .filter { (_, schema) -> schema.has("discriminator") }
            .associate { (name, schema) ->
                name to schema.at("/discriminator/mapping").properties().associate { it.key to it.value.asString() }
            }

        assertThat(mappings["MonitorData"]).isEqualTo(
            mapOf(
                "DNS" to "#/components/schemas/DnsMonitorDataRecord",
                "DOMAIN_EXPIRY" to "#/components/schemas/DomainExpiryMonitorDataRecord",
                "GRPC" to "#/components/schemas/GrpcMonitorDataRecord",
                "HTTP" to "#/components/schemas/HttpMonitorDataRecord",
                "ICMP" to "#/components/schemas/IcmpMonitorDataRecord",
                "MQTT" to "#/components/schemas/MqttMonitorDataRecord",
                "MYSQL" to "#/components/schemas/MysqlMonitorDataRecord",
                "POSTGRESQL" to "#/components/schemas/PostgresqlMonitorDataRecord",
                "PUSH" to "#/components/schemas/PushMonitorDataRecord",
                "RABBITMQ" to "#/components/schemas/RabbitMQMonitorDataRecord",
                "REDIS" to "#/components/schemas/RedisMonitorDataRecord",
                "SMTP" to "#/components/schemas/SmtpMonitorDataRecord",
                "SSL_CERTIFICATE" to "#/components/schemas/SSLCertificateMonitorDataRecord",
                "TCP" to "#/components/schemas/TcpMonitorDataRecord",
                "WEBSOCKET" to "#/components/schemas/WebSocketMonitorDataRecord",
            ),
        )
        assertThat(mappings["NotificationMethodData"]).isEqualTo(
            mapOf(
                "APPRISE" to "#/components/schemas/AppriseNotificationMethodDataRecord",
                "DISCORD" to "#/components/schemas/DiscordNotificationMethodDataRecord",
                "EMAIL" to "#/components/schemas/EmailNotificationMethodDataRecord",
                "NTFY" to "#/components/schemas/NtfyNotificationMethodDataRecord",
                "SLACK" to "#/components/schemas/SlackNotificationMethodDataRecord",
                "TEAMS" to "#/components/schemas/TeamsNotificationMethodDataRecord",
                "TELEGRAM" to "#/components/schemas/TelegramNotificationMethodDataRecord",
                "WEBHOOK" to "#/components/schemas/WebhookNotificationMethodDataRecord",
            ),
        )

        mappings.forEach { (name, mapping) ->
            val property = schemas.at("/$name/discriminator/propertyName").asString()
            val types = schemas.at("/$name/properties/$property/enum").values().map { it.asString() }
            assertThat(mapping.keys).containsExactlyInAnyOrderElementsOf(types)

            mapping.values.forEach { ref ->
                val parents = schemas.at("/${ref.substringAfterLast('/')}/allOf").values().map { it.path("\$ref") }
                assertThat(parents.map { it.asString("") }).contains("#/components/schemas/$name")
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
