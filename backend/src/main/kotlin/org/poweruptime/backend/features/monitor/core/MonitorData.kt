package org.poweruptime.backend.features.monitor.core

import com.fasterxml.jackson.annotation.JsonProperty
import com.fasterxml.jackson.annotation.JsonSubTypes
import com.fasterxml.jackson.annotation.JsonTypeInfo
import org.poweruptime.backend.features.monitor.checkers.dns.DnsMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.domain.DomainExpiryMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.grpc.GrpcMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.http.HttpMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.icmp.IcmpMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.mqtt.MqttMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.push.PushMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.rabbitmq.RabbitMQMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.redis.RedisMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.smtp.SmtpMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.sql.MysqlMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.sql.PostgresqlMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.ssl.SSLCertificateMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.tcp.TcpMonitorDataRecord
import org.poweruptime.backend.features.monitor.checkers.websocket.WebSocketMonitorDataRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import org.poweruptime.backend.features.monitor.model.MonitorTypes

@JsonTypeInfo(
    use = JsonTypeInfo.Id.NAME,
    include = JsonTypeInfo.As.PROPERTY,
    property = "_type",
)
@JsonSubTypes(
    JsonSubTypes.Type(value = DnsMonitorDataRecord::class, name = MonitorTypes.DNS),
    JsonSubTypes.Type(value = DomainExpiryMonitorDataRecord::class, name = MonitorTypes.DOMAIN_EXPIRY),
    JsonSubTypes.Type(value = GrpcMonitorDataRecord::class, name = MonitorTypes.GRPC),
    JsonSubTypes.Type(value = HttpMonitorDataRecord::class, name = MonitorTypes.HTTP),
    JsonSubTypes.Type(value = IcmpMonitorDataRecord::class, name = MonitorTypes.ICMP),
    JsonSubTypes.Type(value = MqttMonitorDataRecord::class, name = MonitorTypes.MQTT),
    JsonSubTypes.Type(value = MysqlMonitorDataRecord::class, name = MonitorTypes.MYSQL),
    JsonSubTypes.Type(value = PostgresqlMonitorDataRecord::class, name = MonitorTypes.POSTGRESQL),
    JsonSubTypes.Type(value = PushMonitorDataRecord::class, name = MonitorTypes.PUSH),
    JsonSubTypes.Type(value = RabbitMQMonitorDataRecord::class, name = MonitorTypes.RABBITMQ),
    JsonSubTypes.Type(value = RedisMonitorDataRecord::class, name = MonitorTypes.REDIS),
    JsonSubTypes.Type(value = SmtpMonitorDataRecord::class, name = MonitorTypes.SMTP),
    JsonSubTypes.Type(value = SSLCertificateMonitorDataRecord::class, name = MonitorTypes.SSL_CERTIFICATE),
    JsonSubTypes.Type(value = TcpMonitorDataRecord::class, name = MonitorTypes.TCP),
    JsonSubTypes.Type(value = WebSocketMonitorDataRecord::class, name = MonitorTypes.WEBSOCKET),
)
@Suppress("AbstractClassCanBeConcreteClass")
abstract class MonitorData(
    @Suppress("PropertyName", "ConstructorParameterNaming")
    @JsonProperty("_type")
    val _type: MonitorType,
)
