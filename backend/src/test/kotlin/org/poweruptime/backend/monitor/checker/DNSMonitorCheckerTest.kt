package org.poweruptime.backend.monitor.checker

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.features.monitor.checkers.dns.DnsMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.dns.DnsMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.dns.DnsMonitorDataType
import org.poweruptime.backend.features.monitor.model.MonitorType
import org.xbill.DNS.DClass
import org.xbill.DNS.Flags
import org.xbill.DNS.Message
import org.xbill.DNS.Name
import org.xbill.DNS.Record
import org.xbill.DNS.Section
import org.xbill.DNS.Type
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import kotlin.concurrent.thread

class DNSMonitorCheckerTest {
    private val dnsMonitorChecker = DnsMonitorChecker()

    @Test
    fun `test if simple A record works`(): Unit = dnsMonitorChecker
        .execute(
            ModelFactory.getTestMonitor(MonitorType.DNS),
            DnsMonitorDataRecord(
                host = "playground.dafnik.me",
                server = "8.8.8.8",
                port = 53,
                type = DnsMonitorDataType.A,
                matches = null,
            ),
        ).let {
            assertThat(it.isUp).isTrue()
            assertThat(it.title).isEqualTo("DNS record(s) found")
        }

    @Test
    fun `test if simple CNAME record works`(): Unit = dnsMonitorChecker
        .execute(
            ModelFactory.getTestMonitor(MonitorType.DNS),
            DnsMonitorDataRecord(
                host = "playground.dafnik.me",
                server = "8.8.8.8",
                port = 53,
                type = DnsMonitorDataType.CNAME,
                matches = null,
            ),
        ).let {
            assertThat(it.isUp).isTrue()
            assertThat(it.title).isEqualTo("DNS record(s) found")
        }

    @Test
    fun `test if fails simple CNAME record works`(): Unit = dnsMonitorChecker
        .execute(
            ModelFactory.getTestMonitor(MonitorType.DNS),
            DnsMonitorDataRecord(
                host = "playground_not_exisiting.dafnik.me",
                server = "8.8.8.8",
                port = 53,
                type = DnsMonitorDataType.CNAME,
                matches = null,
            ),
        ).let {
            assertThat(it.isUp).isFalse()
            assertThat(it.title).isEqualTo("DNS record(s) not found")
        }

    @Test
    fun `test not existing DNS server`(): Unit = dnsMonitorChecker
        .execute(
            ModelFactory.getTestMonitor(MonitorType.DNS),
            DnsMonitorDataRecord(
                host = "playground.dafnik.me",
                server = "223.545.122.123",
                port = 53,
                type = DnsMonitorDataType.CNAME,
                matches = null,
            ),
        ).let {
            assertThat(it.title).isEqualTo("DNS server unreachable")
            assertThat(it.isUp).isFalse()
        }

    @Test
    fun `test if A records work`(): Unit = dnsMonitorChecker
        .execute(
            ModelFactory.getTestMonitor(MonitorType.DNS),
            DnsMonitorDataRecord(
                host = "playground.dafnik.me",
                server = "8.8.8.8",
                port = 53,
                type = DnsMonitorDataType.A,
                matches = listOf("77.42.19.129"),
            ),
        ).let {
            assertThat(it.isUp).isTrue()
            assertThat(it.title).isEqualTo("DNS record(s) found")
        }

    @Test
    fun `test if CNAME records work`(): Unit = dnsMonitorChecker
        .execute(
            ModelFactory.getTestMonitor(MonitorType.DNS),
            DnsMonitorDataRecord(
                host = "playground.dafnik.me",
                server = "8.8.8.8",
                port = 53,
                type = DnsMonitorDataType.CNAME,
                matches = listOf("dfx-common.pages.dafnik.dev."),
            ),
        ).let {
            assertThat(it.isUp).isTrue()
            assertThat(it.title).isEqualTo("DNS record(s) found")
        }

