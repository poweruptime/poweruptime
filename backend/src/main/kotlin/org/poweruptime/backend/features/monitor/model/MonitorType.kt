package org.poweruptime.backend.features.monitor.model

import org.poweruptime.backend.core.models.ADatabaseEnumConvertable

object MonitorTypes {
    const val DNS = "DNS"
    const val DOMAIN_EXPIRY = "DOMAIN_EXPIRY"
    const val GRPC = "GRPC"
    const val HTTP = "HTTP"
    const val ICMP = "ICMP"
    const val MQTT = "MQTT"
    const val MYSQL = "MYSQL"
    const val POSTGRESQL = "POSTGRESQL"
    const val PUSH = "PUSH"
    const val RABBITMQ = "RABBITMQ"
    const val REDIS = "REDIS"
    const val SMTP = "SMTP"
    const val SSL_CERTIFICATE = "SSL_CERTIFICATE"
    const val TCP = "TCP"
    const val WEBSOCKET = "WEBSOCKET"
}

enum class MonitorType : ADatabaseEnumConvertable {
    DNS {
        override val code = MonitorTypes.DNS
    },
    DOMAIN_EXPIRY {
        override val code = MonitorTypes.DOMAIN_EXPIRY
    },
    GRPC {
        override val code = MonitorTypes.GRPC
    },
    HTTP {
        override val code = MonitorTypes.HTTP
    },
    ICMP {
        override val code = MonitorTypes.ICMP
    },
    MQTT {
        override val code = MonitorTypes.MQTT
    },
    MYSQL {
        override val code = MonitorTypes.MYSQL
    },
    POSTGRESQL {
        override val code = MonitorTypes.POSTGRESQL
    },
    PUSH {
        override val code = MonitorTypes.PUSH
    },
    RABBITMQ {
        override val code = MonitorTypes.RABBITMQ
    },
    REDIS {
        override val code = MonitorTypes.REDIS
    },
    SMTP {
        override val code = MonitorTypes.SMTP
    },
    SSL_CERTIFICATE {
        override val code = MonitorTypes.SSL_CERTIFICATE
    },
    TCP {
        override val code = MonitorTypes.TCP
    },
    WEBSOCKET {
        override val code = MonitorTypes.WEBSOCKET
    },
}
