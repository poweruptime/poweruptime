package org.poweruptime.backend.features.monitor.checkers.push

import jakarta.validation.Constraint
import jakarta.validation.ConstraintValidator
import jakarta.validation.ConstraintValidatorContext
import jakarta.validation.Payload
import org.springframework.scheduling.support.CronExpression
import java.time.Duration
import java.time.ZoneOffset
import java.time.ZonedDateTime
import kotlin.reflect.KClass

/** How far to look back first, from often to rarely running schedules */
private val lookBacks = listOf(1L, 7L, 32L, 366L).map(Duration::ofDays)

/** When a job should run, in the common form with five fields: minute, hour, day of month, month and day of week */
class CronSchedule(expression: String) {
    // Spring has a field for seconds in front
    private val cron = CronExpression.parse("0 ${expression.trim()}")

    init {
        require(expression.trim().split(whitespace).size == FIELDS) { "A cron expression has five fields" }
    }

    /** The last time the job should have run between [since] and [time], or null if there was none */
    fun previous(time: ZonedDateTime, since: ZonedDateTime): ZonedDateTime? = lookBacks
        .asSequence()
        .map { time.minus(it) }
        .takeWhile { it.isAfter(since) }
        // The next run is searched after a time, but one at the same time counts
        .plus(since.minusNanos(1))
        .firstNotNullOfOrNull { start ->
            generateSequence(next(start)) { next(it) }.takeWhile { !it.isAfter(time) }.lastOrNull()
        }

    /** Some never run, such as on the 31st of February, or in the hour that a time zone skips */
    fun isPossible(from: ZonedDateTime): Boolean = next(from) != null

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
        value == null || runCatching { CronSchedule(value).isPossible(ZonedDateTime.now(ZoneOffset.UTC)) }.getOrDefault(
            false,
        )
}
