package org.poweruptime.backend.configuration

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.ValueSource
import org.poweruptime.backend.core.utils.Config
import org.poweruptime.backend.features.authentication.service.OAuth2ClientRegistrationService
import org.poweruptime.backend.features.info.InfoService
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.env.YamlPropertySourceLoader
import org.springframework.boot.info.BuildProperties
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer
import org.springframework.boot.test.context.runner.ApplicationContextRunner
import org.springframework.core.io.ClassPathResource
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository
import java.util.Properties

class ApplicationConfigurationUnitTests {
    @ParameterizedTest
    @ValueSource(strings = ["container", "local", "seed"])
    fun `every profile has the settings of the connection pool`(profile: String) {
        val properties = YamlPropertySourceLoader()
            .load(profile, ClassPathResource("config/application-$profile.yaml"))
            .single()

        listOf(Config.DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE, Config.DATASOURCE_HIKARI_MINIMUM_IDLE).forEach {
            assertThat(properties.getProperty(it.removeSurrounding("\${", "}"))).describedAs(it).isNotNull()
        }
    }

    @Test
    fun `an empty mail port falls back to the default`() {
        assertThat(mailPort("")).isEqualTo(587)
    }

    @Test
    fun `a mail port is used`() {
        assertThat(mailPort("465")).isEqualTo(465)
    }

    @Test
    fun `the instance settings show the mail port which is used`() {
        ApplicationContextRunner()
            .withInitializer(ConfigDataApplicationContextInitializer())
            .withPropertyValues("spring.mail.port=")
            .withBean(BuildProperties::class.java, { buildProperties })
            .withBean(
                OAuth2ClientRegistrationService::class.java,
                { OAuth2ClientRegistrationService(ClientRegistrationRepository { null }) },
            )
            .withBean(InfoService::class.java)
            .run { assertThat(it.getBean(InfoService::class.java).mailPort).isEqualTo("587") }
    }

    private val buildProperties = BuildProperties(
        Properties().apply {
            setProperty("version", "99.99.99")
            setProperty("time", "0")
        },
    )

    private fun mailPort(value: String): Int {
        var port = 0
        ApplicationContextRunner()
            .withPropertyValues("spring.mail.port=$value")
            .withBean(MailPort::class.java)
            .run { port = it.getBean(MailPort::class.java).port }
        return port
    }

    class MailPort(@Value(Config.MAIL_PORT) val port: Int)
}
