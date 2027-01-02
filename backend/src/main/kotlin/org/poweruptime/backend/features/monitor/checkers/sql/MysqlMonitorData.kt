package org.poweruptime.backend.features.monitor.checkers.sql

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

object MysqlMonitorData : MonitorDataTable(MonitorType.MYSQL) {
    val host = varchar("mysql_host", Database.MAX_HOST_LENGTH)
    val port = integer("mysql_port")
    val database = varchar("mysql_database", Database.MAX_DATABASE_NAME_LENGTH).nullable()
    val username = varchar("mysql_username", Database.MAX_BASIC_AUTH_LENGTH)
    val password = varchar("mysql_password", Database.MAX_BASIC_AUTH_LENGTH).nullable()
    val query = varchar("mysql_query", Database.MAX_SQL_QUERY_LENGTH).nullable()
    val tls = bool("mysql_tls").clientDefault { false }
    val ignoreTLS = bool("mysql_ignore_tls").clientDefault { false }

    override fun rowToRecord(row: ResultRow): MysqlMonitorDataRecord = MysqlMonitorDataRecord(
        host = row[host],
        port = row[port],
        database = row[database],
        username = row[username],
        password = row[password],
        query = row[query],
        tls = row[tls],
        ignoreTLS = row[ignoreTLS],
    )

    override fun insert(monitorId: ULong, data: MonitorData) {
        insert {
            it[id] = monitorId
            it.write(data as MysqlMonitorDataRecord)
        }
    }

    override fun update(monitorId: ULong, data: MonitorData) {
        update({ id eq monitorId }) { it.write(data as MysqlMonitorDataRecord) }
    }

    private fun UpdateBuilder<*>.write(data: MysqlMonitorDataRecord) {
        this[MysqlMonitorData.host] = data.host
        this[MysqlMonitorData.port] = data.port
        this[MysqlMonitorData.database] = data.database
        this[MysqlMonitorData.username] = data.username
        this[MysqlMonitorData.password] = data.password
        this[MysqlMonitorData.query] = data.query
        this[MysqlMonitorData.tls] = data.tls
        this[MysqlMonitorData.ignoreTLS] = data.ignoreTLS
    }

    init {
        registerTable(this)
    }
}

data class MysqlMonitorDataRecord(
    @get:NotBlank
    @get:Size(min = Database.MIN_HOST_LENGTH, max = Database.MAX_HOST_LENGTH)
    @get:Pattern(regexp = Database.HOST_REGEX)
    override val host: String,
    @get:NotNull
    @get:Min(Database.MIN_PORT)
    @get:Max(Database.MAX_PORT)
    override val port: Int,
    @get:Size(max = Database.MAX_DATABASE_NAME_LENGTH)
    @get:Pattern(regexp = Database.DATABASE_NAME_REGEX)
    override val database: String? = null,
    @get:NotBlank
    @get:Size(max = Database.MAX_BASIC_AUTH_LENGTH)
    override val username: String,
    @get:Size(max = Database.MAX_BASIC_AUTH_LENGTH)
    override val password: String? = null,
    /** Has to run without an error. Without one, signing in is enough. */
    @get:Size(max = Database.MAX_SQL_QUERY_LENGTH)
    override val query: String? = null,
    @get:NotNull
    override val tls: Boolean = false,
    /** Accept any certificate */
    @get:NotNull
    override val ignoreTLS: Boolean = false,
) : MonitorData(MonitorType.MYSQL),
    SqlMonitorDataRecord