    @Test
    fun `test if fail A records`(): Unit = dnsMonitorChecker
        .execute(
            ModelFactory.getTestMonitor(MonitorType.DNS),
            DnsMonitorDataRecord(
                host = "playground.dafnik.me",
                server = "8.8.8.8",
                port = 53,
                type = DnsMonitorDataType.A,
                matches = listOf("1.2.3.4"),
            ),
        ).let {
            assertThat(it.isUp).isFalse()
            assertThat(it.title).isEqualTo("DNS record(s) not corresponding with specified matches")
        }

    @Test
    fun `test if fail CNAME records`(): Unit = dnsMonitorChecker
        .execute(
            ModelFactory.getTestMonitor(MonitorType.DNS),
            DnsMonitorDataRecord(
                host = "playground.dafnik.me",
                server = "8.8.8.8",
                port = 53,
                type = DnsMonitorDataType.CNAME,
                matches = listOf("something.github.io."),
            ),
        ).let {
            assertThat(it.isUp).isFalse()
            assertThat(it.title).isEqualTo("DNS record(s) not corresponding with specified matches")
        }

    @Test
    fun `test if fail CNAME records with working and not working`(): Unit = dnsMonitorChecker
        .execute(
            ModelFactory.getTestMonitor(MonitorType.DNS),
            DnsMonitorDataRecord(
                host = "playground.dafnik.me",
                server = "8.8.8.8",
                port = 53,
                type = DnsMonitorDataType.CNAME,
                matches = listOf(
                    "dfx-common.pages.dafnik.dev.",
                    "something.github.io.",
                ),
            ),
        ).let {
            assertThat(it.isUp).isFalse()
            assertThat(it.title).isEqualTo("DNS record(s) not corresponding with specified matches")
        }

    @Test
    fun `test if the configured port is used`(): Unit = withDnsServer("example.com. 60 IN A 192.0.2.1") { port ->
        dnsMonitorChecker
            .execute(
                ModelFactory.getTestMonitor(MonitorType.DNS),
                DnsMonitorDataRecord(
                    host = "example.com",
                    server = "127.0.0.1",
                    port = port,
                    type = DnsMonitorDataType.A,
                    matches = listOf("192.0.2.1"),
                ),
            ).let {
                assertThat(it.isUp).isTrue()
            }
    }

    @Test
    fun `test if SOA record works`() {
        val soa = "ns.example.com. admin.example.com. 1 7200 3600 1209600 300"

        withDnsServer("example.com. 60 IN SOA $soa") { port ->
            dnsMonitorChecker
                .execute(
                    ModelFactory.getTestMonitor(MonitorType.DNS),
                    DnsMonitorDataRecord(
                        host = "example.com",
                        server = "127.0.0.1",
                        port = port,
                        type = DnsMonitorDataType.SOA,
                        matches = listOf(soa),
                    ),
                ).let {
                    assertThat(it.isUp).isTrue()
                }
        }
    }

    /** Answers one query with [record], but only if its type was asked for */
    private fun withDnsServer(record: String, block: (port: Int) -> Unit) {
        val (name, ttl, _, type, data) = record.split(" ", limit = 5)
        val answer = Record.fromString(
            Name.fromString(name),
            Type.value(type),
            DClass.IN,
            ttl.toLong(),
            data,
            Name.root,
        )

        DatagramSocket(0, InetAddress.getLoopbackAddress()).use { socket ->
            val server = thread(isDaemon = true) {
                runCatching {
                    val packet = DatagramPacket(ByteArray(512), 512)
                    socket.receive(packet)
                    val query = Message(packet.data.copyOf(packet.length))
                    val response = Message(query.header.id).apply {
                        header.setFlag(Flags.QR.toInt())
                        addRecord(query.question, Section.QUESTION)
                        if (query.question.type == answer.type) addRecord(answer, Section.ANSWER)
                    }.toWire()
                    socket.send(DatagramPacket(response, response.size, packet.socketAddress))
                }
            }
            block(socket.localPort)
            server.join(1000)
        }
    }
}
