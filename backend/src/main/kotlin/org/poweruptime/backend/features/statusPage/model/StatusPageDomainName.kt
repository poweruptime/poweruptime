package org.poweruptime.backend.features.statusPage.model

import org.jetbrains.exposed.v1.core.ResultRow
import org.poweruptime.backend.core.models.BigintIdTable
import org.poweruptime.backend.core.models.HasModifiers
import org.poweruptime.backend.core.models.HasName
import org.poweruptime.backend.core.models.bigint
import org.poweruptime.backend.core.models.createdAt
import org.poweruptime.backend.core.models.name
import org.poweruptime.backend.core.models.updatedAt
import org.poweruptime.backend.core.utils.Database
import java.time.Instant

object StatusPageDomainName : BigintIdTable("status_page_domain_name"), HasModifiers, HasName {
    override val createdAt = createdAt()
    override val updatedAt = updatedAt()
    override val name = name(
        length = Database.MAX_DOMAIN_LENGTH,
    ).uniqueIndex()

    val statusPageId = bigint("status_page_id").references(StatusPage.id).index()
}

data class StatusPageDomainNameRecord(
    val id: ULong,
    val createdAt: Instant,
    val updatedAt: Instant,
    val name: String,
    val statusPageId: ULong,
)

fun StatusPageDomainName.rowToStatusPageDomainNameRecord(row: ResultRow): StatusPageDomainNameRecord =
    StatusPageDomainNameRecord(
        id = row[id].value,
        createdAt = row[createdAt],
        updatedAt = row[updatedAt],
        name = row[name],
        statusPageId = row[statusPageId],
    )
