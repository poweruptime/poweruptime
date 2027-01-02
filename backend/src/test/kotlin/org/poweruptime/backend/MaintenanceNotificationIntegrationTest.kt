package org.poweruptime.backend

import org.assertj.core.api.Assertions.assertThat
import org.jetbrains.exposed.v1.core.SortOrder
import org.jetbrains.exposed.v1.core.isNull
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.mockito.Mockito
import org.poweruptime.backend.amqp.RabbitMQ
import org.poweruptime.backend.amqp.RabbitMQConfiguration
import org.poweruptime.backend.amqp.RabbitMQService
import org.poweruptime.backend.core.BaseTestWithReusingContainers
import org.poweruptime.backend.core.ClearInitDatabase
import org.poweruptime.backend.features.maintenance.dto.CreateMaintenanceDto
import org.poweruptime.backend.features.maintenance.model.MaintenanceAlertBehavior
import org.poweruptime.backend.features.maintenance.model.MaintenanceNotificationEvent
import org.poweruptime.backend.features.maintenance.model.MaintenanceVisibility
import org.poweruptime.backend.features.maintenance.service.MaintenanceService
import org.poweruptime.backend.features.monitor.service.MonitorService
import org.poweruptime.backend.features.notification.NotificationListener
import org.poweruptime.backend.features.notification.model.MonitorNotificationMethod
import org.poweruptime.backend.features.notification.model.SubNotification
import org.poweruptime.backend.features.notification.service.SubNotificationService
import org.poweruptime.backend.features.tempNotification.TempNotificationService
import org.springframework.amqp.AmqpException
import org.springframework.amqp.AmqpTimeoutException
import org.springframework.amqp.core.BindingBuilder
import org.springframework.amqp.core.FanoutExchange
import org.springframework.amqp.core.Queue
import org.springframework.amqp.rabbit.core.RabbitAdmin
import org.springframework.amqp.rabbit.core.RabbitOperations
import org.springframework.amqp.rabbit.core.RabbitTemplate
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.test.web.servlet.get
import org.springframework.transaction.PlatformTransactionManager
import org.springframework.transaction.support.TransactionTemplate
import java.time.Instant
import java.util.concurrent.CompletableFuture
import java.util.concurrent.TimeUnit
import java.util.concurrent.TimeoutException

