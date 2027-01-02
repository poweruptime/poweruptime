package org.poweruptime.backend.monitor.checker

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.features.monitor.checkers.tcp.TcpMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.tcp.TcpMonitorDataRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import java.net.InetAddress
import java.net.ServerSocket
import java.time.Duration
import java.time.Instant

class TcpMonitorCheckerTest {
    private val tcpMonitorChecker = TcpMonitorChecker()

    @Test
    fun `test if simple works`(): Unit = tcpMonitorChecker
        .execute(
            ModelFactory.getTestMonitor(MonitorType.TCP),
            TcpMonitorDataRecord(
                host = "8.8.8.8",
                port = 53,
            ),
        ).let {
            assertThat(it.isUp).isTrue()
            assertThat(it.title).isEqualTo("Port is open")
        }

    @Test
    fun `test if simple and timeout works`() {
        val now = Instant.now()
        tcpMonitorChecker
            .execute(
                ModelFactory.getTestMonitor(MonitorType.TCP),
                TcpMonitorDataRecord(
                    host = "8.8.8.8",
                    port = 1234,
                ),
            ).let {
                assertThat(it.isUp).isFalse()
                assertThat(it.title).isEqualTo("Could not connect to port")
            }

        assertThat(Duration.between(now, Instant.now()).seconds).isLessThan(5)
    }

    @Test
    fun `test if not existing fails`(): Unit = tcpMonitorChecker
        .execute(
            ModelFactory.getTestMonitor(MonitorType.TCP),
            TcpMonitorDataRecord(
                host = "10.0.30.123",
                port = 80,
            ),
        ).let {
            assertThat(it.isUp).isFalse()
            assertThat(it.title).isEqualTo("Could not connect to port")
        }

    @Test
    fun `test if host names and IPv6 addresses work`() {
        for (host in listOf("localhost", "127.0.0.1", "::1")) {
            ServerSocket(0, 1, InetAddress.getByName(host)).use { server ->
                val result = tcpMonitorChecker.execute(
                    ModelFactory.getTestMonitor(MonitorType.TCP),
                    TcpMonitorDataRecord(host = host, port = server.localPort),
                )
                assertThat(result.isUp).describedAs(host).isTrue()
            }
        }
    }

    @Test
    fun `test if unknown host fails`(): Unit = tcpMonitorChecker
        .execute(
            ModelFactory.getTestMonitor(MonitorType.TCP),
            TcpMonitorDataRecord(host = "not-existing.invalid", port = 80),
        ).let {
            assertThat(it.isUp).isFalse()
            assertThat(it.title).isEqualTo("Host not found")
        }

    @Test
    fun `test which hosts are valid`() {
        val regex = Database.HOST_REGEX.toRegex()
        val valid = listOf("1.1.1.1", "::1", "2001:db8::1", "::ffff:1.2.3.4") +
            listOf("db", "my_db-1", "Example.com", "a.b.")
        val invalid =
            listOf("", "256.1.1.1", "1.2.3", "1234", "-a.com", "a..b", "a b", "http://a.com", "a.com:80", "a/b")
        assertThat(valid).allMatch { regex.matches(it) }
        assertThat(invalid).noneMatch { regex.matches(it) }
    }
}
