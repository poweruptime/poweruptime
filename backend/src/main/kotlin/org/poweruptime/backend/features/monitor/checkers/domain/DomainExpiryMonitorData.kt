package org.poweruptime.backend.features.monitor.checkers.domain

import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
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

object DomainExpiryMonitorData : MonitorDataTable(MonitorType.DOMAIN_EXPIRY) {
    val domain = varchar("domain_expiry_domain", Database.MAX_DOMAIN_LENGTH)
    val validDaysLeft = long("domain_expiry_valid_days_left").nullable()

    override fun rowToRecord(row: ResultRow): DomainExpiryMonitorDataRecord = DomainExpiryMonitorDataRecord(
        domain = row[domain],
        validDaysLeft = row[validDaysLeft],
    )

    override fun insert(monitorId: ULong, data: MonitorData) {
        insert {
            it[id] = monitorId
            it.write(data as DomainExpiryMonitorDataRecord)
        }
    }

    override fun update(monitorId: ULong, data: MonitorData) {
        update({ id eq monitorId }) { it.write(data as DomainExpiryMonitorDataRecord) }
    }

    private fun UpdateBuilder<*>.write(data: DomainExpiryMonitorDataRecord) {
        this[DomainExpiryMonitorData.domain] = data.domain
        this[DomainExpiryMonitorData.validDaysLeft] = data.validDaysLeft
    }

    init {
        registerTable(this)
    }
}

data class DomainExpiryMonitorDataRecord(
    @get:NotBlank
    @get:Size(max = Database.MAX_DOMAIN_LENGTH)
    @get:Pattern(regexp = Database.REGISTERED_DOMAIN_REGEX)
    val domain: String,
    @get:Min(Database.MIN_VALID_DAYS_LEFT)
    @get:Max(Database.MAX_VALID_DAYS_LEFT)
    val validDaysLeft: Long? = null,
) : MonitorData(MonitorType.DOMAIN_EXPIRY)
