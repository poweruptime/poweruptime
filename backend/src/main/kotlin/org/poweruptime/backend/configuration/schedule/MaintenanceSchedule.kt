package org.poweruptime.backend.configuration.schedule

import org.poweruptime.backend.features.maintenance.service.MaintenanceService
import org.poweruptime.backend.features.notification.service.SubNotificationService
import org.springframework.scheduling.annotation.Scheduled
import org.springframework.stereotype.Component

@Component
class MaintenanceSchedule(
    private val maintenanceService: MaintenanceService,
    private val subNotificationService: SubNotificationService,
) {
    @Scheduled(fixedDelay = 60_000L, initialDelay = 10_000L)
    fun processDueMaintenances() {
        maintenanceService.processDueMaintenances()
    }

    @Scheduled(fixedDelay = 5_000L, initialDelay = 10_000L)
    fun queuePendingNotifications() {
        subNotificationService.queuePending()
    }
}
