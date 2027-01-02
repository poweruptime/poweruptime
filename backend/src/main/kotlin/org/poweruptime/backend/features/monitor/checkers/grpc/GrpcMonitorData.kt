package org.poweruptime.backend.features.monitor.checkers.grpc

import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.statements.UpdateBuilder
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.update
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.core.MonitorDataTable
import org.poweruptime.backend.features.monitor.model.MonitorType

object GrpcMonitorData : MonitorDataTable(MonitorType.GRPC) {
    val host = varchar("grpc_host", Database.MAX_HOST_LENGTH)
    val port = integer("grpc_port")
    val service = varchar("grpc_service", Database.MAX_GRPC_SERVICE_LENGTH).nullable()
    val tls = bool("grpc_tls").clientDefault { false }
    val ignoreTLS = bool("grpc_ignore_tls").clientDefault { false }

    override fun rowToRecord(row: ResultRow): GrpcMonitorDataRecord = GrpcMonitorDataRecord(
        host = row[host],
        port = row[port],
        service = row[service],
        tls = row[tls],
        ignoreTLS = row[ignoreTLS],
    )

    override fun insert(monitorId: ULong, data: MonitorData) {
        insert {
            it[id] = monitorId
            it.write(data as GrpcMonitorDataRecord)
        }
    }

    override fun update(monitorId: ULong, data: MonitorData) {
        update({ id eq monitorId }) { it.write(data as GrpcMonitorDataRecord) }
    }

    private fun UpdateBuilder<*>.write(data: GrpcMonitorDataRecord) {
        this[GrpcMonitorData.host] = data.host
        this[GrpcMonitorData.port] = data.port
        this[GrpcMonitorData.service] = data.service
        this[GrpcMonitorData.tls] = data.tls
        this[GrpcMonitorData.ignoreTLS] = data.ignoreTLS
    }

    init {
        registerTable(this)
    }
}

data class GrpcMonitorDataRecord(
    @get:NotBlank
    @get:Size(min = Database.MIN_HOST_LENGTH, max = Database.MAX_HOST_LENGTH)
    @get:Pattern(regexp = Database.HOST_REGEX)
    val host: String,
    @get:NotNull
    @get:Min(Database.MIN_PORT)
    @get:Max(Database.MAX_PORT)
    val port: Int,
    /** Without one, the health of the whole server is checked */
    @get:Size(max = Database.MAX_GRPC_SERVICE_LENGTH)
    val service: String? = null,
    @get:NotNull
    val tls: Boolean = false,
    /** Accept any certificate */
    @get:NotNull
    val ignoreTLS: Boolean = false,
) : MonitorData(MonitorType.GRPC)
