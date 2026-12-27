package org.poweruptime.backend.configuration

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.ValueSource
import org.poweruptime.backend.core.utils.Config
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.env.YamlPropertySourceLoader
import org.springframework.boot.test.context.runner.ApplicationContextRunner
import org.springframework.core.io.ClassPathResource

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
