package org.poweruptime.backend.features.monitor.checkers.icmp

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

object IcmpMonitorData : MonitorDataTable(MonitorType.ICMP) {
    val host = varchar("icmp_host", Database.MAX_HOST_LENGTH)

    override fun rowToRecord(row: ResultRow): IcmpMonitorDataRecord = IcmpMonitorDataRecord(
        host = row[host],
    )

    override fun insert(monitorId: ULong, data: MonitorData) {
        insert {
            it[id] = monitorId
            it.write(data as IcmpMonitorDataRecord)
        }
    }

    override fun update(monitorId: ULong, data: MonitorData) {
        update({ id eq monitorId }) { it.write(data as IcmpMonitorDataRecord) }
    }

    private fun UpdateBuilder<*>.write(data: IcmpMonitorDataRecord) {
        this[IcmpMonitorData.host] = data.host
    }

    init {
        registerTable(this)
    }
}

data class IcmpMonitorDataRecord(
    @get:NotBlank
    @get:Size(min = Database.MIN_HOST_LENGTH, max = Database.MAX_HOST_LENGTH)
    @get:Pattern(regexp = Database.HOST_REGEX)
    val host: String,
) : MonitorData(MonitorType.ICMP)
