package org.poweruptime.backend.monitor

import org.assertj.core.api.Assertions.assertThat
import org.hamcrest.Matchers.containsInAnyOrder
import org.hamcrest.Matchers.hasItem
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Nested
import org.junit.jupiter.api.Test
import org.poweruptime.backend.configuration.toJSON
import org.poweruptime.backend.core.*
import org.poweruptime.backend.core.utils.NANO_ID_SMALL_LENGTH
import org.poweruptime.backend.core.utils.RandomGenerator
import org.poweruptime.backend.features.info.instanceSetting.InstanceSettingService
import org.poweruptime.backend.features.monitor.checkers.dns.DnsMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.dns.DnsMonitorDataType
import org.poweruptime.backend.features.monitor.checkers.domain.DomainExpiryMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.grpc.GrpcMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.http.HttpHeader
import org.poweruptime.backend.features.monitor.checkers.http.HttpJsonAssertion
import org.poweruptime.backend.features.monitor.checkers.http.HttpJsonAssertionOperator
import org.poweruptime.backend.features.monitor.checkers.http.HttpMonitorDataAuthType
import org.poweruptime.backend.features.monitor.checkers.http.HttpMonitorDataContentType
import org.poweruptime.backend.features.monitor.checkers.http.HttpMonitorDataMethod
import org.poweruptime.backend.features.monitor.checkers.http.HttpMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.icmp.IcmpMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.mqtt.MqttMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.push.PushMonitorData
import org.poweruptime.backend.features.monitor.checkers.push.PushMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.rabbitmq.RabbitMQMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.redis.RedisMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.smtp.SmtpMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.smtp.SmtpMonitorDataSecurity
import org.poweruptime.backend.features.monitor.checkers.sql.MysqlMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.sql.PostgresqlMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.ssl.SSLCertificateMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.tcp.TcpMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.websocket.WebSocketMonitorDataRecord
import org.poweruptime.backend.features.monitor.dto.MonitorFullResponse
import org.poweruptime.backend.features.monitor.service.CheckResultService
import org.poweruptime.backend.features.notification.NotificationListener
import org.poweruptime.backend.features.notification.model.SubNotificationJoinMethodRecord
import org.poweruptime.backend.features.notification.service.NotificationService
import org.poweruptime.backend.features.notification.service.SubNotificationService
import org.poweruptime.backend.features.team.dto.TeamResponse
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.MediaType
import org.springframework.test.web.servlet.*
import java.time.Instant

