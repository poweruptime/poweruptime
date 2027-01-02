package org.poweruptime.backend.features.monitor.dto

import org.poweruptime.backend.features.monitor.checkers.domain.DomainExpiry
import java.time.Instant

enum class DomainExpiryStatus { KNOWN, NO_DOMAIN, NOT_PUBLISHED, NOT_FOUND, UNREACHABLE }

/** [domain] is null if nobody can register it, [expiresAt] if it is unknown because of [status] */
data class DomainExpiryResponse(val status: DomainExpiryStatus, val domain: String?, val expiresAt: Instant?) {
    constructor(domain: String, expiry: DomainExpiry) : this(
        status = when (expiry) {
            is DomainExpiry.Expires -> DomainExpiryStatus.KNOWN

            is DomainExpiry.Unknown -> when (expiry.reason) {
                DomainExpiry.Reason.NOT_PUBLISHED -> DomainExpiryStatus.NOT_PUBLISHED
                DomainExpiry.Reason.NOT_FOUND -> DomainExpiryStatus.NOT_FOUND
                DomainExpiry.Reason.UNREACHABLE -> DomainExpiryStatus.UNREACHABLE
            }
        },
        domain = domain,
        expiresAt = (expiry as? DomainExpiry.Expires)?.at,
    )
}
