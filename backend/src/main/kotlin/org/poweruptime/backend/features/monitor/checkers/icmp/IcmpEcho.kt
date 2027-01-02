package org.poweruptime.backend.features.monitor.checkers.icmp

import java.io.IOException
import java.lang.foreign.Arena
import java.lang.foreign.FunctionDescriptor
import java.lang.foreign.Linker
import java.lang.foreign.MemoryLayout
import java.lang.foreign.MemorySegment
import java.lang.foreign.ValueLayout.ADDRESS
import java.lang.foreign.ValueLayout.JAVA_BYTE
import java.lang.foreign.ValueLayout.JAVA_INT
import java.lang.foreign.ValueLayout.JAVA_LONG
import java.lang.foreign.ValueLayout.JAVA_SHORT
import java.lang.invoke.MethodHandle
import java.net.Inet6Address
import java.net.InetAddress
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.SecureRandom
import java.time.Duration

/**
 * Pings with the sockets that Linux and macOS offer to programs without special rights, by calling the system directly.
 *
 * Java has no API for it: `InetAddress.isReachable` needs to run as root and otherwise connects to a port instead.
 * Starting `ping` is not possible either, because our container image only contains Java.
 */
internal object IcmpEcho {
    private val isMacOS = System.getProperty("os.name").startsWith("Mac")

    private const val AF_INET = 2
    private val AF_INET6 = if (isMacOS) 30 else 10
    private const val SOCK_DGRAM = 2
    private const val IPPROTO_ICMP = 1
    private const val IPPROTO_ICMPV6 = 58
    private const val POLLIN: Short = 1
    private const val EPERM = 1
    private const val EACCES = 13

    private const val PAYLOAD_LENGTH = 56
    private const val RECEIVE_BUFFER_LENGTH = 1500L

    private val linker = Linker.nativeLinker()
    private val errnoLayout = Linker.Option.captureStateLayout()
    private val errno = errnoLayout.varHandle(MemoryLayout.PathElement.groupElement("errno"))

    private fun function(name: String, result: MemoryLayout, vararg arguments: MemoryLayout): MethodHandle =
        linker.downcallHandle(
            linker.defaultLookup().findOrThrow(name),
            FunctionDescriptor.of(result, *arguments),
            Linker.Option.captureCallState("errno"),
        )

    private val socket = function("socket", JAVA_INT, JAVA_INT, JAVA_INT, JAVA_INT)
    private val connect = function("connect", JAVA_INT, JAVA_INT, ADDRESS, JAVA_INT)
    private val send = function("send", JAVA_LONG, JAVA_INT, ADDRESS, JAVA_LONG, JAVA_INT)
    private val recv = function("recv", JAVA_LONG, JAVA_INT, ADDRESS, JAVA_LONG, JAVA_INT)
    private val poll = function("poll", JAVA_INT, ADDRESS, JAVA_LONG, JAVA_INT)
    private val close = function("close", JAVA_INT, JAVA_INT)
    private val strerror = linker.downcallHandle(
        linker.defaultLookup().findOrThrow("strerror"),
        FunctionDescriptor.of(ADDRESS, JAVA_INT),
    )

    /** Returns how long the reply took, or null if there was none within [timeout] */
    fun ping(address: InetAddress, timeout: Duration): Duration? = Arena.ofConfined().use { arena ->
        val isIPv6 = address is Inet6Address
        val state = arena.allocate(errnoLayout)

        val descriptor = socket.invokeWithArguments(
            state,
            if (isIPv6) AF_INET6 else AF_INET,
            SOCK_DGRAM,
            if (isIPv6) IPPROTO_ICMPV6 else IPPROTO_ICMP,
        ) as Int
        if (descriptor < 0) {
            val code = errno.get(state, 0L) as Int
            if (code == EPERM || code == EACCES) {
                throw IOException(
                    "The system does not allow pings. Allow them with the setting net.ipv4.ping_group_range",
                )
            }
            throw IOException(describe(code))
        }

        try {
            val target = arena.allocateFrom(JAVA_BYTE, *socketAddress(address))
            if ((connect.invokeWithArguments(state, descriptor, target, target.byteSize().toInt()) as Int) != 0) {
                throw IOException(describe(errno.get(state, 0L) as Int))
            }
            exchange(arena, state, descriptor, isIPv6, timeout)
        } finally {
            close.invokeWithArguments(state, descriptor)
        }
    }

