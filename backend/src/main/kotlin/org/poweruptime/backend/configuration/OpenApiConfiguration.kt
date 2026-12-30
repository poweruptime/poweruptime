package org.poweruptime.backend.configuration

import com.fasterxml.jackson.annotation.JsonSubTypes
import io.swagger.v3.core.converter.ModelConverterContext
import io.swagger.v3.core.jackson.ModelResolver
import io.swagger.v3.core.util.RefUtils
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType
import io.swagger.v3.oas.annotations.security.SecurityScheme
import io.swagger.v3.oas.models.OpenAPI
import io.swagger.v3.oas.models.info.Contact
import io.swagger.v3.oas.models.info.Info
import io.swagger.v3.oas.models.media.Discriminator
import io.swagger.v3.oas.models.servers.Server
import org.springframework.boot.info.BuildProperties
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import tools.jackson.databind.JavaType
import tools.jackson.databind.ObjectMapper

@Configuration
@SecurityScheme(
    name = BEARER_AUTH,
    type = SecuritySchemeType.HTTP,
    bearerFormat = "JWT or API token",
    description = "Access token from the login, or an API token that starts with pu_",
    scheme = "bearer",
)
class OpenApiConfiguration(private val buildProperties: BuildProperties) {
    @Bean
    fun defineOpenApi(): OpenAPI = OpenAPI()
        .info(
            Info().apply {
                title = "poweruptime API"
                version = buildProperties.version
                description = ""
                contact = Contact().apply {
                    name = "poweruptime"
                    url = "https://poweruptime.org"
                }
            },
        ).servers(
            listOf(
                Server().apply {
                    url = "http://localhost:8080/api"
                    description = "Development"
                },
            ),
        )

    // Swagger respects jackson object mapper.
    @Bean
    fun modelResolver(): ModelResolver = JsonSubTypesModelResolver(puObjectMapper)
}

/**
 * Swagger only takes the discriminator property from the Jackson annotations, not its values. Without a mapping,
 * clients have to assume that the value is the schema name, e.g. `PingMonitorDataRecord` instead of `PING`.
 */
private class JsonSubTypesModelResolver(objectMapper: ObjectMapper) : ModelResolver(objectMapper) {
    override fun resolveDiscriminator(type: JavaType, context: ModelConverterContext): Discriminator? {
        val discriminator = super.resolveDiscriminator(type, context) ?: return null

        type.rawClass.getDeclaredAnnotation(JsonSubTypes::class.java)?.value?.forEach { subType ->
            val schemaName = _typeName(_mapper.constructType(subType.value.java))
            check(subType.name.isNotBlank()) { "$schemaName needs a name in @JsonSubTypes of ${type.rawClass.name}" }
            discriminator.mapping(subType.name, RefUtils.constructRef(schemaName))
        }

        return discriminator
    }
}

const val BEARER_AUTH = "bearerAuth"
