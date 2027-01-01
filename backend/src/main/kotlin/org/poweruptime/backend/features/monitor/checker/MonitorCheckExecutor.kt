package org.poweruptime.backend.features.monitor.checker

import io.github.oshai.kotlinlogging.KotlinLogging
import org.poweruptime.backend.core.utils.Database
import org.poweruptime.backend.core.utils.abbreviate
import org.poweruptime.backend.features.monitor.checkers.MonitorCheckerFactory
import org.poweruptime.backend.features.monitor.model.CheckResultLogStage
import org.poweruptime.backend.features.monitor.model.CheckResultRecord
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.service.CheckResultLogEntryService
import org.springframework.stereotype.Component
import java.time.Duration
import java.time.Instant

private const val QUEUE_MONITOR_TIMEOUT_SECONDS = 10L

/**
 * Extension function to flip [Boolean] if [upsideDown] is true.
 */
private fun Boolean.adjustForUpsideDown(upsideDown: Boolean) = if (upsideDown) !this else this

@Component
class MonitorCheckExecutor(
    private val monitorCheckerFactory: MonitorCheckerFactory,
    private val checkResultLogEntryService: CheckResultLogEntryService,
) {
    private val logger = KotlinLogging.logger {}

    /**
     * Executes the health check and returns what to persist.
     * MUST NOT be called in a transaction, it would hold a database connection while waiting for the target.
     */
    fun execute(checkResult: CheckResultRecord, context: MonitorCheckContext): CheckExecutionOutcome {
        val pickedUpAt = Instant.now()

        // Validation: picked up too late?
        if (isPickedUpTooLate(checkResult.createdAt, pickedUpAt)) {
            logger.error { "Monitor check '${checkResult.id}' was picked up too late" }
            return CheckExecutionOutcome.Late(pickedUpAt)
        }

        // Skip if paused/maintenance
        if (context.monitor.status in listOf(MonitorStatus.PAUSED, MonitorStatus.MAINTENANCE)) {
            return CheckExecutionOutcome.Skipped(
                status = context.monitor.status,
                pickedUpAt = pickedUpAt,
                previousStatus = context.previousCheckResult?.status,
            )
        }

        // Perform actual check
        val (pingMs, isUp, title, message) = monitorCheckerFactory.execute(context.monitor)

        val finalStatus = if (isUp.adjustForUpsideDown(context.monitor.upsideDown)) {
            MonitorStatus.UP
        } else {
            MonitorStatus.DOWN
        }

        val timesRetried = if (finalStatus == MonitorStatus.DOWN) {
            (context.previousCheckResult?.timesRetried ?: 0) + 1
        } else {
            0
        }

        return CheckExecutionOutcome.Completed(
            status = finalStatus,
            pickedUpAt = pickedUpAt,
            checkedAt = Instant.now(),
            pingMs = pingMs,
            title = title.abbreviate(Database.MAX_TITLE_LENGTH),
            message = message?.abbreviate(Database.MAX_MESSAGE_LENGTH),
            timesRetried = timesRetried,
            previousStatus = context.previousCheckResult?.status ?: context.monitor.status,
        )
    }

    /**
     * Writes the log entries of an executed check, dated to when they happened.
     * MUST be called in a transaction.
     */
    fun logOutcome(checkResult: CheckResultRecord, outcome: CheckExecutionOutcome) {
        when (outcome) {
            is CheckExecutionOutcome.Late -> logLatePickup(checkResult, outcome.pickedUpAt)

            is CheckExecutionOutcome.Skipped -> logSkipped(checkResult.id, outcome.pickedUpAt)

            is CheckExecutionOutcome.Completed -> {
                logCheckStarting(checkResult.id, outcome.pickedUpAt)
                logCheckCompleted(checkResult.id, outcome)
            }
        }
    }

    /**
     * Determines the new monitor status based on retry logic.
     */
    fun determineMonitorStatus(
        currentMonitorStatus: MonitorStatus,
        checkOutcome: CheckExecutionOutcome.Completed,
        retriesAllowed: Long,
        checkResultId: ULong,
    ): MonitorStatus {
        require(checkOutcome.status == MonitorStatus.DOWN || checkOutcome.status == MonitorStatus.UP)

        return when {
            checkOutcome.status == MonitorStatus.UP -> MonitorStatus.UP

            currentMonitorStatus == MonitorStatus.PENDING -> {
                logFirstCheckAfterBoot(checkResultId)
                MonitorStatus.DOWN
            }

            checkOutcome.timesRetried >= retriesAllowed -> {
                logRetriesExhausted(checkResultId, checkOutcome.timesRetried, retriesAllowed)
                MonitorStatus.DOWN
            }

            else -> {
                logRetriesRemaining(checkResultId, checkOutcome.timesRetried, retriesAllowed)
                MonitorStatus.UP // Keep UP until retries exhausted
            }
        }
    }

    private fun isPickedUpTooLate(createdAt: Instant, pickedUpAt: Instant): Boolean =
        pickedUpAt.minusSeconds(QUEUE_MONITOR_TIMEOUT_SECONDS).isAfter(createdAt)

    // Logging methods
    private fun logLatePickup(checkResult: CheckResultRecord, pickedUpAt: Instant) {
        checkResultLogEntryService.action(
            stage = CheckResultLogStage.SETUP,
            checkResultId = checkResult.id,
            message = "Job picked up in time",
            properties = mapOf(
                "result" to false.toString(),
                "time" to Duration.between(checkResult.createdAt, pickedUpAt).toMillis().toString(),
            ),
            createdAt = pickedUpAt,
        )
    }

    private fun logSkipped(checkResultId: ULong, pickedUpAt: Instant) {
        checkResultLogEntryService.action(
            stage = CheckResultLogStage.CHECK,
            checkResultId = checkResultId,
            message = "Monitor not paused or in maintenance",
            properties = mapOf("result" to false.toString()),
            createdAt = pickedUpAt,
        )
    }

    private fun logCheckStarting(checkResultId: ULong, pickedUpAt: Instant) {
        // Job picked up in time log
        checkResultLogEntryService.action(
            stage = CheckResultLogStage.SETUP,
            checkResultId = checkResultId,
            message = "Job picked up in time",
            properties = mapOf("result" to true.toString()),
            createdAt = pickedUpAt,
        )

        // Not paused log
        checkResultLogEntryService.action(
            stage = CheckResultLogStage.CHECK,
            checkResultId = checkResultId,
            message = "Monitor not paused or in maintenance",
            properties = mapOf("result" to true.toString()),
            createdAt = pickedUpAt,
        )
    }

    private fun logCheckCompleted(checkResultId: ULong, outcome: CheckExecutionOutcome.Completed) {
        checkResultLogEntryService.action(
            stage = CheckResultLogStage.CHECK,
            checkResultId = checkResultId,
            message = "Performing uptime check",
            properties = mapOf(
                "result" to (outcome.status == MonitorStatus.UP).toString(),
                "time" to outcome.pingMs.toString(),
            ),
            createdAt = outcome.checkedAt,
        )
    }

    private fun logFirstCheckAfterBoot(checkResultId: ULong) {
        checkResultLogEntryService.info(
            stage = CheckResultLogStage.MONITOR_STATUS_UPDATE,
            checkResultId = checkResultId,
            message = "Previous monitor status is pending",
        )
    }

    private fun logRetriesExhausted(checkResultId: ULong, timesRetried: Long, retriesAllowed: Long) {
        checkResultLogEntryService.info(
            stage = CheckResultLogStage.MONITOR_STATUS_UPDATE,
            checkResultId = checkResultId,
            message = "Retry limit exceeded: $timesRetried attempt${
                if (timesRetried != 1L) "s" else ""
            } made, but the maximum allowed retries is $retriesAllowed",
        )
    }

    private fun logRetriesRemaining(checkResultId: ULong, timesRetried: Long, retriesAllowed: Long) {
        checkResultLogEntryService.info(
            stage = CheckResultLogStage.MONITOR_STATUS_UPDATE,
            checkResultId = checkResultId,
            message = "Retry limit not reached: $timesRetried attempt" +
                "${if (timesRetried != 1L) "s" else ""} (maximum allowed: $retriesAllowed)",
        )
    }
}
