package org.poweruptime.backend.features.deadLetter

import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.jupiter.api.Test
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ClearInitDatabase
import org.poweruptime.backend.core.MockAdmin
import org.poweruptime.backend.core.MockUser
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.delete
import org.springframework.test.web.servlet.get

class DeadLetterIntegrationTest(@Autowired private val mvc: MockMvc) : BaseTestWithReusingContainers() {
    @Test
    @MockUser
    fun `test only for admins`() {
        mvc.get("/v1/dead-letter").andExpect { status { isForbidden() } }
    }

    @Test
    @ClearInitDatabase
    @MockAdmin
    fun `test list and delete`() {
        val publicId = transaction {
            DeadLetter.insert {
                it[queue] = "test-queue"
                it[exchange] = "test-exchange"
                it[body] = "test-body"
            }[DeadLetter.publicId]
        }

        mvc.get("/v1/dead-letter").andExpect {
            status { isOk() }
            jsonPath("$.length()") { value(1) }
            jsonPath("$[0].id") { value(publicId) }
            jsonPath("$[0].body") { value("test-body") }
        }

        mvc.delete("/v1/dead-letter/$publicId").andExpect { status { isOk() } }

        mvc.get("/v1/dead-letter").andExpect {
            status { isOk() }
            jsonPath("$.length()") { value(0) }
        }
    }
}
