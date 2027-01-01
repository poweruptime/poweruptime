package org.poweruptime.backend.features.fileUpload

import org.junit.jupiter.api.Test
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.HttpHeaders
import org.springframework.mock.web.MockMultipartFile
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.get

class FileIntegrationTest(@Autowired private val mockMvc: MockMvc, @Autowired private val files: FileService) :
    BaseTestWithReusingContainers() {
    @Test
    fun `uploaded files can be cached, missing files can not`() {
        files.init()
        val file = files.store(MockMultipartFile("file", "logo.png", "image/png", byteArrayOf(1, 2, 3)))

        mockMvc.get("/v1/public/file/${file.fileId}").andExpect {
            status { isOk() }
            header { string(HttpHeaders.CACHE_CONTROL, "max-age=31536000, public, immutable") }
        }
        mockMvc.get("/v1/public/file/unknown").andExpect {
            status { isNotFound() }
            header { string(HttpHeaders.CACHE_CONTROL, "no-cache, no-store, max-age=0, must-revalidate") }
        }
    }
}
