package org.poweruptime.backend.features.monitor.checkers.domain

import org.poweruptime.backend.core.utils.DateTimeUtils
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorChecker
import org.poweruptime.backend.features.monitor.checkers.MonitoringResultHandler
import org.poweruptime.backend.features.monitor.checkers.explainFailures
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import org.poweruptime.backend.features.team.service.TeamSettingService
import java.time.Duration
import java.time.Instant
import java.time.ZoneId

class DomainExpiryMonitorChecker(
    private val teamSettingService: TeamSettingService,
    private val lookup: DomainExpiryLookup,
) : MonitorChecker(MonitorType.DOMAIN_EXPIRY) {
    override fun execute(monitor: MonitorRecord, data: MonitorData): CheckResultDto {
        data as DomainExpiryMonitorDataRecord

        val result = MonitoringResultHandler()
        return result.explainFailures {
            when (val answer = lookup.lookUp(data.domain)) {
                is DomainExpiry.Unknown -> result.error(answer.title, answer.message)

                is DomainExpiry.Expires -> result.checkDomainExpiry(
                    data.domain,
                    answer.at,
                    data.validDaysLeft,
                    teamSettingService.getTimeZone(monitor.teamId),
                )
            }
        }
    }
}

fun MonitoringResultHandler.checkDomainExpiry(
    domain: String,
    expiresAt: Instant,
    validDaysLeft: Long?,
    timeZone: ZoneId,
): CheckResultDto {
    val now = Instant.now()
    val daysLeft = Duration.between(now, expiresAt).toDays()
    val date = expiresAt.atZone(timeZone).format(DateTimeUtils.simpleDateTimeFormatter)

    return when {
        !now.isBefore(expiresAt) -> error("Domain expired", "$domain expired on $date")
        daysLeft < (validDaysLeft ?: 0) -> error("Domain expires soon", "$domain expires in $daysLeft day(s) on $date")
        else -> success("Domain registered", "$domain expires in $daysLeft day(s) on $date")
    }
}
