package org.poweruptime.backend.mail

import com.icegreen.greenmail.configuration.GreenMailConfiguration
import com.icegreen.greenmail.junit5.GreenMailExtension
import com.icegreen.greenmail.util.DummySSLServerSocketFactory
import com.icegreen.greenmail.util.ServerSetup
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.junit.jupiter.api.extension.RegisterExtension
import org.poweruptime.backend.features.mail.EmailDto
import org.poweruptime.backend.features.mail.EmailSecurity
import org.poweruptime.backend.features.mail.EmailSenderDto
import org.poweruptime.backend.features.mail.service.SendEmailService
import org.springframework.mail.MailSendException
import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
import java.security.KeyStore
import java.util.concurrent.CompletableFuture
import javax.net.ssl.KeyManagerFactory
import javax.net.ssl.SSLContext
import javax.net.ssl.SSLSocket

/** The test servers have a certificate that nobody trusts */
class SendEmailTlsUnitTests {
    @Test
    fun `an untrusted certificate stops the email over TLS`() {
        assertThrows<MailSendException> { send(EmailSecurity.TLS, greenMail.smtps.port, ignoreTlsErrors = false) }

        assertThat(greenMail.receivedMessages).isEmpty()
    }

    @Test
    fun `an untrusted certificate is accepted over TLS if errors are ignored`() {
        send(EmailSecurity.TLS, greenMail.smtps.port, ignoreTlsErrors = true)

        assertThat(greenMail.receivedMessages).hasSize(1)
    }

    @Test
    fun `an untrusted certificate stops the email over STARTTLS`() {
        StartTlsServer().use { server ->
            assertThrows<MailSendException> {
                send(EmailSecurity.NONE_STARTTLS, server.port, ignoreTlsErrors = false)
            }
        }
    }

    @Test
    fun `an untrusted certificate is accepted over STARTTLS if errors are ignored`() {
        StartTlsServer().use { server ->
            send(EmailSecurity.NONE_STARTTLS, server.port, ignoreTlsErrors = true)

            assertThat(server.receivedOverTls.get()).isTrue()
        }
    }

    private fun send(security: EmailSecurity, port: Int, ignoreTlsErrors: Boolean) = SendEmailService().send(
        EmailSenderDto(
            host = "127.0.0.1",
            port = port,
            username = USERNAME,
            password = PASSWORD,
            security = security,
            ignoreTLSErrors = ignoreTlsErrors,
        ),
        EmailDto(to = setOf("test@test.org"), subject = "Test", plain = "Test"),
    )

    companion object {
        private const val USERNAME = "poweruptime@test.org"
        private const val PASSWORD = "poweruptime"

        @JvmStatic
        @RegisterExtension
        val greenMail: GreenMailExtension = GreenMailExtension(ServerSetup(0, "127.0.0.1", ServerSetup.PROTOCOL_SMTPS))
            .withConfiguration(GreenMailConfiguration.aConfig().withUser(USERNAME, PASSWORD))
    }
}

/** GreenMail does not support STARTTLS. This server takes one message and knows just enough SMTP for that. */
private class StartTlsServer : AutoCloseable {
    private val serverSocket = ServerSocket(0, 1, InetAddress.getByName("127.0.0.1"))
    val port: Int = serverSocket.localPort

    /** Whether a message arrived over an encrypted connection */
    val receivedOverTls: CompletableFuture<Boolean> = CompletableFuture.supplyAsync {
        serverSocket.accept().use { socket ->
            socket.write("220 ready")
            socket.answer()
        }
    }

    private fun Socket.answer(): Boolean {
        val reader = getInputStream().bufferedReader()
        while (true) {
            val line = reader.readLine() ?: return false
            when (line.substringBefore(' ').uppercase()) {
                "EHLO" -> write("250-localhost\r\n250 ${if (this is SSLSocket) "AUTH PLAIN" else "STARTTLS"}")

                "STARTTLS" -> {
                    write("220 go ahead")
                    return encrypt().use { it.answer() }
                }

                "AUTH" -> write("235 authenticated")

                "DATA" -> {
                    write("354 go ahead")
                    generateSequence { reader.readLine() }.takeWhile { it != "." }.count()
                    write("250 accepted")
                    return this is SSLSocket
                }

                else -> write("250 ok")
            }
        }
    }

    private fun Socket.write(line: String) = getOutputStream().run {
        write("$line\r\n".toByteArray())
        flush()
    }

    private fun Socket.encrypt(): SSLSocket {
        val password = "changeit".toCharArray()
        val keyStore = KeyStore.getInstance("PKCS12").apply {
            DummySSLServerSocketFactory::class.java.getResourceAsStream("/greenmail.p12").use { load(it, password) }
        }
        val keyManagers = KeyManagerFactory
            .getInstance(KeyManagerFactory.getDefaultAlgorithm())
            .apply { init(keyStore, password) }
            .keyManagers
        val context = SSLContext.getInstance("TLS").apply { init(keyManagers, null, null) }

        return (context.socketFactory.createSocket(this, null, port, true) as SSLSocket).apply { useClientMode = false }
    }

    override fun close() = serverSocket.close()
}
