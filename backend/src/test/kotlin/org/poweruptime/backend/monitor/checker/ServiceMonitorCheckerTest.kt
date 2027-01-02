package org.poweruptime.backend.monitor.checker

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.BeforeAll
import org.junit.jupiter.api.Test
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.core.withTestServer
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorChecker
import org.poweruptime.backend.features.monitor.checkers.mqtt.MqttMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.mqtt.MqttMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.rabbitmq.RabbitMQMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.rabbitmq.RabbitMQMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.redis.RedisMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.redis.RedisMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.sql.MysqlMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.sql.MysqlMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.sql.PostgresqlMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.sql.PostgresqlMonitorDataRecord
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.testcontainers.containers.GenericContainer
import org.testcontainers.containers.PostgreSQLContainer
import org.testcontainers.containers.RabbitMQContainer
import org.testcontainers.containers.wait.strategy.Wait
import org.testcontainers.lifecycle.Startables

/** Databases and message brokers, against the real ones */
class ServiceMonitorCheckerTest {
    private fun CheckResultDto.expectUp() = assertThat(isUp).describedAs("$title: $message").isTrue()

    private fun CheckResultDto.expectError(title: String) {
        assertThat(isUp).isFalse()
        assertThat(this.title).describedAs(message).isEqualTo(title)
    }

    private fun MonitorChecker.check(data: MonitorData) = execute(ModelFactory.getTestMonitor(type), data)

    @Test
    fun postgresql() {
        val checker = PostgresqlMonitorChecker()
        val data = PostgresqlMonitorDataRecord(
            host = postgresql.host,
            port = postgresql.getMappedPort(5432),
            database = "test",
            username = "test",
            password = "test",
        )
        checker.check(data).expectUp()
        checker.check(data.copy(query = "SELECT count(*) FROM pg_tables")).expectUp()
        checker.check(data.copy(password = "wrong")).expectError("Sign-in failed")
        checker.check(data.copy(query = "SELECT * FROM missing")).expectError("Query failed")
        checker.check(data.copy(query = "CREATE TABLE a (id int)")).expectError("Query failed")
        checker.check(data.copy(query = "SELECT pg_sleep(20)")).let { assertThat(it.pingMs).isBetween(3000, 7000) }
        checker.check(data.copy(database = "missing")).let { assertThat(it.isUp).isFalse() }
        // The container has no certificate
        checker.check(data.copy(tls = true)).let { assertThat(it.isUp).isFalse() }
        checker.check(data.copy(port = closedPort())).expectError("Connection error")
    }

    @Test
    fun mysql() {
        val checker = MysqlMonitorChecker()
        val data = MysqlMonitorDataRecord(
            host = mysql.host,
            port = mysql.getMappedPort(3306),
            database = "test",
            username = "test",
            password = "secret",
        )
        checker.check(data).expectUp()
        checker.check(data.copy(database = null)).expectUp()
        checker.check(data.copy(password = "wrong")).expectError("Sign-in failed")
        checker.check(data.copy(query = "SELECT * FROM missing")).expectError("Query failed")
        checker.check(data.copy(query = "CREATE TABLE a (id int)")).expectError("Query failed")
        // MySQL creates a certificate that nobody trusts
        checker.check(data.copy(tls = true, ignoreTLS = true)).expectUp()
        checker.check(data.copy(tls = true)).let { assertThat(it.isUp).isFalse() }
        checker.check(data.copy(port = closedPort())).expectError("Connection error")
    }

    @Test
    fun redis() {
        val checker = RedisMonitorChecker()
        val data = RedisMonitorDataRecord(redis.host, redis.getMappedPort(6379), password = "sécret")
        checker.check(data).expectUp()
        checker.check(data.copy(username = "default")).expectUp()
        checker.check(data.copy(password = "wrong")).expectError("Sign-in failed")
        checker.check(data.copy(password = null)).expectError("Sign-in required")
        checker.check(data.copy(port = closedPort())).expectError("Connection error")
    }

    @Test
    fun rabbitmq() {
        val checker = RabbitMQMonitorChecker()
        val data = RabbitMQMonitorDataRecord(
            host = rabbitmq.host,
            port = rabbitmq.amqpPort,
            virtualHost = "/",
            username = rabbitmq.adminUsername,
            password = rabbitmq.adminPassword,
        )
        checker.check(data).expectUp()
        checker.check(data.copy(password = "wrong")).expectError("Sign-in failed")
        checker.check(data.copy(virtualHost = "missing")).expectError("Connection refused")
        checker.check(data.copy(port = closedPort())).expectError("Connection error")
    }

    @Test
    fun mqtt() {
        val checker = MqttMonitorChecker()
        val data = MqttMonitorDataRecord(mosquitto.host, mosquitto.getMappedPort(1883))
        checker.check(data).expectUp()
        // Longer than 127 bytes, which needs two bytes for the length
        checker.check(data.copy(username = "user", password = "p".repeat(200))).expectUp()
        checker.check(data.copy(port = closedPort())).expectError("Connection error")

        fun answerWith(vararg bytes: Byte) = withTestServer({
            it.getInputStream().read()
            it.getOutputStream().write(bytes)
            it.getOutputStream().flush()
            // Closing it with unread data would discard the answer
            it.getInputStream().readAllBytes()
        }) { port -> checker.check(data.copy(host = "127.0.0.1", port = port)) }
        answerWith(0x20, 2, 0, 5).expectError("Sign-in failed")
        answerWith(0x20, 2, 0, 3).expectError("Connection refused")
        answerWith(*"HTTP".toByteArray()).expectError("No MQTT broker")
        answerWith(0x20, 9, 0, 0).expectError("No MQTT broker")
        answerWith(0x20, 2, 1, 0).expectError("No MQTT broker")
    }

    private fun closedPort() = withTestServer({}) { it }

    companion object {
        private val postgresql = PostgreSQLContainer("postgres:18.6-bookworm") // renovate
        private val rabbitmq = RabbitMQContainer("rabbitmq:4.4.0-management") // renovate
        private val mysql: GenericContainer<*> = GenericContainer("mysql:9")
            .withEnv(mapOf("MYSQL_ROOT_PASSWORD" to "root", "MYSQL_USER" to "test", "MYSQL_PASSWORD" to "secret"))
            .withEnv("MYSQL_DATABASE", "test")
            .withExposedPorts(3306)
            // The first start only creates the users and doesn't listen to the port
            .waitingFor(Wait.forLogMessage(".*ready for connections.*port: 3306.*", 1))
        private val redis: GenericContainer<*> = GenericContainer("redis:8-alpine")
            .withCommand("redis-server", "--requirepass", "sécret")
            .withExposedPorts(6379)
        private val mosquitto: GenericContainer<*> = GenericContainer("eclipse-mosquitto:2")
            .withCommand("mosquitto", "-c", "/mosquitto-no-auth.conf")
            .withExposedPorts(1883)
        private val containers = listOf(postgresql, rabbitmq, mysql, redis, mosquitto)

        @BeforeAll
        @JvmStatic
        fun start() {
            // Docker sometimes reports the ports too late if many containers start at once
            containers.forEach { it.withStartupAttempts(3) }
            Startables.deepStart(containers).join()
        }

        @AfterAll
        @JvmStatic
        fun stop() = containers.forEach { it.stop() }
    }
}
