package org.poweruptime.backend.core

import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
import java.nio.file.Path
import java.security.KeyStore
import javax.net.ssl.KeyManagerFactory
import javax.net.ssl.SSLContext
import javax.net.ssl.SSLSocket
import kotlin.concurrent.thread

private const val KEYSTORE_PASSWORD = "password"

/** An SSL context with a new self-signed certificate for localhost */
fun createTestSslContext(directory: Path, startDate: String = "-1d", validDays: Int = 90): SSLContext {
    val keystore = directory.resolve("${System.nanoTime()}.p12")
    val keytool = ProcessBuilder(
        Path.of(System.getProperty("java.home"), "bin", "keytool").toString(),
        "-genkeypair", "-alias", "test", "-keyalg", "EC", "-dname", "CN=localhost",
        "-startdate", startDate, "-validity", validDays.toString(),
        "-keystore", keystore.toString(), "-storetype", "PKCS12", "-storepass", KEYSTORE_PASSWORD,
    ).inheritIO().start()
    check(keytool.waitFor() == 0) { "Could not create the certificate" }

    val password = KEYSTORE_PASSWORD.toCharArray()
    val keyManagers = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm()).apply {
        init(KeyStore.getInstance(keystore.toFile(), password), password)
    }
    return SSLContext.getInstance("TLS").apply { init(keyManagers.keyManagers, null, null) }
}

/** Handles one connection with [serve] while [block] runs */
fun <T> withTestServer(serve: (Socket) -> Unit, block: (port: Int) -> T): T =
    ServerSocket(0, 1, InetAddress.getByName("127.0.0.1")).use { server ->
        thread(isDaemon = true) { runCatching { server.accept().use(serve) } }
        block(server.localPort)
    }

fun Socket.startTestTls(context: SSLContext): SSLSocket =
    (context.socketFactory.createSocket(this, null, port, true) as SSLSocket).apply {
        useClientMode = false
        startHandshake()
    }

/** Without the line break */
fun Socket.readTestLine(): String = buildString {
    while (true) {
        val char = getInputStream().read()
        if (char == -1 || char == '\n'.code) break
        append(char.toChar())
    }
}.trimEnd('\r')

fun Socket.writeTest(text: String) = getOutputStream().run {
    write(text.toByteArray())
    flush()
}
