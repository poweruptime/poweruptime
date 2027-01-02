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
import java.util.concurrent.ScheduledThreadPoolExecutor
import java.util.concurrent.TimeUnit
import javax.net.ssl.SSLContext
import javax.net.ssl.SSLException
import javax.net.ssl.SSLSocket

/** How long most checks wait for a server */
const val CHECK_TIMEOUT_MS = 4000

private const val MAX_LINE_LENGTH = 4096

/** Ends conversations that take too long. Closing a plain socket never blocks, so one thread is enough for all. */
private val watchdog = ScheduledThreadPoolExecutor(1) { task ->
    Thread(task, "server-conversation-watchdog").apply { isDaemon = true }
}.apply { removeOnCancelPolicy = true }

/** Sends texts or bytes to a server and reads its answers. Everything together has to be done within [timeoutMs]. */
internal class ServerConversation(private val host: String, private val port: Int, timeoutMs: Int = CHECK_TIMEOUT_MS) :
    AutoCloseable {
    private val deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMs.toLong())
    private val plainSocket = Socket()
    private var socket = plainSocket

    /** Timeouts of sockets only apply to single reads, and not at all to writes */
    private val timeout = watchdog.schedule({ plainSocket.close() }, timeoutMs.toLong(), TimeUnit.MILLISECONDS)

    val localAddress: InetAddress get() = socket.localAddress

    init {
        try {
            withinDeadline {
                plainSocket.connect(InetSocketAddress(InetAddress.getByName(host), port), remainingMs())
            }
        } catch (e: Exception) {
            close()
            throw e
        }
    }

    /** Encrypts everything that follows and returns the certificates of the server */
    fun startTls(context: SSLContext, verifyHost: Boolean): List<X509Certificate> = withinDeadline {
        val tls = context.socketFactory.createSocket(socket, host, port, true) as SSLSocket
        socket = tls
        if (verifyHost) {
            tls.sslParameters = tls.sslParameters.apply { endpointIdentificationAlgorithm = "HTTPS" }
        }
        tls.soTimeout = remainingMs()
        tls.startHandshake()
        tls.session.peerCertificates.filterIsInstance<X509Certificate>()
    }

    fun write(bytes: ByteArray) = withinDeadline {
        socket.outputStream.write(bytes)
        socket.outputStream.flush()
    }

    fun readByte(): Int = withinDeadline {
        // Per byte, because a server could otherwise keep the check running by answering slowly
        socket.soTimeout = remainingMs()
        socket.inputStream.read().also {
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

    /** Explains errors that only happen because the socket was closed after the deadline */
    private inline fun <T> withinDeadline(action: () -> T): T = try {
        action()
    } catch (e: IOException) {
        if (System.nanoTime() >= deadline) throw tookTooLong().apply { initCause(e) }
        throw e
    }

    private fun tookTooLong() = SocketTimeoutException("The server took too long to answer")

    private fun remainingMs(): Int {
        val remaining = TimeUnit.NANOSECONDS.toMillis(deadline - System.nanoTime())
        if (remaining <= 0) throw tookTooLong()
        return remaining.toInt()
    }

    override fun close() {
        // Saying goodbye to a server that doesn't listen can block too, so the watchdog has to stay until then
        try {
            socket.close()
        } finally {
            timeout.cancel(false)
            plainSocket.close()
        }
    }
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
