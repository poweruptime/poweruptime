package org.poweruptime.backend.core

import org.jetbrains.exposed.v1.jdbc.transactions.TransactionManager
import org.jetbrains.exposed.v1.spring.transaction.SpringTransactionManager
import org.junit.jupiter.api.BeforeEach
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.test.annotation.DirtiesContext
import org.springframework.test.context.DynamicPropertyRegistry
import org.springframework.test.context.DynamicPropertySource
import org.springframework.transaction.support.TransactionTemplate
import org.testcontainers.containers.PostgreSQLContainer
import org.testcontainers.containers.RabbitMQContainer
import org.testcontainers.junit.jupiter.Container
import org.testcontainers.junit.jupiter.Testcontainers
import org.testcontainers.lifecycle.Startables

/**
 * Context and Containers will be reused until one test class in between which inherits from [BaseTest].
 * In this case the context gets "dirtied" and the reusing functionality needs to be recreated as well
 */
@Suppress("UtilityClassWithPublicConstructor", "AbstractClassCanBeInterface")
@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
)
@AutoConfigureMockMvc
@Testcontainers
abstract class BaseTestWithReusingContainers {
    @Autowired
    private lateinit var transactionManager: SpringTransactionManager

    /**
     * `transaction {}` uses one database for the whole JVM, `@Transactional` the one of its own context.
     * With more than one cached context, both would otherwise run in different transactions.
     */
    @BeforeEach
    fun useDatabaseOfThisContext() {
        TransactionTemplate(transactionManager).executeWithoutResult {
            TransactionManager.defaultDatabase = TransactionManager.current().db
        }
    }

    companion object {
        @JvmStatic
        private val postgresDBContainer = PostgreSQLContainer("postgres:18.6-bookworm") // renovate
            .withReuse(true)

        @JvmStatic
        private val rabbitMQContainer = RabbitMQContainer("rabbitmq:4.4.0-management") // renovate
            .withReuse(true)

        @DynamicPropertySource
        @JvmStatic
        fun registerDynamicProperties(registry: DynamicPropertyRegistry) {
            Startables.deepStart(postgresDBContainer, rabbitMQContainer).join()

            registry.add("spring.datasource.url", postgresDBContainer::getJdbcUrl)
            registry.add("spring.datasource.username", postgresDBContainer::getUsername)
            registry.add("spring.datasource.password", postgresDBContainer::getUsername)

            registry.add("spring.rabbitmq.host", rabbitMQContainer::getHost)
            registry.add("spring.rabbitmq.port", rabbitMQContainer::getFirstMappedPort)
            registry.add("spring.rabbitmq.username", rabbitMQContainer::getAdminUsername)
            registry.add("spring.rabbitmq.password", rabbitMQContainer::getAdminPassword)
        }
    }
}

@Suppress("AbstractClassCanBeInterface")
@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
)
@AutoConfigureMockMvc
@Testcontainers
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
abstract class BaseTest protected constructor() {
    companion object {
        @Container
        @JvmStatic
        private val postgresDBContainer = PostgreSQLContainer("postgres:18.6-bookworm") // renovate

        @Container
        @JvmStatic
        private val rabbitMQContainer = RabbitMQContainer("rabbitmq:4.4.0-management") // renovate

        @DynamicPropertySource
        @JvmStatic
        fun registerDynamicProperties(registry: DynamicPropertyRegistry) {
            registry.add("spring.datasource.url", postgresDBContainer::getJdbcUrl)
            registry.add("spring.datasource.username", postgresDBContainer::getUsername)
            registry.add("spring.datasource.password", postgresDBContainer::getUsername)

            registry.add("spring.rabbitmq.host", rabbitMQContainer::getHost)
            registry.add("spring.rabbitmq.port", rabbitMQContainer::getFirstMappedPort)
            registry.add("spring.rabbitmq.username", rabbitMQContainer::getAdminUsername)
            registry.add("spring.rabbitmq.password", rabbitMQContainer::getAdminPassword)
        }
    }
}
