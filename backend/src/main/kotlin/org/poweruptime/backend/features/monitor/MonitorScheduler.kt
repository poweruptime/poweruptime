package org.poweruptime.backend.features.monitor

import io.github.oshai.kotlinlogging.KotlinLogging
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.poweruptime.backend.amqp.RabbitMQService
import org.poweruptime.backend.core.utils.Config
import org.poweruptime.backend.core.utils.RandomGenerator
import org.poweruptime.backend.features.monitor.model.CheckResult
import org.poweruptime.backend.features.monitor.model.CheckResultLogStage
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorStatus
import org.poweruptime.backend.features.monitor.service.CheckResultLogEntryService
import org.springframework.beans.factory.annotation.Value
import org.springframework.scheduling.TaskScheduler
import org.springframework.stereotype.Service
import java.time.Duration
import java.time.Instant
import java.util.concurrent.ScheduledFuture

const val MONITOR_BOOT_SPREAD_TIME_IN_MILLIS = 120 * 1000

@Service
class MonitorScheduler(
    private val taskScheduler: TaskScheduler,
    private val checkResultLogEntryService: CheckResultLogEntryService,
    private val rabbitMQService: RabbitMQService,
    @Value(Config.MONITOR_AUTOSTART_ENABLED) private val monitorAutostartEnabled: Boolean = true,
) {
    private final val logger = KotlinLogging.logger {}

    private val schedules = mutableMapOf<ULong, ScheduledFuture<*>>()
    private val lastChanges = mutableMapOf<ULong, Long>()
    private var changeCount = 0L

    /** The position of a change in the order of all changes. Needed for a [start] that is executed later. */
    @Synchronized
    fun nextChange(): Long = ++changeCount

    /** Does nothing if the monitor was stopped or started by a newer change in the meantime. */
    @Synchronized
    fun start(monitor: MonitorRecord, change: Long, booting: Boolean = false) {
        if (change < lastChanges.getOrDefault(monitor.id, 0)) {
            logger.info { "Monitor ${monitor.id} prevented from starting. It was changed in the meantime" }
            return
        }

        cancel(monitor.id, change)

        if (monitor.status == MonitorStatus.PAUSED) {
            return
        }

        if (!monitorAutostartEnabled) {
            logger.info { "Monitor ${monitor.id} prevented from starting. monitor autostart disabled" }
            return
        }

        val startDelay = if (booting) {
            RandomGenerator.int(0, MONITOR_BOOT_SPREAD_TIME_IN_MILLIS).toLong()
        } else {
            0
        }

        val startAt = Instant.now().plusMillis(startDelay)

        logger.info {
            "Started monitor '${monitor.name}' with id '${monitor.id}' at rate of " +
                "'${monitor.testIntervalSeconds}s' with a delay of '${startDelay}ms' "
        }

        schedules[monitor.id] = taskScheduler.scheduleAtFixedRate(
            {
                val checkResultId = transaction {
                    CheckResult
                        .insertAndGetId {
                            it[CheckResult.monitorId] = monitor.id
                        }.value
                }
                logger.debug {
                    "Queuing monitor '${monitor.name}' with id '${monitor.id}' for run '$checkResultId'"
                }
                rabbitMQService.sendToProcessMonitor(checkResultId)
                checkResultLogEntryService.info(CheckResultLogStage.SETUP, checkResultId, "Queued for processing")
            },
            startAt,
            Duration.ofSeconds(monitor.testIntervalSeconds),
        )
    }

    @Synchronized
    fun stop(monitorId: ULong) = cancel(monitorId, nextChange())

    private fun cancel(monitorId: ULong, change: Long) {
        lastChanges[monitorId] = change
        schedules[monitorId]?.let {
            it.cancel(true)
            logger.info { "Stopped monitor '$monitorId'" }
        }
    }
}
