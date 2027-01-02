package org.poweruptime.backend.features.info.versionChecker

import org.jetbrains.exposed.v1.core.ResultRow
import org.poweruptime.backend.core.models.BigintIdTable
import org.poweruptime.backend.core.utils.Database

object VersionCheckMail : BigintIdTable("version_check_mail") {
    val puVersion = varchar("pu_version", Database.MAX_PU_VERSION_LENGTH).uniqueIndex()
}

data class VersionCheckMailRecord(val id: ULong, val puVersion: String)

fun VersionCheckMail.rowToVersionCheckMailRecord(row: ResultRow): VersionCheckMailRecord = VersionCheckMailRecord(
    id = row[id].value,
    puVersion = row[puVersion],
)
