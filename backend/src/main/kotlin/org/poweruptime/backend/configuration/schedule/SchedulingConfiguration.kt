package org.poweruptime.backend.configuration.schedule

import io.github.oshai.kotlinlogging.KotlinLogging
import org.poweruptime.backend.core.utils.SECONDS_PER_DAY
import org.poweruptime.backend.features.authentication.service.OAuthLoginFlowService
import org.poweruptime.backend.features.info.supporter.SupporterService
import org.poweruptime.backend.features.info.versionChecker.service.VersionChecker
import org.poweruptime.backend.features.monitor.service.CheckResultLogEntryService
import org.poweruptime.backend.features.monitor.service.CheckResultService
import org.poweruptime.backend.features.notification.service.NotificationService
import org.poweruptime.backend.features.notification.service.SubNotificationService
import org.poweruptime.backend.features.team.model.TeamRecord
import org.poweruptime.backend.features.team.service.TeamService
import org.poweruptime.backend.features.team.service.TeamSettingService
import org.poweruptime.backend.features.tempNotification.TempNotificationService
import org.springframework.context.annotation.Configuration
import org.springframework.scheduling.annotation.EnableScheduling
import org.springframework.scheduling.annotation.Scheduled
import java.time.Instant

@Configuration
@EnableScheduling
class SchedulingConfiguration(
    private val teamService: TeamService,
    private val teamSettingService: TeamSettingService,
    private val tempNotificationService: TempNotificationService,
    private val checkResultService: CheckResultService,
    private val checkResultLogEntryService: CheckResultLogEntryService,
    private val notificationService: NotificationService,
    private val subNotificationService: SubNotificationService,
    private val supporterService: SupporterService,
    private val versionChecker: VersionChecker,
    private val oAuthLoginFlowService: OAuthLoginFlowService,
) {
    private final val logger = KotlinLogging.logger {}

    // Runs 1 hour after instance start every 24 hours
    @Scheduled(fixedDelay = 86_400_000L, initialDelay = 3_600_000L)
    fun cleanup() {
        teamService.getAll().forEach { cleanup(it) }

        logger.info {
            "Checking instance support state ${supporterService.check()}"
        }
        logger.info {
            "Checking version ${versionChecker.checkAndSendNewVersionMail()}"
        }
    }

    fun cleanup(team: TeamRecord) {
        val now = Instant.now()

        fun daysAgo(days: Int) = now.minusSeconds(SECONDS_PER_DAY * days.toLong())

        val checkResultsBefore = daysAgo(teamSettingService.getCheckResultRetentionPeriodInDays(team.id))
        // Logs reference their check result, so they can not be kept longer than it
        val logsBefore = maxOf(
            checkResultsBefore,
            daysAgo(teamSettingService.getCheckResultLogRetentionPeriodInDays(team.id)),
        )
        val failedLogsBefore = maxOf(
            checkResultsBefore,
            daysAgo(teamSettingService.getCheckResultFailedLogRetentionPeriodInDays(team.id)),
        )

        logger.info {
            "Removing subNotifications of team '${team.name}' (${team.id}) older than $checkResultsBefore"
        }
        subNotificationService.deleteByTeamIdAndOlderThan(team.id, checkResultsBefore)
        logger.info {
            "Removing notifications of team '${team.name}' (${team.id}) older than $checkResultsBefore"
        }
        notificationService.deleteByTeamIdAndOlderThan(team.id, checkResultsBefore)
        logger.info {
            "Removing check result logs of team '${team.name}' (${team.id}) older than $logsBefore, " +
                "of failed checks older than $failedLogsBefore"
        }
        checkResultLogEntryService.deleteByTeamIdAndOlderThan(team.id, logsBefore, failedLogsBefore)
        logger.info {
            "Removing check results of team '${team.name}' (${team.id}) older than $checkResultsBefore"
        }
        checkResultService.deleteByTeamIdAndOlderThan(team.id, checkResultsBefore)
    }

    // Runs 1 hour after instance start every 1 hour
    @Scheduled(fixedDelay = 3_600_000L, initialDelay = 3_600_000L)
    fun removeTempNotifications() {
        logger.info {
            "Removing old oauth login sessions"
        }
        oAuthLoginFlowService.cleanupExpiredSessions()

        tempNotificationService.removeOldTempNotifications()
    }
}
