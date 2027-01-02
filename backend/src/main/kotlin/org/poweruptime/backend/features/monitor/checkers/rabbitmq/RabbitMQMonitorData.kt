package org.poweruptime.backend.features.monitor.checkers.rabbitmq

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

object RabbitMQMonitorData : MonitorDataTable(MonitorType.RABBITMQ) {
    val host = varchar("rabbitmq_host", Database.MAX_HOST_LENGTH)
    val port = integer("rabbitmq_port")
    val virtualHost = varchar("rabbitmq_virtual_host", Database.MAX_VIRTUAL_HOST_LENGTH)
    val username = varchar("rabbitmq_username", Database.MAX_BASIC_AUTH_LENGTH)
    val password = varchar("rabbitmq_password", Database.MAX_BASIC_AUTH_LENGTH).nullable()
    val tls = bool("rabbitmq_tls").clientDefault { false }
    val ignoreTLS = bool("rabbitmq_ignore_tls").clientDefault { false }

    override fun rowToRecord(row: ResultRow): RabbitMQMonitorDataRecord = RabbitMQMonitorDataRecord(
        host = row[host],
        port = row[port],
        virtualHost = row[virtualHost],
        username = row[username],
        password = row[password],
        tls = row[tls],
        ignoreTLS = row[ignoreTLS],
    )

    override fun insert(monitorId: ULong, data: MonitorData) {
        insert {
            it[id] = monitorId
            it.write(data as RabbitMQMonitorDataRecord)
        }
    }

    override fun update(monitorId: ULong, data: MonitorData) {
        update({ id eq monitorId }) { it.write(data as RabbitMQMonitorDataRecord) }
    }

    private fun UpdateBuilder<*>.write(data: RabbitMQMonitorDataRecord) {
        this[RabbitMQMonitorData.host] = data.host
        this[RabbitMQMonitorData.port] = data.port
        this[RabbitMQMonitorData.virtualHost] = data.virtualHost
        this[RabbitMQMonitorData.username] = data.username
        this[RabbitMQMonitorData.password] = data.password
        this[RabbitMQMonitorData.tls] = data.tls
        this[RabbitMQMonitorData.ignoreTLS] = data.ignoreTLS
    }

    init {
        registerTable(this)
    }
}

data class RabbitMQMonitorDataRecord(
    @get:NotBlank
    @get:Size(min = Database.MIN_HOST_LENGTH, max = Database.MAX_HOST_LENGTH)
    @get:Pattern(regexp = Database.HOST_REGEX)
    val host: String,
    @get:NotNull
    @get:Min(Database.MIN_PORT)
    @get:Max(Database.MAX_PORT)
    val port: Int,
    @get:NotBlank
    @get:Size(max = Database.MAX_VIRTUAL_HOST_LENGTH)
    val virtualHost: String,
    @get:NotBlank
    @get:Size(max = Database.MAX_BASIC_AUTH_LENGTH)
    val username: String,
    @get:Size(max = Database.MAX_BASIC_AUTH_LENGTH)
    val password: String? = null,
    @get:NotNull
    val tls: Boolean = false,
    /** Accept any certificate */
    @get:NotNull
    val ignoreTLS: Boolean = false,
) : MonitorData(MonitorType.RABBITMQ)