class MaintenanceNotificationIntegrationTest(
    @Autowired private val windows: MaintenanceService,
    @Autowired private val monitors: MonitorService,
    @Autowired private val transactionManager: PlatformTransactionManager,
    @Autowired private val rabbitAdmin: RabbitAdmin,
    @Autowired private val subNotifications: SubNotificationService,
    @Autowired private val listener: NotificationListener,
    @Autowired private val tempNotifications: TempNotificationService,
    @Autowired private val rabbitMQConfiguration: RabbitMQConfiguration,
) : BaseTestWithReusingContainers() {
    private val now = Instant.now()
    private val scheduledNotice = CreateMaintenanceDto(
        teamId = "4Lxhu5YKWPBr",
        monitorIds = listOf(MONITOR_ID),
        title = "Upgrade",
        internalDescription = null,
        startsAt = now.plusSeconds(300),
        endsAt = now.plusSeconds(600),
        timeZone = "Europe/Vienna",
        visibility = MaintenanceVisibility.PUBLIC,
        alertBehavior = MaintenanceAlertBehavior.SUPPRESS,
        notificationEvents = listOf(MaintenanceNotificationEvent.SCHEDULED),
        reminderOffsetsMinutes = emptyList(),
    )

    private fun addNotificationMethod() = transaction {
        MonitorNotificationMethod.insert {
            it[MonitorNotificationMethod.monitorId] = monitors.getByPublicId(MONITOR_ID).id
            it[notificationMethodId] = 1uL
        }
    }

    @Test
    @ClearInitDatabase
    fun `maintenance notifications are queued only after the transaction commits`() {
        addNotificationMethod()
        val queue = Queue("maintenance-notification-test")
        rabbitAdmin.declareQueue(queue)
        rabbitAdmin.declareBinding(BindingBuilder.bind(queue).to(FanoutExchange(RabbitMQ.NOTIFICATION_EXCHANGE)))
        fun received(timeout: Long) = rabbitAdmin.rabbitTemplate.receive(queue.name, timeout)
        fun createWindow(rollback: Boolean) = TransactionTemplate(transactionManager).executeWithoutResult {
            windows.create(scheduledNotice)
            CompletableFuture.runAsync { subNotifications.queueNextPending() }.get(10, TimeUnit.SECONDS)
            assertThat(received(500)).isNull()
            if (rollback) it.setRollbackOnly()
        }
        try {
            createWindow(rollback = true)
            subNotifications.queueNextPending()
            assertThat(received(500)).isNull()
            createWindow(rollback = false)
            subNotifications.queueNextPending()
            assertThat(received(5000)).isNotNull()
            subNotifications.queueNextPending()
            assertThat(received(500)).isNull()
        } finally {
            rabbitAdmin.deleteQueue(queue.name)
        }
    }

    private enum class Broker { DOWN, UNCONFIRMED, UP }

    @Test
    @ClearInitDatabase
    fun `maintenance notifications stay pending until the broker confirms them and are sent once`() {
        addNotificationMethod()
        var state = Broker.DOWN
        val published = mutableListOf<String>()
        val operations = Mockito.mock(RabbitOperations::class.java) { call ->
            if (call.method.name == "convertAndSend") {
                if (state == Broker.DOWN) throw AmqpException("Broker unavailable")
                published += call.arguments[2] as String
            } else if (state == Broker.UNCONFIRMED) {
                throw AmqpTimeoutException("No confirmation")
            }
            null
        }
        val template = Mockito.mock(RabbitTemplate::class.java) { call ->
            (call.arguments[0] as RabbitOperations.OperationsCallback<*>).doInRabbit(operations)
        }
        val outbox = SubNotificationService(RabbitMQService(template, rabbitAdmin, rabbitMQConfiguration))
        fun sentCount() = tempNotifications.getAll().size
        // The rows stay invisible to the scheduled job because this transaction never commits.
        TransactionTemplate(transactionManager).executeWithoutResult {
            it.setRollbackOnly()
            windows.create(scheduledNotice)
            val sentBefore = sentCount()
            assertThat(outbox.queueNextPending()).isFalse()
            assertThat(published).isEmpty()
            state = Broker.UNCONFIRMED
            assertThat(outbox.queueNextPending()).isFalse()
            val id = published.single()
            listener.notificationQueueConsumer(id)
            assertThat(sentCount()).isEqualTo(sentBefore)
            SubNotification.update({ SubNotification.queuedAt.isNull() }) { row ->
                row[createdAt] = now.minusSeconds(600)
            }
            state = Broker.UP
            assertThat(outbox.queueNextPending()).isTrue()
            assertThat(outbox.queueNextPending()).isFalse()
            assertThat(published).containsExactly(id, id)
            repeat(2) { listener.notificationQueueConsumer(id) }
            assertThat(sentCount()).isEqualTo(sentBefore + 1)
            assertThat(subNotifications.getById(id.toULong()).error).isNull()
        }
    }

    @Test
    @ClearInitDatabase
    fun `a duplicate message waits for the one being processed`() {
        addNotificationMethod()
        val id = TransactionTemplate(transactionManager).execute {
            windows.create(scheduledNotice)
            // Marked as queued so that the scheduled job ignores it.
            SubNotification.update({ SubNotification.queuedAt.isNull() }) { it[queuedAt] = Instant.now() }
            SubNotification.selectAll().orderBy(SubNotification.id, SortOrder.DESC).first()[SubNotification.id].value
        }!!
        val sentBefore = tempNotifications.getAll().size
        val duplicate = TransactionTemplate(transactionManager).execute {
            listener.notificationQueueConsumer(id.toString())
            CompletableFuture.runAsync { listener.notificationQueueConsumer(id.toString()) }.also {
                assertThrows<TimeoutException> { it.get(1, TimeUnit.SECONDS) }
            }
        }!!
        duplicate.get(10, TimeUnit.SECONDS)
        assertThat(tempNotifications.getAll().size).isEqualTo(sentBefore + 1)
        // Everybody can read them
        assertThat(tempNotifications.getAll().first().appriseDto!!.urls).singleElement().asString().endsWith(
            "://********",
        )
    }
}

private const val MONITOR_ID = "k6A6bEK7C9pC"
