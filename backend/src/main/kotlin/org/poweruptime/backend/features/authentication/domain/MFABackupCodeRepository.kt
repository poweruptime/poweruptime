package org.poweruptime.backend.features.authentication.domain

import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.update
import org.poweruptime.backend.features.authentication.model.MFABackupCode
import org.poweruptime.backend.features.authentication.model.MFABackupCodeRecord
import org.poweruptime.backend.features.authentication.model.rowToMFABackupCodeRecord

fun MFABackupCode.findByMFAId(mfaId: ULong): List<MFABackupCodeRecord> = selectAll()
    .where {
        MFABackupCode.mfaId eq mfaId
    }.map {
        rowToMFABackupCodeRecord(it)
    }

/** @return false if the code was already used, for example by another login at the same time */
fun MFABackupCode.useCodeById(id: ULong): Boolean =
    update({ (MFABackupCode.id eq id) and (valid eq true) }) { it[valid] = false } == 1

fun MFABackupCode.countValidByMFAId(mfaId: ULong): Int = selectAll()
    .where { (MFABackupCode.mfaId eq mfaId) and (valid eq true) }
    .count()
    .toInt()
