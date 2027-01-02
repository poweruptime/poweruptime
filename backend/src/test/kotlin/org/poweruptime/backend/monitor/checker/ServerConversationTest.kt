package org.poweruptime.backend.monitor.checker

import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.Timeout
import org.poweruptime.backend.core.withTestServer
import org.poweruptime.backend.features.monitor.checkers.ServerConversation
import org.poweruptime.backend.features.monitor.checkers.ssl.createSslContext
import org.poweruptime.backend.features.monitor.checkers.ssl.isExpiredOnly
import java.net.Socket
import java.net.SocketTimeoutException
import java.security.cert.CertPathValidatorException
import java.security.cert.CertPathValidatorException.BasicReason
import java.security.cert.CertificateException

/** Servers that always do just enough to not run into the timeout of a socket */
@Timeout(5)
class ServerConversationTest {
    private fun expectTimeout(serve: (Socket) -> Unit, talk: (ServerConversation) -> Unit) =
        withTestServer<Unit>(serve) { port ->
            assertThatThrownBy { ServerConversation("127.0.0.1", port, timeoutMs = 500).use(talk) }
                .isInstanceOf(SocketTimeoutException::class.java)
        }

    private fun Socket.writeSlowly(bytes: ByteArray) = bytes.forEach {
        getOutputStream().write(it.toInt())
        Thread.sleep(100)
    }

    @Test
    fun `slow lines end in time`(): Unit = expectTimeout({ it.writeSlowly(ByteArray(100) { 'a'.code.toByte() }) }) {
        it.readLine()
    }

    @Test
    fun `slow handshakes end in time`() {
        // The header of a handshake record with 16 KB
        val record = byteArrayOf(0x16, 3, 3, 0x40, 0) + byteArrayOf(2, 0, 0x3f, 0xf0.toByte()) + ByteArray(100)
        expectTimeout({ it.writeSlowly(record) }) { it.startTls(createSslContext(ignoreTLS = true), false) }
    }

    @Test
    fun `servers that don't read end in time`(): Unit = expectTimeout({ Thread.sleep(3000) }) {
        it.write(ByteArray(50 * 1024 * 1024))
    }

    @Test
    fun `only expired certificates are left to the check of the date`() {
        fun failure(reason: BasicReason) = CertificateException(CertPathValidatorException("", null, null, -1, reason))
        assertThat(isExpiredOnly(failure(BasicReason.EXPIRED))).isTrue()
        assertThat(isExpiredOnly(failure(BasicReason.NOT_YET_VALID))).isFalse()
        assertThat(isExpiredOnly(failure(BasicReason.REVOKED))).isFalse()
    }
}
