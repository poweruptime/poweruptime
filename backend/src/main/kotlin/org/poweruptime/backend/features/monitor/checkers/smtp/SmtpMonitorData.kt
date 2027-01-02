package org.poweruptime.backend.features.monitor.checkers.smtp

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
import org.poweruptime.backend.core.models.enumerationByCode
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.core.MonitorDataTable
import org.poweruptime.backend.features.monitor.model.MonitorType

object SmtpMonitorData : MonitorDataTable(MonitorType.SMTP) {
    val host = varchar("smtp_host", Database.MAX_HOST_LENGTH)
    val port = integer("smtp_port")
    val security = enumerationByCode<SmtpMonitorDataSecurity>("smtp_security")
    val ignoreTLS = bool("smtp_ignore_tls").clientDefault { false }
    val certificateValidDaysLeft = long("smtp_certificate_valid_days_left").nullable()

    override fun rowToRecord(row: ResultRow): SmtpMonitorDataRecord = SmtpMonitorDataRecord(
        host = row[host],
        port = row[port],
        security = row[security],
        ignoreTLS = row[ignoreTLS],
        certificateValidDaysLeft = row[certificateValidDaysLeft],
    )

    override fun insert(monitorId: ULong, data: MonitorData) {
        insert {
            it[id] = monitorId
            it.write(data as SmtpMonitorDataRecord)
        }
    }

    override fun update(monitorId: ULong, data: MonitorData) {
        update({ id eq monitorId }) { it.write(data as SmtpMonitorDataRecord) }
    }

    private fun UpdateBuilder<*>.write(data: SmtpMonitorDataRecord) {
        this[SmtpMonitorData.host] = data.host
        this[SmtpMonitorData.port] = data.port
        this[SmtpMonitorData.security] = data.security
        this[SmtpMonitorData.ignoreTLS] = data.ignoreTLS
        this[SmtpMonitorData.certificateValidDaysLeft] = data.certificateValidDaysLeft
    }

    init {
        registerTable(this)
    }
}

data class SmtpMonitorDataRecord(
    @get:NotBlank
    @get:Size(min = Database.MIN_HOST_LENGTH, max = Database.MAX_HOST_LENGTH)
    @get:Pattern(regexp = Database.HOST_REGEX)
    val host: String,
    @get:NotNull
    @get:Min(Database.MIN_PORT)
    @get:Max(Database.MAX_PORT)
    val port: Int,
    @get:NotNull
    val security: SmtpMonitorDataSecurity,
    /** Accept any certificate */
    @get:NotNull
    val ignoreTLS: Boolean = false,
    @get:Min(Database.MIN_VALID_DAYS_LEFT)
    @get:Max(Database.MAX_VALID_DAYS_LEFT)
    val certificateValidDaysLeft: Long? = null,
) : MonitorData(MonitorType.SMTP)