    private fun exchange(
        arena: Arena,
        state: MemorySegment,
        descriptor: Int,
        isIPv6: Boolean,
        timeout: Duration,
    ): Duration? {
        // Tells our reply from those to other programs, because the system may change the identifier
        val payload = ByteArray(PAYLOAD_LENGTH).also(SecureRandom()::nextBytes)
        val request = arena.allocateFrom(JAVA_BYTE, *echoRequest(payload, isIPv6))
        val buffer = arena.allocate(RECEIVE_BUFFER_LENGTH)
        // struct pollfd { int fd; short events; short revents; }
        val pollDescriptor = arena.allocate(Int.SIZE_BYTES + 2L * Short.SIZE_BYTES, Int.SIZE_BYTES.toLong()).apply {
            set(JAVA_INT, 0, descriptor)
            set(JAVA_SHORT, Int.SIZE_BYTES.toLong(), POLLIN)
        }

        val start = System.nanoTime()
        if ((send.invokeWithArguments(state, descriptor, request, request.byteSize(), 0) as Long) < 0) {
            throw IOException(describe(errno.get(state, 0L) as Int))
        }

        while (true) {
            val remaining = timeout.minusNanos(System.nanoTime() - start)
            if (!remaining.isPositive) return null

            // Rounded up, otherwise the last millisecond would be spent in this loop
            val isReady = poll.invokeWithArguments(state, pollDescriptor, 1L, remaining.toMillis().toInt() + 1) as Int
            if (isReady <= 0) continue

            val length = recv.invokeWithArguments(state, descriptor, buffer, RECEIVE_BUFFER_LENGTH, 0) as Long
            val time = Duration.ofNanos(System.nanoTime() - start)
            // Routers report that a host can't be reached
            if (length < 0) throw IOException(describe(errno.get(state, 0L) as Int))

            if (isReply(buffer.asSlice(0, length).toArray(JAVA_BYTE), payload, isIPv6)) return time
        }
    }

    private fun describe(code: Int): String =
        (strerror.invokeWithArguments(code) as MemorySegment).reinterpret(RECEIVE_BUFFER_LENGTH).getString(0)

    /** `struct sockaddr_in` or `sockaddr_in6`. Their only difference on macOS is the length in the first byte. */
    private fun socketAddress(address: InetAddress): ByteArray {
        val isIPv6 = address is Inet6Address
        val buffer = ByteBuffer.allocate(if (isIPv6) 28 else 16).order(ByteOrder.nativeOrder())
        val family = if (isIPv6) AF_INET6 else AF_INET
        if (isMacOS) {
            buffer.put(buffer.capacity().toByte()).put(family.toByte())
        } else {
            buffer.putShort(family.toShort())
        }
        buffer.putShort(0) // Port
        if (isIPv6) buffer.putInt(0) // Flow information
        buffer.put(address.address)
        if (address is Inet6Address) buffer.putInt(address.scopeId)
        return buffer.array()
    }
}

private const val CHECKSUM_INDEX = 2
private const val PAYLOAD_INDEX = 8

internal fun echoRequest(payload: ByteArray, isIPv6: Boolean): ByteArray {
    val packet = ByteBuffer.allocate(PAYLOAD_INDEX + payload.size)
    packet.put(if (isIPv6) 128.toByte() else 8) // Type: echo request
    packet.position(PAYLOAD_INDEX)
    packet.put(payload)
    // For IPv6 the system calculates it, because it includes the addresses
    if (!isIPv6) packet.putShort(CHECKSUM_INDEX, checksum(packet.array()))
    return packet.array()
}

internal fun isReply(received: ByteArray, payload: ByteArray, isIPv6: Boolean): Boolean {
    // macOS includes the IP header. Its first half byte is the version, the second one its length in words of 4 bytes.
    val hasIpHeader = !isIPv6 && received.isNotEmpty() && received[0].toInt() shr 4 == 4
    val start = if (hasIpHeader) (received[0].toInt() and 0xf) * 4 else 0
    if (received.size < start + PAYLOAD_INDEX + payload.size) return false

    val isEchoReply = received[start] == if (isIPv6) 129.toByte() else 0
    val payloadStart = start + PAYLOAD_INDEX
    return isEchoReply && received.copyOfRange(payloadStart, payloadStart + payload.size).contentEquals(payload)
}

/** The ones' complement of the ones' complement sum of all 16 bit words, see RFC 1071 */
internal fun checksum(packet: ByteArray): Short {
    val words = ByteBuffer.wrap(packet).asShortBuffer()
    var sum = 0
    while (words.hasRemaining()) sum += words.get().toInt() and 0xffff
    while (sum shr 16 != 0) sum = (sum and 0xffff) + (sum shr 16)
    return sum.inv().toShort()
}
