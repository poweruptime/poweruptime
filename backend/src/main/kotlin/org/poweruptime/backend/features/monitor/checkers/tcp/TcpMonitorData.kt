package org.poweruptime.backend.features.monitor.checkers.tcp

import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.update
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.core.MonitorDataTable
import org.poweruptime.backend.features.monitor.model.MonitorType

object TcpMonitorData : MonitorDataTable(MonitorType.TCP) {
    val host = varchar("tcp_host", Database.MAX_HOST_LENGTH)
    val port = integer("tcp_port")

    override fun rowToRecord(row: ResultRow): TcpMonitorDataRecord = TcpMonitorDataRecord(
        host = row[host],
        port = row[port],
    )

    override fun insert(monitorId: ULong, data: MonitorData) {
        data as TcpMonitorDataRecord

        insert {
            it[id] = monitorId
            it[host] = data.host
            it[port] = data.port
        }
    }

    override fun update(monitorId: ULong, data: MonitorData) {
        data as TcpMonitorDataRecord

        update({ id eq monitorId }) {
            it[TcpMonitorData.host] = data.host
            it[TcpMonitorData.port] = data.port
        }
    }

    init {
        registerTable(this)
    }
}

data class TcpMonitorDataRecord(
    @get:NotBlank
    @get:Size(min = Database.MIN_HOST_LENGTH, max = Database.MAX_HOST_LENGTH)
    @get:Pattern(regexp = Database.HOST_REGEX)
    val host: String,
    @get:NotNull
    @get:Min(Database.MIN_PORT)
    @get:Max(Database.MAX_PORT)
    val port: Int,
) : MonitorData(MonitorType.TCP)
