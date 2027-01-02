package org.poweruptime.backend.features.monitor.checkers

import java.io.ByteArrayOutputStream
import java.io.EOFException
import java.io.IOException
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Socket
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import java.security.cert.X509Certificate
import java.util.concurrent.TimeUnit
import javax.net.ssl.SSLContext
import javax.net.ssl.SSLException
import javax.net.ssl.SSLSocket

/** How long most checks wait for a server */
const val CHECK_TIMEOUT_MS = 4000

private const val MAX_LINE_LENGTH = 4096

/** Sends texts or bytes to a server and reads its answers. Everything together has to be done within [timeoutMs]. */
internal class ServerConversation(private val host: String, private val port: Int, timeoutMs: Int = CHECK_TIMEOUT_MS) :
    AutoCloseable {
    private val deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMs.toLong())
    private var socket = Socket()

    val localAddress: InetAddress get() = socket.localAddress

    init {
        try {
            socket.connect(InetSocketAddress(InetAddress.getByName(host), port), timeoutMs)
        } catch (e: Exception) {
            socket.close()
            throw e
        }
    }

    /** Encrypts everything that follows and returns the certificates of the server */
    fun startTls(context: SSLContext, verifyHost: Boolean): List<X509Certificate> {
        val tls = context.socketFactory.createSocket(socket, host, port, true) as SSLSocket
        socket = tls
        if (verifyHost) {
            tls.sslParameters = tls.sslParameters.apply { endpointIdentificationAlgorithm = "HTTPS" }
        }
        tls.soTimeout = remainingMs()
        tls.startHandshake()
        return tls.session.peerCertificates.filterIsInstance<X509Certificate>()
    }

    fun write(bytes: ByteArray) {
        socket.outputStream.write(bytes)
        socket.outputStream.flush()
    }

    fun readByte(): Int {
        // Per byte, because a server could otherwise keep the check running by answering slowly
        socket.soTimeout = remainingMs()
        return socket.inputStream.read().also {
            if (it == -1) throw EOFException("The server closed the connection")
        }
    }

    fun readBytes(count: Int): ByteArray = ByteArray(count) { readByte().toByte() }

    /** Without the line break at its end */
    fun readLine(): String {
        val line = ByteArrayOutputStream()
        while (true) {
            val byte = readByte()
            if (byte == '\n'.code) return line.toString(Charsets.UTF_8).removeSuffix("\r")
            if (line.size() >= MAX_LINE_LENGTH) throw IOException("The answer of the server is too long")
            line.write(byte)
        }
    }

    private fun remainingMs(): Int {
        val remaining = TimeUnit.NANOSECONDS.toMillis(deadline - System.nanoTime())
        if (remaining <= 0) throw SocketTimeoutException("The server took too long to answer")
        return remaining.toInt()
    }

    override fun close() = socket.close()
}

/** Runs [check] and explains what went wrong if it fails */
internal fun MonitoringResultHandler.explainFailures(check: () -> CheckResultDto): CheckResultDto = try {
    check()
} catch (e: UnknownHostException) {
    error("Host not found", e.message)
} catch (e: SSLException) {
    error("TLS error", e.cause?.message ?: e.message)
} catch (e: SocketTimeoutException) {
    error("Timed out", e.message)
} catch (e: Exception) {
    error("Connection error", e.message)
}
