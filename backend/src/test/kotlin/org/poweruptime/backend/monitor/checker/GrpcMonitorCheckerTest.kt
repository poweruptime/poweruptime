package org.poweruptime.backend.monitor.checker

import io.grpc.BindableService
import io.grpc.MethodDescriptor
import io.grpc.ServerServiceDefinition
import io.grpc.health.v1.HealthCheckResponse.ServingStatus
import io.grpc.netty.shaded.io.grpc.netty.NettyServerBuilder
import io.grpc.netty.shaded.io.netty.handler.ssl.ApplicationProtocolConfig
import io.grpc.netty.shaded.io.netty.handler.ssl.ClientAuth
import io.grpc.netty.shaded.io.netty.handler.ssl.JdkSslContext
import io.grpc.netty.shaded.io.netty.handler.ssl.SupportedCipherSuiteFilter
import io.grpc.protobuf.services.HealthStatusManager
import io.grpc.stub.ServerCalls
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.io.TempDir
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.core.createTestSslContext
import org.poweruptime.backend.core.withTestServer
import org.poweruptime.backend.core.writeTest
import org.poweruptime.backend.features.monitor.checkers.grpc.GrpcMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.grpc.GrpcMonitorDataRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import java.io.InputStream
import java.nio.file.Path

/** Against a real gRPC server */
class GrpcMonitorCheckerTest {
    private val health = HealthStatusManager()

    private fun check(port: Int, service: String? = null, tls: Boolean = false, ignoreTLS: Boolean = false) =
        GrpcMonitorChecker().execute(
            ModelFactory.getTestMonitor(MonitorType.GRPC),
            GrpcMonitorDataRecord("127.0.0.1", port, service, tls, ignoreTLS),
        )

    private fun withServer(vararg services: BindableService, block: (port: Int) -> Unit) {
        val server = NettyServerBuilder.forPort(0).apply { services.forEach { addService(it) } }.build().start()
        try {
            block(server.port)
        } finally {
            server.shutdownNow()
        }
    }

    @Test
    fun `health of the server and of services`() = withServer(health.healthService) { port ->
        // Longer than 127 characters, which needs two bytes for the length
        val longName = "a".repeat(200)
        health.setStatus("good", ServingStatus.SERVING)
        health.setStatus("bad", ServingStatus.NOT_SERVING)
        health.setStatus(longName, ServingStatus.SERVING)

        check(port).let { assertThat(it.isUp).describedAs("${it.title} ${it.message}").isTrue() }
        assertThat(check(port, "good").isUp).isTrue()
        assertThat(check(port, longName).isUp).isTrue()
        check(port, "bad").let {
            assertThat(it.title).isEqualTo("Not serving")
            assertThat(it.message).isEqualTo("The health is NOT_SERVING")
        }
        assertThat(check(port, "unknown").title).isEqualTo("Service not found")
    }

    @Test
    fun `server without health checks fails`() = withServer { port ->
        assertThat(check(port).title).isEqualTo("Health checks not supported")
    }

    /** Answers with any bytes instead of a message of the health service */
    private fun answerWith(bytes: ByteArray): BindableService {
        val marshaller = object : MethodDescriptor.Marshaller<ByteArray> {
            override fun stream(value: ByteArray): InputStream = value.inputStream()

            override fun parse(stream: InputStream): ByteArray = stream.readAllBytes()
        }
        val method = MethodDescriptor
            .newBuilder(marshaller, marshaller)
            .setType(MethodDescriptor.MethodType.UNARY)
            .setFullMethodName("grpc.health.v1.Health/Check")
            .build()
        return BindableService {
            ServerServiceDefinition
                .builder("grpc.health.v1.Health")
                .addMethod(
                    method,
                    ServerCalls.asyncUnaryCall { _, observer ->
                        observer.onNext(bytes)
                        observer.onCompleted()
                    },
                ).build()
        }
    }

    @Test
    fun `strange answers fail`() {
        withServer(answerWith(byteArrayOf())) { port ->
            assertThat(check(port).message).isEqualTo("The health is UNKNOWN")
        }
        withServer(answerWith(byteArrayOf(8, 1, 8, 2))) { port ->
            assertThat(check(port).message).isEqualTo("The answer is not a valid health status")
        }
        withServer(answerWith(ByteArray(5 * 1024 * 1024))) { port ->
            assertThat(check(port).message).isEqualTo("The answer of the server is too long")
        }
    }

    @Test
    fun `missing or other servers fail`() {
        withTestServer({ it.writeTest("HTTP/1.1 400 Bad Request\r\n\r\n") }) { port ->
            assertThat(check(port).isUp).isFalse()
        }
        assertThat(check(withTestServer({}) { it }).isUp).isFalse()
    }

    @Test
    fun `certificates are checked`(@TempDir directory: Path) {
        val server = NettyServerBuilder
            .forPort(0)
            .sslContext(
                JdkSslContext(
                    createTestSslContext(directory),
                    false,
                    null,
                    SupportedCipherSuiteFilter.INSTANCE,
                    ApplicationProtocolConfig(
                        ApplicationProtocolConfig.Protocol.ALPN,
                        ApplicationProtocolConfig.SelectorFailureBehavior.NO_ADVERTISE,
                        ApplicationProtocolConfig.SelectedListenerFailureBehavior.ACCEPT,
                        "h2",
                    ),
                    ClientAuth.NONE,
                    null,
                    false,
                ),
            ).addService(health.healthService)
            .build()
            .start()
        try {
            assertThat(check(server.port, tls = true).title).isEqualTo("TLS error")
            check(server.port, tls = true, ignoreTLS = true).let {
                assertThat(it.isUp).describedAs("${it.title} ${it.message}").isTrue()
            }
        } finally {
            server.shutdownNow()
        }
    }
}
