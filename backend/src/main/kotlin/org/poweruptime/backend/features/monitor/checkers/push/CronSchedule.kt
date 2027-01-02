package org.poweruptime.backend.features.monitor.checkers.push

import jakarta.validation.Constraint
import jakarta.validation.ConstraintValidator
import jakarta.validation.ConstraintValidatorContext
import jakarta.validation.Payload
import org.springframework.scheduling.support.CronExpression
import java.time.Duration
import java.time.ZonedDateTime
import kotlin.reflect.KClass

/** How far to look back, from often to rarely running schedules. The last one finds the 29th of February. */
private val lookBacks = listOf(1L, 7L, 32L, 366L, 366L * 9).map(Duration::ofDays)

/** When a job should run, in the common form with five fields: minute, hour, day of month, month and day of week */
class CronSchedule(expression: String) {
    // Spring has a field for seconds in front
    private val cron = CronExpression.parse("0 ${expression.trim()}")

    init {
        require(expression.trim().split(whitespace).size == FIELDS) { "A cron expression has five fields" }
    }

    /** The last time the job should have run until [time], or null if it never did */
    fun previous(time: ZonedDateTime): ZonedDateTime? = lookBacks.firstNotNullOfOrNull { lookBack ->
        generateSequence(next(time.minus(lookBack))) { next(it) }
            .takeWhile { !it.isAfter(time) }
            .lastOrNull()
    }

    /** Some never run, such as on the 31st of February */
    fun isPossible(): Boolean = next(ZonedDateTime.now()) != null

    private fun next(time: ZonedDateTime): ZonedDateTime? = cron.next(time)

    companion object {
        private const val FIELDS = 5
        private val whitespace = Regex("\\s+")
    }
}

@Target(AnnotationTarget.FIELD, AnnotationTarget.PROPERTY_GETTER, AnnotationTarget.VALUE_PARAMETER)
@Retention(AnnotationRetention.RUNTIME)
@Constraint(validatedBy = [CronSyntaxValidator::class])
@MustBeDocumented
annotation class CronSyntax(
    val message: String = "Must be a cron expression with five fields, such as '0 2 * * *'",
    val groups: Array<KClass<*>> = [],
    val payload: Array<KClass<out Payload>> = [],
)

class CronSyntaxValidator : ConstraintValidator<CronSyntax, String> {
    override fun isValid(value: String?, context: ConstraintValidatorContext): Boolean =
        value == null || runCatching { CronSchedule(value).isPossible() }.getOrDefault(false)
}
