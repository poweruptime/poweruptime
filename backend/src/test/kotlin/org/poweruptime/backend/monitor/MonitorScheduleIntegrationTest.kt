package org.poweruptime.backend.monitor

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.mockito.Mockito
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ClearInitDatabase
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.features.monitor.MonitorScheduler
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.service.MonitorService
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.test.context.bean.override.mockito.MockitoBean
import org.springframework.transaction.PlatformTransactionManager
import org.springframework.transaction.support.TransactionTemplate

class MonitorScheduleIntegrationTest(
    @Autowired private val monitorService: MonitorService,
    @Autowired transactionManager: PlatformTransactionManager,
) : BaseTestWithReusingContainers() {
    @MockitoBean
    lateinit var monitorScheduler: MonitorScheduler

    private val transaction = TransactionTemplate(transactionManager)

    private fun startedMonitorIds() = Mockito
        .mockingDetails(monitorScheduler)
        .invocations
        .filter { it.method.name == "start" }
        .map { (it.arguments[0] as MonitorRecord).id }

    @Test
    @ClearInitDatabase
    fun `test schedules start after the commit, because the first check needs the monitor`() {
        val existingId = monitorService.getIdByPublicId("k6A6bEK7C9pC")
        val deletedId = monitorService.getIdByPublicId("6XSKoPbRhSsb")
        monitorService.deleteById(deletedId)

        val monitorIds = transaction.execute {
            listOf(
                monitorService.create(ModelFactory.getCreateMonitorDto(ModelFactory.getTestMonitorData())).monitor.id,
                monitorService.clone("k6A6bEK7C9pC").monitor.id,
                monitorService
                    .update(ModelFactory.getUpdateMonitorDto("k6A6bEK7C9pC", ModelFactory.getTestMonitorData()))
                    .monitor.id,
                monitorService.undeleteById(deletedId).monitor.id,
            ).also {
                assertThat(startedMonitorIds()).isEmpty()
            }
        }

        assertThat(monitorIds).contains(existingId, deletedId)
        assertThat(startedMonitorIds()).containsExactlyElementsOf(monitorIds)
    }

    @Test
    @ClearInitDatabase
    fun `test a rollback starts no schedule and keeps the running one`() {
        transaction.executeWithoutResult {
            monitorService.create(ModelFactory.getCreateMonitorDto(ModelFactory.getTestMonitorData()))
            monitorService.update(ModelFactory.getUpdateMonitorDto("k6A6bEK7C9pC", ModelFactory.getTestMonitorData()))
            it.setRollbackOnly()
        }

        assertThat(Mockito.mockingDetails(monitorScheduler).invocations).isEmpty()
    }
}
