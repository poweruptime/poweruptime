package org.poweruptime.backend.features.monitor.checkers.mqtt

import com.fasterxml.jackson.annotation.JsonIgnore
import jakarta.validation.constraints.AssertTrue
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

object MqttMonitorData : MonitorDataTable(MonitorType.MQTT) {
    val host = varchar("mqtt_host", Database.MAX_HOST_LENGTH)
    val port = integer("mqtt_port")
    val username = varchar("mqtt_username", Database.MAX_BASIC_AUTH_LENGTH).nullable()
    val password = varchar("mqtt_password", Database.MAX_BASIC_AUTH_LENGTH).nullable()
    val tls = bool("mqtt_tls").clientDefault { false }
    val ignoreTLS = bool("mqtt_ignore_tls").clientDefault { false }

    override fun rowToRecord(row: ResultRow): MqttMonitorDataRecord = MqttMonitorDataRecord(
        host = row[host],
        port = row[port],
        username = row[username],
        password = row[password],
        tls = row[tls],
        ignoreTLS = row[ignoreTLS],
    )

    override fun insert(monitorId: ULong, data: MonitorData) {
        insert {
            it[id] = monitorId
            it.write(data as MqttMonitorDataRecord)
        }
    }

    override fun update(monitorId: ULong, data: MonitorData) {
        update({ id eq monitorId }) { it.write(data as MqttMonitorDataRecord) }
    }

    private fun UpdateBuilder<*>.write(data: MqttMonitorDataRecord) {
        this[MqttMonitorData.host] = data.host
        this[MqttMonitorData.port] = data.port
        this[MqttMonitorData.username] = data.username
        this[MqttMonitorData.password] = data.password
        this[MqttMonitorData.tls] = data.tls
        this[MqttMonitorData.ignoreTLS] = data.ignoreTLS
    }

    init {
        registerTable(this)
    }
}

data class MqttMonitorDataRecord(
    @get:NotBlank
    @get:Size(min = Database.MIN_HOST_LENGTH, max = Database.MAX_HOST_LENGTH)
    @get:Pattern(regexp = Database.HOST_REGEX)
    val host: String,
    @get:NotNull
    @get:Min(Database.MIN_PORT)
    @get:Max(Database.MAX_PORT)
    val port: Int,
    @get:Size(max = Database.MAX_BASIC_AUTH_LENGTH)
    val username: String? = null,
    @get:Size(max = Database.MAX_BASIC_AUTH_LENGTH)
    val password: String? = null,
    @get:NotNull
    val tls: Boolean = false,
    /** Accept any certificate */
    @get:NotNull
    val ignoreTLS: Boolean = false,
) : MonitorData(MonitorType.MQTT) {
    /** MQTT doesn't know passwords without a username */
    @get:JsonIgnore
    @get:AssertTrue(message = "A password needs a username")
    val isPasswordAllowed: Boolean get() = password == null || username != null
}
