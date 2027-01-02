package org.poweruptime.backend.features.monitor.checkers.grpc

import org.apache.hc.client5.http.config.ConnectionConfig
import org.apache.hc.client5.http.config.RequestConfig
import org.apache.hc.client5.http.impl.async.HttpAsyncClients
import org.apache.hc.client5.http.ssl.ClientTlsStrategyBuilder
import org.apache.hc.client5.http.ssl.NoopHostnameVerifier
import org.apache.hc.core5.http.ContentType
import org.apache.hc.core5.http.Header
import org.apache.hc.core5.http.HttpHost
import org.apache.hc.core5.http.HttpStatus
import org.apache.hc.core5.http.nio.AsyncEntityConsumer
import org.apache.hc.core5.http.nio.entity.AsyncEntityProducers
import org.apache.hc.core5.http.nio.entity.BasicAsyncEntityConsumer
import org.apache.hc.core5.http.nio.support.AsyncRequestBuilder
import org.apache.hc.core5.http.nio.support.BasicResponseConsumer
import org.apache.hc.core5.io.CloseMode
import org.apache.hc.core5.reactor.IOReactorConfig
import org.apache.hc.core5.util.Timeout
import org.poweruptime.backend.features.monitor.checkers.CHECK_TIMEOUT_MS
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorChecker
import org.poweruptime.backend.features.monitor.checkers.MonitoringResultHandler
import org.poweruptime.backend.features.monitor.checkers.explainFailures
import org.poweruptime.backend.features.monitor.checkers.ssl.createSslContext
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.nio.ByteBuffer
import java.util.concurrent.ExecutionException
import java.util.concurrent.TimeUnit
import java.util.concurrent.TimeoutException

private const val PATH = "/grpc.health.v1.Health/Check"
private const val MESSAGE_HEADER_LENGTH = 5

/** The answer has a few bytes, the rest is for pages of servers that don't speak gRPC */
private const val MAX_RESPONSE_BYTES = 64 * 1024

// https://github.com/grpc/grpc/blob/master/doc/statuscodes.md
private const val STATUS_OK = 0
private const val STATUS_NOT_FOUND = 5
private const val STATUS_UNIMPLEMENTED = 12

/**
 * Calls the standard health service: https://github.com/grpc/grpc/blob/master/doc/health-checking.md
 *
 * Its messages have one field each, so they are written and read here instead of adding gRPC and Protobuf to the app.
 */
class GrpcMonitorChecker : MonitorChecker(MonitorType.GRPC) {
    override fun execute(monitor: MonitorRecord, data: MonitorData): CheckResultDto {
        data as GrpcMonitorDataRecord

        val result = MonitoringResultHandler()
        return result.explainFailures {
            try {
                val (status, statusMessage, servingStatus) = call(data)
                when {
                    status == STATUS_OK && servingStatus == ServingStatus.SERVING -> result.success("Serving")

                    status == STATUS_OK -> result.error("Not serving", "The health is $servingStatus")

                    status == STATUS_NOT_FOUND -> result.error(
                        "Service not found",
                        "The server doesn't know the health of '${data.service.orEmpty()}'",
                    )

                    status == STATUS_UNIMPLEMENTED -> result.error(
                        "Health checks not supported",
                        "The server doesn't implement grpc.health.v1.Health",
                    )

                    else -> result.error("gRPC error", "Status $status: ${statusMessage.orEmpty()}")
                }
            } catch (_: TimeoutException) {
                result.error("Timed out")
            } catch (e: ExecutionException) {
                throw e.cause ?: e
            }
        }
    }

    private enum class ServingStatus { UNKNOWN, SERVING, NOT_SERVING, SERVICE_UNKNOWN }

    private data class Answer(val status: Int, val statusMessage: String?, val servingStatus: ServingStatus)

