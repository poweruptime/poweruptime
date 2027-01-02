package org.poweruptime.backend.core

import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.jetbrains.exposed.v1.core.EntityIDColumnType
import org.jetbrains.exposed.v1.core.ULongColumnType
import org.junit.jupiter.api.Test
import org.poweruptime.backend.SchemaHelper
import org.poweruptime.backend.core.models.BigintColumnType

class IdColumnTypeTest {
    @Test
    fun `test no column is sent as NUMERIC, because that can't use an index`() {
        val columns = SchemaHelper().tables.flatMap { it.columns }.filter {
            val type = it.columnType
            type is ULongColumnType || (type is EntityIDColumnType<*> && type.idColumn.columnType is ULongColumnType)
        }

        assertThat(columns).isEmpty()
    }

    @Test
    fun `test ids are sent as BIGINT`() {
        assertThat(BigintColumnType().notNullValueToDB(42UL)).isEqualTo(42L)
        assertThat(BigintColumnType().valueFromDB(42L)).isEqualTo(42UL)
        assertThatThrownBy { BigintColumnType().notNullValueToDB(ULong.MAX_VALUE) }
            .isInstanceOf(IllegalArgumentException::class.java)
    }
}
