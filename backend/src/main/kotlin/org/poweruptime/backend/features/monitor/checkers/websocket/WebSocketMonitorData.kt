package org.poweruptime.backend.features.monitor.checkers.websocket

import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import kotlinx.serialization.json.Json
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.statements.UpdateBuilder
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.update
import org.jetbrains.exposed.v1.json.jsonb
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.features.monitor.checkers.http.HttpHeader
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.core.MonitorDataTable
import org.poweruptime.backend.features.monitor.model.MonitorType

object WebSocketMonitorData : MonitorDataTable(MonitorType.WEBSOCKET) {
    val url = varchar("websocket_url", Database.MAX_URL_LENGTH)
    val headers = jsonb<List<HttpHeader>>("websocket_headers", Json.Default)
    val ignoreTLS = bool("websocket_ignore_tls").clientDefault { false }

    override fun rowToRecord(row: ResultRow): WebSocketMonitorDataRecord = WebSocketMonitorDataRecord(
        url = row[url],
        headers = row[headers],
        ignoreTLS = row[ignoreTLS],
    )

    override fun insert(monitorId: ULong, data: MonitorData) {
        insert {
            it[id] = monitorId
            it.write(data as WebSocketMonitorDataRecord)
        }
    }

    override fun update(monitorId: ULong, data: MonitorData) {
        update({ id eq monitorId }) { it.write(data as WebSocketMonitorDataRecord) }
    }

    private fun UpdateBuilder<*>.write(data: WebSocketMonitorDataRecord) {
        this[WebSocketMonitorData.url] = data.url
        this[WebSocketMonitorData.headers] = data.headers
        this[WebSocketMonitorData.ignoreTLS] = data.ignoreTLS
    }

    init {
        registerTable(this)
    }
}

data class WebSocketMonitorDataRecord(
    @get:NotBlank
    @get:Size(max = Database.MAX_URL_LENGTH)
    @get:Pattern(regexp = Database.WEBSOCKET_URL_REGEX)
    val url: String,
    @get:Valid
    @get:Size(max = Database.MAX_HTTP_HEADERS)
    val headers: List<HttpHeader> = emptyList(),
    /** Accept any certificate */
    @get:NotNull
    val ignoreTLS: Boolean = false,
) : MonitorData(MonitorType.WEBSOCKET)
