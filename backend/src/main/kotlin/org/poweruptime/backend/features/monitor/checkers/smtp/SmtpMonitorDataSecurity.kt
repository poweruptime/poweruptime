package org.poweruptime.backend.features.monitor.checkers.smtp

import org.poweruptime.backend.core.models.ADatabaseEnumConvertable

enum class SmtpMonitorDataSecurity : ADatabaseEnumConvertable {
    NONE {
        override val code = "NONE"
    },

    /** Starts without encryption and then switches to it */
    STARTTLS {
        override val code = "STARTTLS"
    },

    /** Encrypted from the start */
    TLS {
        override val code = "TLS"
    },
}
