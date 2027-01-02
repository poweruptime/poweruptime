package org.poweruptime.backend.core.models

import org.jetbrains.exposed.v1.core.Column
import org.jetbrains.exposed.v1.core.ColumnType
import org.jetbrains.exposed.v1.core.Table
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.dao.id.IdTable

/**
 * An unsigned id that is stored and also sent as BIGINT.
 *
 * Exposed's own `ulong` is sent as NUMERIC. PostgreSQL then converts the column of every row to compare them and can't
 * use an index, so even reading one row by its primary key reads the whole table.
 */
class BigintColumnType : ColumnType<ULong>() {
    override fun sqlType(): String = "BIGINT"

    override fun notNullValueToDB(value: ULong): Any {
        require(value <= Long.MAX_VALUE.toULong()) { "Value out of range: $value" }
        return value.toLong()
    }

    override fun valueFromDB(value: Any): ULong = when (value) {
        is ULong -> value
        is Number -> value.toLong().toULong()
        else -> error("Cannot convert ${value::class.qualifiedName} to an id")
    }
}

/** Use this instead of `ulong`, see [BigintColumnType] */
fun Table.bigint(name: String): Column<ULong> = registerColumn(name, BigintColumnType())

/** Use this instead of `ULongIdTable`, see [BigintColumnType] */
open class BigintIdTable(name: String, columnName: String = "id") : IdTable<ULong>(name) {
    final override val id: Column<EntityID<ULong>> = bigint(columnName).autoIncrement().entityId()
    final override val primaryKey = PrimaryKey(id)
}
