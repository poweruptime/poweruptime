package org.poweruptime.backend.features.statusPage.model

import org.jetbrains.exposed.v1.core.ResultRow
import org.poweruptime.backend.core.models.BigintIdTable
import org.poweruptime.backend.core.models.HasPosition
import org.poweruptime.backend.core.models.HasPublicId
import org.poweruptime.backend.core.models.bigint
import org.poweruptime.backend.core.models.nanoId
import org.poweruptime.backend.core.models.position
import org.poweruptime.backend.core.utils.NANO_ID_MAX_LENGTH
import org.poweruptime.backend.features.monitor.model.Monitor
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.rowToMonitorRecord

object StatusPageGroupMonitor : BigintIdTable("status_page_group_monitor"), HasPublicId, HasPosition {
    override val publicId = nanoId("public_id", NANO_ID_MAX_LENGTH)
    override val position = position()

    val statusPageId = bigint("status_page_id").references(StatusPage.id).index()
    val groupId = bigint("status_page_group_id").references(StatusPageGroup.id).index()
    val monitorId = bigint("monitor_id").references(Monitor.id).index()

    init {
        index(true, statusPageId, monitorId)
    }
}

data class StatusPageGroupMonitorRecord(
    val id: ULong,
    val publicId: String,
    val position: Int?,
    val statusPageId: ULong,
    val groupId: ULong,
    val monitorId: ULong,
)

data class StatusPageGroupMonitorJoinMonitorRecord(
    val groupMonitor: StatusPageGroupMonitorRecord,
    val monitor: MonitorRecord,
)

fun StatusPageGroupMonitor.rowToStatusPageGroupMonitorRecord(row: ResultRow): StatusPageGroupMonitorRecord =
    StatusPageGroupMonitorRecord(
        id = row[id].value,
        publicId = row[publicId],
        position = row[position],
        statusPageId = row[statusPageId],
        groupId = row[groupId],
        monitorId = row[monitorId],
    )

fun StatusPageGroupMonitor.rowToStatusPageGroupMonitorJoinMonitorRecord(
    row: ResultRow,
): StatusPageGroupMonitorJoinMonitorRecord = StatusPageGroupMonitorJoinMonitorRecord(
    groupMonitor = StatusPageGroupMonitor.rowToStatusPageGroupMonitorRecord(row),
    monitor = Monitor.rowToMonitorRecord(row),
)