    private fun call(data: GrpcMonitorDataRecord): Answer {
        val timeout = Timeout.ofMilliseconds(CHECK_TIMEOUT_MS.toLong())
        val client = HttpAsyncClients
            .customHttp2()
            .setIOReactorConfig(IOReactorConfig.custom().setIoThreadCount(1).setSoTimeout(timeout).build())
            .setDefaultConnectionConfig(ConnectionConfig.custom().setConnectTimeout(timeout).build())
            .setDefaultRequestConfig(RequestConfig.custom().setResponseTimeout(timeout).build())
            .disableAutomaticRetries()
            .disableRedirectHandling()
            .setTlsStrategy(
                ClientTlsStrategyBuilder
                    .create()
                    .setSslContext(createSslContext(data.ignoreTLS))
                    .apply { if (data.ignoreTLS) setHostnameVerifier(NoopHostnameVerifier.INSTANCE) }
                    .buildAsync(),
            ).build()

        return try {
            client.start()
            val request = AsyncRequestBuilder
                .post()
                .setHttpHost(HttpHost(if (data.tls) "https" else "http", data.host, data.port))
                .setPath(PATH)
                .addHeader("te", "trailers")
                .setEntity(
                    AsyncEntityProducers.create(
                        encodeRequest(data.service),
                        ContentType.create("application/grpc"),
                    ),
                )
                .build()
            val consumer = TrailerKeepingConsumer()
            val response = client
                .execute(request, BasicResponseConsumer(consumer), null)
                .get(CHECK_TIMEOUT_MS * 2L, TimeUnit.MILLISECONDS)

            if (response.head.code != HttpStatus.SC_OK) {
                throw IOException("The server answered with status code ${response.head.code}")
            }
            // Errors without an answer have everything in the headers
            val headers = consumer.trailers + response.head.headers
            fun find(name: String) = headers.firstOrNull { it.name.equals(name, ignoreCase = true) }?.value
            val status = find("grpc-status")?.toIntOrNull() ?: throw IOException("The server doesn't speak gRPC")
            val servingStatus =
                if (status == STATUS_OK) decodeResponse(response.body ?: byteArrayOf()) else ServingStatus.UNKNOWN
            Answer(status, find("grpc-message"), servingStatus)
        } finally {
            client.close(CloseMode.IMMEDIATE)
        }
    }

    /** `message HealthCheckRequest { string service = 1; }` */
    private fun encodeRequest(service: String?): ByteArray {
        val name = service.orEmpty().toByteArray()
        val message = ByteArrayOutputStream()
        if (name.isNotEmpty()) {
            message.write(0x0a) // Field 1, with a length
            var length = name.size
            while (length >= 0x80) {
                message.write(length and 0x7f or 0x80)
                length = length shr 7
            }
            message.write(length)
            message.write(name)
        }
        return ByteBuffer
            .allocate(MESSAGE_HEADER_LENGTH + message.size())
            .put(0) // Not compressed
            .putInt(message.size())
            .put(message.toByteArray())
            .array()
    }

    /** `message HealthCheckResponse { ServingStatus status = 1; }`, where a missing field means 0 */
    private fun decodeResponse(body: ByteArray): ServingStatus {
        val isComplete = body.size >= MESSAGE_HEADER_LENGTH &&
            body[0].toInt() == 0 &&
            ByteBuffer.wrap(body, 1, Int.SIZE_BYTES).getInt() == body.size - MESSAGE_HEADER_LENGTH
        val message = body.drop(MESSAGE_HEADER_LENGTH).map { it.toInt() }
        val value = when {
            !isComplete -> null
            message.isEmpty() -> 0
            message.size == 2 && message[0] == 0x08 -> message[1]
            else -> null
        } ?: throw IOException("The answer is not a valid health status")
        return ServingStatus.entries.getOrElse(value) { ServingStatus.UNKNOWN }
    }

    /** gRPC sends its status after the answer */
    private class TrailerKeepingConsumer(
        private val consumer: AsyncEntityConsumer<ByteArray> = BasicAsyncEntityConsumer(),
    ) : AsyncEntityConsumer<ByteArray> by consumer {
        @Volatile
        var trailers: List<Header> = emptyList()
            private set
        private var received = 0L

        override fun consume(src: ByteBuffer) {
            received += src.remaining()
            if (received > MAX_RESPONSE_BYTES) throw IOException("The answer of the server is too long")
            consumer.consume(src)
        }

        override fun streamEnd(trailers: List<Header>?) {
            this.trailers = trailers.orEmpty()
            consumer.streamEnd(trailers)
        }
    }
}