class MonitorIntegrationTests(
    @Autowired val mockMvc: MockMvc,
    @Autowired val instanceSettingService: InstanceSettingService,
) : BaseTestWithReusingContainers() {
    private val dnsMonitorCheckerData = DnsMonitorDataRecord(
        host = "playground.dafnik.me",
        server = "9.9.9.9",
        port = 53,
        type = DnsMonitorDataType.CNAME,
        matches = listOf("dfx-common.pages.dafnik.dev."),
    )

    private fun monitorCheckers() = listOf(
        dnsMonitorCheckerData,
        HttpMonitorDataRecord(
            url = "https://expired.badssl.com/",
            method = HttpMonitorDataMethod.GET,
            contentType = HttpMonitorDataContentType.JSON,
            ignoreTLS = true,
            allowedStatusCodeRanges = listOf("200 - 299"),
            domainExpiry = true,
            domainValidDaysLeft = 30,
        ),
        HttpMonitorDataRecord(
            url = "https://example.com/api(1)",
            method = HttpMonitorDataMethod.POST,
            contentType = HttpMonitorDataContentType.JSON,
            allowedStatusCodeRanges = listOf("200 - 299"),
            searchTerm = "error",
            searchTermInverted = true,
            headers = listOf(HttpHeader("X-Api-Key", "secret")),
            jsonAssertions = listOf(
                HttpJsonAssertion("$.status", HttpJsonAssertionOperator.EQUALS, "ok"),
                HttpJsonAssertion("$.version", HttpJsonAssertionOperator.EXISTS),
            ),
            maxResponseTimeMs = 500,
            authType = HttpMonitorDataAuthType.BEARER,
            bearerToken = "token",
        ),
        TcpMonitorDataRecord(
            host = "1.1.1.1",
            port = 80,
        ),
        PushMonitorDataRecord(
            pushId = RandomGenerator.nanoId(),
        ),
        PushMonitorDataRecord(
            pushId = RandomGenerator.nanoId(),
            gracePeriodSeconds = 600,
            cron = "0 2 * * *",
        ),
        SSLCertificateMonitorDataRecord(
            url = "https://dafnik.me",
            validDaysLeft = 30,
        ),
        IcmpMonitorDataRecord(host = "::1"),
        DomainExpiryMonitorDataRecord(domain = "example.com", validDaysLeft = 30),
        SmtpMonitorDataRecord("mail", 587, SmtpMonitorDataSecurity.STARTTLS, certificateValidDaysLeft = 7),
        WebSocketMonitorDataRecord("wss://example.com/chat", listOf(HttpHeader("X-Token", "a")), ignoreTLS = true),
        GrpcMonitorDataRecord("grpc", 50051, service = "a.b.C", tls = true),
        PostgresqlMonitorDataRecord("db", 5432, "app", "user", "secret", "SELECT 2", tls = true, ignoreTLS = true),
        MysqlMonitorDataRecord("db", 3306, username = "user"),
        RedisMonitorDataRecord("cache", 6379, password = "secret"),
        RabbitMQMonitorDataRecord("queue", 5672, "/", "user", "secret"),
        MqttMonitorDataRecord("broker", 1883, "user", "secret", tls = true),
    )

    @Test
    @MockAdmin
    @ClearInitDatabase
    fun `only changes of its schedule let a push monitor start over`() {
        val monitorId = "6XSKoPbRhSsb"
        fun save(data: PushMonitorDataRecord): Instant? {
            mockMvc.put("/v1/monitor") {
                contentType = MediaType.APPLICATION_JSON
                content = ModelFactory.getUpdateMonitorDto(monitorId, data).toJSON()
            }.andExpect { status { isOk() } }
            return transaction {
                PushMonitorData.selectAll().where { PushMonitorData.pushId eq data.pushId }
                    .single()[PushMonitorData.cronSince]
            }
        }

        val push = PushMonitorDataRecord(RandomGenerator.nanoId(NANO_ID_SMALL_LENGTH), cron = "0 2 * * *")
        val since = save(push)
        assertThat(since).isNotNull()
        assertThat(save(push.copy(gracePeriodSeconds = 60))).isEqualTo(since)
        assertThat(save(push.copy(cron = "0 3 * * *"))).isAfter(since)
    }

    @Test
    @MockAdmin
    fun `tells if the expiry of a domain can be checked`() {
        mockMvc.get("/v1/monitor/domain-expiry?host=10.0.0.1").andExpect {
            status { isOk() }
            jsonPath("$.status") { value("NO_DOMAIN") }
            jsonPath("$.domain") { value(null) }
        }
    }

    @Test
    fun `only users can look up domains`() {
        mockMvc.get("/v1/monitor/domain-expiry?host=10.0.0.1").andExpect { status { is4xxClientError() } }
    }

    @Nested
    inner class NotificationMethodsOfMonitor(
        @Autowired private val checkResultService: CheckResultService,
        @Autowired private val notificationService: NotificationService,
        @Autowired private val subNotificationService: SubNotificationService,
    ) {
        private val monitorId = "6XSKoPbRhSsb"
        private val methodId = "UoKSMt62oFcX"
        private val otherMethodId = "gs7jTakASRSp"

        private fun update(vararg methodIds: String) {
            mockMvc.put("/v1/monitor") {
                contentType = MediaType.APPLICATION_JSON
                content = ModelFactory.getUpdateMonitorDto(monitorId, dnsMonitorCheckerData)
                    .copy(notificationMethodIds = methodIds.toList())
                    .toJSON()
            }.andExpect { status { isOk() } }
        }

        private fun expectMethods(vararg methodIds: String) {
            mockMvc.get("/v1/monitor/$monitorId").andExpect {
                status { isOk() }
                jsonPath("$.notificationMethods[*].id") { value(containsInAnyOrder(*methodIds)) }
            }
        }

        private fun createNotification(): List<SubNotificationJoinMethodRecord> {
            // The seeded check result already has a notification.
            val result = checkResultService.getByIdJoinMonitorAndTeam(1uL)
            notificationService.deleteByTeamIdAndOlderThan(result.team.id, Instant.now())
            val notification = notificationService.send(result.monitor.id, result.checkResult).notification
            return subNotificationService.getByNotificationId(notification.id)
        }

        @Test
        @MockUser
        @ClearInitDatabase
        fun `deleted methods stay hidden until restored even after editing the monitor`() {
            update(methodId, otherMethodId)
            expectMethods(methodId, otherMethodId)

            mockMvc.delete("/v1/notification-method/$methodId").andExpect { status { isOk() } }
            expectMethods(otherMethodId)

            update(otherMethodId)
            mockMvc.delete("/v1/notification-method/$methodId/undo").andExpect { status { isOk() } }
            expectMethods(methodId, otherMethodId)
        }

        @Test
        @MockUser
        @ClearInitDatabase
        fun `only non-deleted methods receive new notifications`() {
            update(methodId, otherMethodId)
            mockMvc.delete("/v1/notification-method/$methodId").andExpect { status { isOk() } }

            assertThat(createNotification().map { it.method.publicId }).containsExactly(otherMethodId)
        }

        @Test
        @MockUser
        @ClearInitDatabase
        fun `deleting a method prevents delivery of queued notifications`(@Autowired listener: NotificationListener) {
            update(methodId)
            val id = createNotification().single().subNotification.id
            mockMvc.delete("/v1/notification-method/$methodId").andExpect { status { isOk() } }

            listener.notificationQueueConsumer(id.toString())

            val delivery = subNotificationService.getById(id)
            assertThat(delivery.sentAt).isNull()
            assertThat(delivery.error).isEqualTo("Notification method was deleted")
        }
    }

    @Nested
    @DisplayName("API Get /v1/monitor")
    inner class GetMonitor {
        @Test
        fun `test if secured`() {
            mockMvc.get("/v1/monitor/k6A6bEK7C9pC").andExpect {
                status { isUnauthorized() }
            }
        }

        @Test
        @MockUser(MockUsers.USER3)
        fun `test if secured with wrong team user`() {
            mockMvc.get("/v1/monitor/k6A6bEK7C9pC").andExpect {
                status { isForbidden() }
            }
        }

        @Test
        @MockUser
        fun `test if user fail not found`() {
            mockMvc.get("/v1/monitor/abcdef").andExpect {
                status { isForbidden() }
            }
        }

        @Test
        @MockAdmin
        fun `test if admin fail not found`() {
            mockMvc.get("/v1/monitor/abcefe").andExpect {
                status { isNotFound() }
            }
        }

        @Test
        @MockAdmin
        fun `test success with admin`() {
            mockMvc.get("/v1/monitor/k6A6bEK7C9pC").andExpect {
                status { isOk() }
                content {
                    contentType(MediaType.APPLICATION_JSON)
                    content {
                        jsonPath("$.id") { value("k6A6bEK7C9pC") }
                        jsonPath("$.type") { value("SSL_CERTIFICATE") }
                        jsonPath("$.data._type") { value("SSL_CERTIFICATE") }
                    }
                }
            }
        }

        @Test
        @MockUser
        fun `test success with team admin user`() {
            mockMvc.get("/v1/monitor/k6A6bEK7C9pC").andExpect {
                status { isOk() }
                content {
                    contentType(MediaType.APPLICATION_JSON)
                    content {
                        jsonPath("$.id") { value("k6A6bEK7C9pC") }
                        jsonPath("$.type") { value("SSL_CERTIFICATE") }
                        jsonPath("$.data._type") { value("SSL_CERTIFICATE") }
                    }
                }
            }
        }

        @Test
        @MockUser(MockUsers.USER2)
        fun `test success with team user`() {
            mockMvc.get("/v1/monitor/k6A6bEK7C9pC").andExpect {
                status { isOk() }
                content {
                    contentType(MediaType.APPLICATION_JSON)
                    content {
                        jsonPath("$.id") { value("k6A6bEK7C9pC") }
                        jsonPath("$.type") { value("SSL_CERTIFICATE") }
                        jsonPath("$.data._type") { value("SSL_CERTIFICATE") }
                    }
                }
            }
        }
    }

    @Nested
    @DisplayName("API Get all /v1/monitor")
    inner class GetAllMonitors {
        @Test
        fun `test if secured`() {
            mockMvc.get("/v1/monitor").andExpect {
                status { isUnauthorized() }
            }
        }

        @Test
        @MockUser(MockUsers.USER3)
        @ClearInitDatabase
        fun `test if secured by permissions`() {
            mockMvc.get("/v1/monitor?teamId=4Lxhu5YKWPBr&page=0&size=10").andExpect {
                status { isForbidden() }
            }
        }

        @Test
        @MockAdmin
        @ClearInitDatabase
        fun `test if accessible with admin user`() {
            mockMvc.get("/v1/monitor?teamId=4Lxhu5YKWPBr&page=0&size=10").andExpect {
                status { isOk() }
                content {
                    contentType(MediaType.APPLICATION_JSON)
                    jsonPath("$.data.length()") { value(3) }
                    jsonPath("$.data[0].name") { value("Test SSL Certificate") }
                    jsonPath("$.data[0].team.id") { value("4Lxhu5YKWPBr") }
                    jsonPath("$.data[1].name") { hasItem("Test HTTP") }
                    jsonPath("$.data[1].team.id") { value("4Lxhu5YKWPBr") }
                    jsonPath("$.data[1].oneDayUptime") { value("100%") }
                    jsonPath("$.data[2].name") { hasItem("Test playground CNAME DNS") }
                    jsonPath("$.data[2].team.id") { value("4Lxhu5YKWPBr") }
                }
            }
        }

        @Test
        @MockUser
        @ClearInitDatabase
        fun `test if accessible with team admin`() {
            mockMvc.get("/v1/monitor?teamId=4Lxhu5YKWPBr&page=0&size=10").andExpect {
                status { isOk() }
                content {
                    contentType(MediaType.APPLICATION_JSON)
                    jsonPath("$.data.length()") { value(3) }
                    jsonPath("$.data[0].name") { value("Test SSL Certificate") }
                    jsonPath("$.data[0].team.id") { value("4Lxhu5YKWPBr") }
                    jsonPath("$.data[1].name") { hasItem("Test HTTP") }
                    jsonPath("$.data[1].team.id") { value("4Lxhu5YKWPBr") }
                    jsonPath("$.data[1].oneDayUptime") { value("100%") }
                    jsonPath("$.data[2].name") { hasItem("Test playground CNAME DNS") }
                    jsonPath("$.data[2].team.id") { value("4Lxhu5YKWPBr") }
                }
            }
        }

        @Test
        @MockUser(MockUsers.USER2)
        @ClearInitDatabase
        fun `test if accessible with team user`() {
            mockMvc.get("/v1/monitor?teamId=4Lxhu5YKWPBr&page=0&size=10").andExpect {
                status { isOk() }
                content {
                    contentType(MediaType.APPLICATION_JSON)
                    jsonPath("$.data.length()") { value(3) }
                    jsonPath("$.data[0].name") { value("Test SSL Certificate") }
                    jsonPath("$.data[0].team.id") { value("4Lxhu5YKWPBr") }
                    jsonPath("$.data[1].name") { hasItem("Test HTTP") }
                    jsonPath("$.data[1].team.id") { value("4Lxhu5YKWPBr") }
                    jsonPath("$.data[1].oneDayUptime") { value("100%") }
                    jsonPath("$.data[2].name") { hasItem("Test playground CNAME DNS") }
                    jsonPath("$.data[2].team.id") { value("4Lxhu5YKWPBr") }
                }
            }
        }

        @Test
        @MockUser(MockUsers.USER3)
        @ClearInitDatabase
        fun `test if accessible with other team user`() {
            mockMvc.get("/v1/monitor?teamId=wERfKhghD98U&page=0&size=10").andExpect {
                status { isOk() }
                content {
                    contentType(MediaType.APPLICATION_JSON)
                    jsonPath("$.data.length()") { value(1) }
                    jsonPath("$.data[0].name") { value("Test playground A DNS null matches") }
                    jsonPath("$.data[0].team.id") { value("wERfKhghD98U") }
                    jsonPath("$.data[0].oneDayUptime") { value("100%") }
                }
            }
        }

        @Test
        @MockAdmin
        @ClearInitDatabase
        fun `test if accessible with empty team`() {
            mockMvc.get("/v1/monitor?teamId=5GXzHe8YATsA&page=0&size=10").andExpect {
                status { isOk() }
                content {
                    contentType(MediaType.APPLICATION_JSON)
                    jsonPath("$.data.length()") { value(0) }
                }
            }
        }
    }

    @Nested
    @DisplayName("API Post /v1/monitor")
    inner class CreateMonitor {
        @Test
        fun `test if secured`() {
            mockMvc
                .post("/v1/monitor") {
                    contentType = MediaType.APPLICATION_JSON
                    content = ModelFactory.getCreateMonitorDto(dnsMonitorCheckerData).toJSON()
                }.andExpect {
                    status { isUnauthorized() }
                }
        }

        @Test
        @MockUser
        fun `test success with user`() {
            val model = ModelFactory.getCreateMonitorDto(dnsMonitorCheckerData)
            mockMvc
                .post("/v1/monitor") {
                    contentType = MediaType.APPLICATION_JSON
                    content = model.toJSON()
                }.andExpect {
                    status { isCreated() }
                    content {
                        contentType(MediaType.APPLICATION_JSON)
                        content {
                            jsonPath("$.id") { exists() }
                            jsonPath("$.name") { value(model.name) }
                        }
                    }
                }
        }

        @Test
        @MockUser
        fun `test success permission for newly created team`() {
            instanceSettingService.setUserAllowedToCreateTeams(true)
            val teamModel = ModelFactory.getCreateTeamDto()
            val (teamId) = mockMvc
                .post("/v1/team") {
                    contentType = MediaType.APPLICATION_JSON
                    content = teamModel.toJSON()
                }.andExpect {
                    status { isCreated() }
                    content {
                        contentType(MediaType.APPLICATION_JSON)
                        content {
                            jsonPath("$.id") { exists() }
                            jsonPath("$.name") { value(teamModel.name) }
                        }
                    }
                }.andReturn()
                .toDto<TeamResponse>()

            val monitorModel = ModelFactory.getCreateMonitorDto(
                dnsMonitorCheckerData,
                teamId = teamId,
            )
            mockMvc
                .post("/v1/monitor") {
                    contentType = MediaType.APPLICATION_JSON
                    content = monitorModel.toJSON()
                }.andExpect {
                    status { isCreated() }
                    content {
                        contentType(MediaType.APPLICATION_JSON)
                        content {
                            jsonPath("$.id") { exists() }
                            jsonPath("$.name") { value(monitorModel.name) }
                        }
                    }
                }
        }

        @Test
        @MockAdmin
        fun `test success with admin`() {
            val model = ModelFactory.getCreateMonitorDto(dnsMonitorCheckerData)
            mockMvc
                .post("/v1/monitor") {
                    contentType = MediaType.APPLICATION_JSON
                    content = model.toJSON()
                }.andExpect {
                    status { isCreated() }
                    content {
                        contentType(MediaType.APPLICATION_JSON)
                        content {
                            jsonPath("$.id") { exists() }
                            jsonPath("$.name") { value(model.name) }
                        }
                    }
                }
        }

        @Test
        @MockAdmin
        fun `invalid data of a monitor is rejected`() {
            val http = """"_type": "HTTP", "url": "https://a.at", "method": "GET", "contentType": "JSON",
                "allowedStatusCodeRanges": ["200 - 299"]"""
            val push = """"_type": "PUSH", "pushId": "${RandomGenerator.nanoId(NANO_ID_SMALL_LENGTH)}""""

            fun expect(data: String, expectedStatus: Int) = mockMvc
                .post("/v1/monitor") {
                    contentType = MediaType.APPLICATION_JSON
                    content = """{"teamId": "4Lxhu5YKWPBr", "name": "Test", "testIntervalSeconds": 60,
                        "upsideDown": false, "notificationMethodIds": [], "tags": [], "data": {$data}}"""
                }.andExpect { status { isEqualTo(expectedStatus) } }

            // Clients that don't know the new properties keep working
            expect(http, 201)
            expect(push, 201)
            expect(""""_type": "TCP", "host": "a b", "port": 80""", 400)
            expect(""""_type": "TCP", "host": "a.at", "port": 0""", 400)
            expect("""$http, "headers": [{"name": "a b", "value": "c"}]""", 400)
            expect("""$http, "headers": [{"name": "a", "value": "b\r\nc: d"}]""", 400)
            expect("""$http, "jsonAssertions": [{"path": "$.[", "operator": "EXISTS"}]""", 400)
            expect("""$http, "jsonAssertions": [{"path": "a", "operator": "LESS_THAN", "value": " 5 "}]""", 201)
            expect("""$http, "jsonAssertions": [{"path": "a", "operator": "LESS_THAN", "value": "b"}]""", 400)
            expect("""$http, "jsonAssertions": [{"path": "a", "operator": "LESS_THAN"}]""", 400)
            expect("""$http, "maxResponseTimeMs": 0""", 400)
            expect("""$http, "domainExpiry": true, "domainValidDaysLeft": 30""", 201)
            expect("""$http, "domainExpiry": true, "domainValidDaysLeft": 0""", 400)
            expect("""$http, "authType": "BEARER", "bearerToken": "a"""", 201)
            expect("""$http, "authType": "BEARER"""", 400)
            expect("""$http, "authType": "BASIC", "basicAuthDataUsername": "a"""", 400)
            expect(""""_type": "MQTT", "host": "a", "port": 1, "username": "a"""", 201)
            expect(""""_type": "MQTT", "host": "a", "port": 1, "password": "a"""", 400)
            expect(""""_type": "REDIS", "host": "a", "port": 1, "username": "a"""", 400)
            expect(""""_type": "DOMAIN_EXPIRY", "domain": "com"""", 400)
            expect(""""_type": "WEBSOCKET", "url": "https://a.at"""", 400)
            expect(""""_type": "MYSQL", "host": "a", "port": 1, "username": "a", "database": "a?b=c"""", 400)
            expect("""$push, "cron": "0 2 * *"""", 400)
            expect("""$push, "cron": "0 0 31 2 *"""", 400)
            expect("""$push, "gracePeriodSeconds": 0""", 400)
        }

        @Test
        @MockAdmin
        fun `test success all types`() {
            val createdMonitors = monitorCheckers().map { data ->
                val model = ModelFactory.getCreateMonitorDto(data)
                val monitor = mockMvc
                    .post("/v1/monitor") {
                        contentType = MediaType.APPLICATION_JSON
                        content = model.toJSON()
                    }.andExpect {
                        status { isCreated() }
                        content {
                            contentType(MediaType.APPLICATION_JSON)
                            content {
                                jsonPath("$.id") { exists() }
                                jsonPath("$.name") { value(model.name) }
                                jsonPath("$.team.id") { value("4Lxhu5YKWPBr") }
                                jsonPath("$.type") { value(model.data._type.code) }
                                jsonPath("$.data._type") { value(model.data._type.code) }
                            }
                        }
                    }.andReturn()
                    .toDto<MonitorFullResponse>()

                assertThat(monitor.data.toJSON()).isEqualTo(data.toJSON())

                monitor.id
            }

            // Test updating
            createdMonitors.forEach { id ->
                val model = monitorCheckers().random().let { data ->
                    ModelFactory.getUpdateMonitorDto(id, data)
                }
                val monitor = mockMvc
                    .put("/v1/monitor") {
                        contentType = MediaType.APPLICATION_JSON
                        content = model.toJSON()
                    }.andExpect {
                        status { isOk() }
                        content {
                            contentType(MediaType.APPLICATION_JSON)
                            content {
                                jsonPath("$.id") { value(id) }
                                jsonPath("$.name") { value(model.name) }
                                jsonPath("$.team.id") { value("4Lxhu5YKWPBr") }
                                jsonPath("$.type") { value(model.data._type.code) }
                                jsonPath("$.data._type") { value(model.data._type.code) }
                            }
                        }
                    }.andReturn()
                    .toDto<MonitorFullResponse>()

                assertThat(monitor.data.toJSON()).isEqualTo(model.data.toJSON())
            }
        }
    }

    @Nested
    @DisplayName("API Put /v1/monitor")
    inner class UpdateMonitor {
        @Test
        fun `test if secured`() {
            mockMvc
                .put("/v1/monitor") {
                    contentType = MediaType.APPLICATION_JSON
                    content = ModelFactory
                        .getUpdateMonitorDto(
                            "6XSKoPbRhSsb",
                            dnsMonitorCheckerData,
                        ).toJSON()
                }.andExpect {
                    status { isUnauthorized() }
                }
        }

        @Test
        @MockUser(MockUsers.USER2)
        fun `test if secured with team user`() {
            val model = ModelFactory.getUpdateMonitorDto("6XSKoPbRhSsb", dnsMonitorCheckerData)
            mockMvc
                .put("/v1/monitor") {
                    contentType = MediaType.APPLICATION_JSON
                    content = model.toJSON()
                }.andExpect {
                    status { isForbidden() }
                }
        }

        @Test
        @MockUser(MockUsers.USER3)
        fun `test if secured with wrong team user`() {
            val model = ModelFactory.getUpdateMonitorDto("6XSKoPbRhSsb", dnsMonitorCheckerData)
            mockMvc
                .put("/v1/monitor") {
                    contentType = MediaType.APPLICATION_JSON
                    content = model.toJSON()
                }.andExpect {
                    status { isForbidden() }
                }
        }

        @Test
        @MockAdmin
        fun `test success with admin`() {
            val model = ModelFactory.getUpdateMonitorDto("6XSKoPbRhSsb", dnsMonitorCheckerData)
            mockMvc
                .put("/v1/monitor") {
                    contentType = MediaType.APPLICATION_JSON
                    content = model.toJSON()
                }.andExpect {
                    status { isOk() }
                    content {
                        contentType(MediaType.APPLICATION_JSON)
                        content {
                            jsonPath("$.id") { value("6XSKoPbRhSsb") }
                            jsonPath("$.name") { value(model.name) }
                        }
                    }
                }
        }

        @Test
        @MockUser
        fun `test success with team admin user`() {
            val model = ModelFactory.getUpdateMonitorDto("6XSKoPbRhSsb", dnsMonitorCheckerData)
            mockMvc
                .put("/v1/monitor") {
                    contentType = MediaType.APPLICATION_JSON
                    content = model.toJSON()
                }.andExpect {
                    status { isOk() }
                    content {
                        contentType(MediaType.APPLICATION_JSON)
                        content {
                            jsonPath("$.id") { value("6XSKoPbRhSsb") }
                            jsonPath("$.name") { value(model.name) }
                        }
                    }
                }
        }
    }

    @Nested
    @DisplayName("API Delete /v1/monitor")
    inner class DeleteMonitor {
        @Test
        fun `test if secured`() {
            mockMvc.delete("/v1/monitor/k6A6bEK7C9pC").andExpect {
                status { isUnauthorized() }
            }
        }

        @Test
        @MockAdmin
        fun `test if admin fail not found`() {
            mockMvc.delete("/v1/monitor/abcdefbh").andExpect {
                status { isNotFound() }
            }
        }

        @Test
        @MockUser
        fun `test if user fail not found`() {
            mockMvc.delete("/v1/monitor/abcdefbh").andExpect {
                status { isForbidden() }
            }
        }

        @Test
        @MockUser(MockUsers.USER2)
        fun `test secured with team user`() {
            mockMvc.delete("/v1/monitor/k6A6bEK7C9pC").andExpect {
                status { isForbidden() }
            }
        }

        @Test
        @MockAdmin
        fun `test success with admin`() {
            mockMvc.delete("/v1/monitor/pbP9gekfhG44").andExpect {
                status { isOk() }
            }
        }

        @Test
        @MockUser
        fun `test success with team admin`() {
            mockMvc.delete("/v1/monitor/rKALbBX37kWr").andExpect {
                status { isOk() }
            }
        }
    }
}
