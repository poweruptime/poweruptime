package org.poweruptime.backend.features.monitor.model

import org.poweruptime.backend.core.models.ADatabaseEnumConvertable

object MonitorTypes {
    const val DNS = "DNS"
    const val HTTP = "HTTP"
    const val TCP = "TCP"
    const val PUSH = "PUSH"
    const val SSL_CERTIFICATE = "SSL_CERTIFICATE"
}

enum class MonitorType : ADatabaseEnumConvertable {
    DNS {
        override val code = MonitorTypes.DNS
    },
    HTTP {
        override val code = MonitorTypes.HTTP
    },
    TCP {
        override val code = MonitorTypes.TCP
    },
    PUSH {
        override val code = MonitorTypes.PUSH
    },
    SSL_CERTIFICATE {
        override val code = MonitorTypes.SSL_CERTIFICATE
    },
}
