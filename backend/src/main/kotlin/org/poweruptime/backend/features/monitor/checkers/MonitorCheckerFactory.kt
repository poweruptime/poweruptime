package org.poweruptime.backend.features.monitor.checkers

import org.poweruptime.backend.features.monitor.checkers.dns.DnsMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.domain.DomainExpiryLookup
import org.poweruptime.backend.features.monitor.checkers.domain.DomainExpiryMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.grpc.GrpcMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.http.HttpMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.icmp.IcmpMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.mqtt.MqttMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.push.PushMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.rabbitmq.RabbitMQMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.redis.RedisMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.smtp.SmtpMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.sql.MysqlMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.sql.PostgresqlMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.ssl.SSLCertificateMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.tcp.TcpMonitorChecker
import org.poweruptime.backend.features.monitor.checkers.websocket.WebSocketMonitorChecker
import org.poweruptime.backend.features.monitor.domain.PushMonitorCheckerEntryRepository
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.service.MonitorDataService
import org.poweruptime.backend.features.team.service.TeamSettingService
import org.springframework.stereotype.Service

@Service
class MonitorCheckerFactory(
    teamSettingService: TeamSettingService,
    val monitorDataService: MonitorDataService,
    domainExpiryLookup: DomainExpiryLookup,
) {
    private val checkers = listOf(
        DnsMonitorChecker(),
        HttpMonitorChecker(teamSettingService, domainExpiryLookup),
        TcpMonitorChecker(),
        PushMonitorChecker(
            pushMonitorCheckerEntryRepository = PushMonitorCheckerEntryRepository(),
            teamSettingService,
        ),
        SSLCertificateMonitorChecker(teamSettingService),
        IcmpMonitorChecker(),
        DomainExpiryMonitorChecker(teamSettingService, domainExpiryLookup),
        SmtpMonitorChecker(teamSettingService),
        WebSocketMonitorChecker(),
        GrpcMonitorChecker(),
        PostgresqlMonitorChecker(),
        MysqlMonitorChecker(),
        RedisMonitorChecker(),
        RabbitMQMonitorChecker(),
        MqttMonitorChecker(),
    ).associateBy { it.type }

    fun execute(monitor: MonitorRecord): CheckResultDto {
        val checker = checkers[monitor.type] ?: throw IllegalArgumentException("Unknown monitor type: ${monitor.type}")
        return checker.execute(monitor, data = monitorDataService.findByIdAndType(monitor.id, monitor.type))
    }
}
