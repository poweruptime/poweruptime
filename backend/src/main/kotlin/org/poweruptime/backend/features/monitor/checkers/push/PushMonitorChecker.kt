package org.poweruptime.backend.features.monitor.checkers.push

import io.github.oshai.kotlinlogging.KotlinLogging
import org.poweruptime.backend.core.utils.DateTimeUtils
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorChecker
import org.poweruptime.backend.features.monitor.checkers.MonitoringResultHandler
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.domain.IPushMonitorCheckerEntryRepository
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.model.MonitorType
import org.poweruptime.backend.features.team.service.TeamSettingService
import java.time.Instant

open class PushMonitorChecker(
    private val pushMonitorCheckerEntryRepository: IPushMonitorCheckerEntryRepository,
    private val teamSettingService: TeamSettingService,
) : MonitorChecker(MonitorType.PUSH) {
    private final val logger = KotlinLogging.logger {}

    override fun execute(monitor: MonitorRecord, data: MonitorData): CheckResultDto {
        data as PushMonitorDataRecord

        logger.debug {
            "Checking for push request for monitor '${monitor.name}' with id '${monitor.id}', " +
                "push id: '${data.pushId}'"
        }

        val result = MonitoringResultHandler()

        val timeZone = teamSettingService.getTimeZone(monitor.teamId)
        val gracePeriodSeconds = data.gracePeriodSeconds ?: 0
        val since = if (data.cron == null) {
            Instant.now().minusSeconds(monitor.testIntervalSeconds + gracePeriodSeconds)
        } else {
            val schedule = CronSchedule(data.cron)
            val now = Instant.now().atZone(timeZone)
            // The last run whose push may not be missing any more. Nobody could push for the ones before the schedule.
            schedule
                .previous(
                    time = now.minusSeconds(gracePeriodSeconds),
                    since = (data.cronSince ?: monitor.createdAt).atZone(timeZone),
                )?.toInstant()
                ?: return if (schedule.isPossible(now)) {
                    result.success("Waiting for the first scheduled push")
                } else {
                    result.error("Schedule never runs", "'${data.cron}' has no next run in the time zone $timeZone")
                }
        }

        val entry = pushMonitorCheckerEntryRepository.getLatestByPushIdAndBetweenNowAndThen(
            pushId = data.pushId,
            then = since,
        ) ?: return result.error(
            "No push detected since last run",
            "No push since: ${since.atZone(timeZone).format(DateTimeUtils.simpleDateTimeFormatter)}" +
                if (data.cron == null) " (${monitor.testIntervalSeconds + gracePeriodSeconds} seconds)" else "",
        )

        return if (entry.status == MonitorStatus.UP) {
            result.success(entry.title, entry.message, entry.pingMs)
        } else {
            result.error(entry.title, entry.message, entry.pingMs)
        }
    }
}
