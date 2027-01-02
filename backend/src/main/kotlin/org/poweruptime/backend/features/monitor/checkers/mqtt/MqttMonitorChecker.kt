package org.poweruptime.backend.features.monitor.checkers.mqtt

import org.poweruptime.backend.core.utils.NANO_ID_SMALL_LENGTH
import org.poweruptime.backend.core.utils.RandomGenerator
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorChecker
import org.poweruptime.backend.features.monitor.checkers.MonitoringResultHandler
import org.poweruptime.backend.features.monitor.checkers.ServerConversation
import org.poweruptime.backend.features.monitor.checkers.explainFailures
import org.poweruptime.backend.features.monitor.checkers.ssl.createSslContext
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import java.io.ByteArrayOutputStream
import java.io.DataOutputStream

private const val CONNECT: Byte = 0x10
private const val CONNACK = 0x20
private const val DISCONNECT = 0xe0
private const val PROTOCOL_VERSION = 4 // 3.1.1
private const val KEEP_ALIVE_SECONDS = 30

private const val FLAG_USERNAME = 0x80
private const val FLAG_PASSWORD = 0x40
private const val FLAG_CLEAN_SESSION = 0x02

/** Signs in to an MQTT broker. That is a single message in each direction, so no library is needed. */
class MqttMonitorChecker : MonitorChecker(MonitorType.MQTT) {
    override fun execute(monitor: MonitorRecord, data: MonitorData): CheckResultDto {
        data as MqttMonitorDataRecord

        val result = MonitoringResultHandler()
        return result.explainFailures {
            ServerConversation(data.host, data.port).use { broker ->
                if (data.tls) broker.startTls(createSslContext(data.ignoreTLS), verifyHost = !data.ignoreTLS)

                broker.write(connectPacket(data))
                // Type, length, whether there is a session, and the result
                val (type, _, _, code) = broker.readBytes(CONNACK_LENGTH).map { it.toInt() and 0xff }
                if (type != CONNACK) return@use result.error("No MQTT broker", "The answer is not from an MQTT broker")

                when (code) {
                    0 -> {
                        broker.write(byteArrayOf(DISCONNECT.toByte(), 0))
                        result.success("Connection established")
                    }

                    1 -> result.error("Connection refused", "The broker doesn't support MQTT 3.1.1")

                    3 -> result.error("Connection refused", "The broker is not available")

                    4, 5 -> result.error("Sign-in failed", "The username or password is wrong, or has no access")

                    else -> result.error("Connection refused", "The broker answered with code $code")
                }
            }
        }
    }

    private fun connectPacket(data: MqttMonitorDataRecord): ByteArray {
        val content = ByteArrayOutputStream()
        DataOutputStream(content).apply {
            writeText("MQTT")
            writeByte(PROTOCOL_VERSION)
            // A password is only allowed together with a username
            val hasPassword = data.username != null && data.password != null
            writeByte(
                FLAG_CLEAN_SESSION or
                    (if (data.username != null) FLAG_USERNAME else 0) or
                    (if (hasPassword) FLAG_PASSWORD else 0),
            )
            writeShort(KEEP_ALIVE_SECONDS)
            // Two clients with the same id would disconnect each other
            writeText("poweruptime${RandomGenerator.nanoId(NANO_ID_SMALL_LENGTH).filter(Char::isLetterOrDigit)}")
            data.username?.let { writeText(it) }
            if (hasPassword) writeText(data.password.orEmpty())
        }

        val packet = ByteArrayOutputStream()
        packet.write(CONNECT.toInt())
        // 7 bits per byte, the highest one tells that there are more
        var length = content.size()
        do {
            val digit = length and 0x7f
            length = length shr 7
            packet.write(if (length > 0) digit or 0x80 else digit)
        } while (length > 0)
        content.writeTo(packet)
        return packet.toByteArray()
    }

    private fun DataOutputStream.writeText(text: String) {
        val bytes = text.toByteArray()
        writeShort(bytes.size)
        write(bytes)
    }

    companion object {
        private const val CONNACK_LENGTH = 4
    }
}
