package org.poweruptime.backend.monitor.checker

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.features.monitor.checkers.icmp.IcmpMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.icmp.IcmpMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.icmp.checksum
import org.poweruptime.backend.features.monitor.checkers.icmp.echoRequest
import org.poweruptime.backend.features.monitor.checkers.icmp.isReply
import org.poweruptime.backend.features.monitor.model.MonitorType

class IcmpMonitorCheckerTest {
    private fun check(host: String) = IcmpMonitorChecker()
        .execute(ModelFactory.getTestMonitor(MonitorType.ICMP), IcmpMonitorDataRecord(host))

    @Test
    fun `test if IPv4, IPv6 and host names work`() {
        for (host in listOf("127.0.0.1", "::1", "localhost")) {
            check(host).let {
                assertThat(it.isUp).describedAs("$host: ${it.title} ${it.message}").isTrue()
                assertThat(it.title).isEqualTo("Ping successful")
                assertThat(it.pingMs).isLessThan(1000)
            }
        }
    }

    @Test
    fun `test if no reply fails`() {
        // Reserved for documentation, so it never answers
        assertThat(check("192.0.2.1").isUp).isFalse()
    }

    @Test
    fun `test if unknown host fails`() {
        assertThat(check("not-existing.invalid").title).isEqualTo("Host not found")
    }

    @Test
    fun `checksum of a packet with its checksum is zero`() {
        val packet = echoRequest(byteArrayOf(1, 2, 3, 4, -1, -2), isIPv6 = false)
        assertThat(packet[0]).isEqualTo(8)
        assertThat(checksum(packet)).isZero()
        // The example of RFC 1071
        val example = byteArrayOf(
            0x00,
            0x01,
            0xf2.toByte(),
            0x03,
            0xf4.toByte(),
            0xf5.toByte(),
            0xf6.toByte(),
            0xf7.toByte(),
        )
        assertThat(checksum(example)).isEqualTo(0xddf2.inv().toShort())
    }

    @Test
    fun `only accepts replies with the same payload`() {
        val payload = byteArrayOf(1, 2, 3, 4)
        val reply = byteArrayOf(0, 0, 0, 0, 0, 0, 0, 0) + payload
        val ipHeader = ByteArray(20).also { it[0] = 0x45 }

        assertThat(isReply(reply, payload, isIPv6 = false)).isTrue()
        assertThat(isReply(ipHeader + reply, payload, isIPv6 = false)).isTrue()
        assertThat(isReply(reply.copyOf().also { it[0] = 129.toByte() }, payload, isIPv6 = true)).isTrue()

        assertThat(isReply(reply, byteArrayOf(1, 2, 3, 5), isIPv6 = false)).isFalse()
        assertThat(isReply(echoRequest(payload, isIPv6 = false), payload, isIPv6 = false)).isFalse()
        assertThat(isReply(byteArrayOf(), payload, isIPv6 = false)).isFalse()
    }
}
