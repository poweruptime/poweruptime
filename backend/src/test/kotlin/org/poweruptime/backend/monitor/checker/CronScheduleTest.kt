package org.poweruptime.backend.monitor.checker

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.poweruptime.backend.features.monitor.checkers.push.CronSchedule
import org.poweruptime.backend.features.monitor.checkers.push.CronSyntaxValidator
import java.time.ZonedDateTime

class CronScheduleTest {
    private fun previous(cron: String, time: String, since: String = "2000-01-01T00:00:00Z") = CronSchedule(cron)
        .previous(ZonedDateTime.parse(time), ZonedDateTime.parse(since))
        ?.toLocalDateTime()
        ?.toString()

    @Test
    fun `finds the previous run`() {
        val now = "2027-01-02T15:30:20+01:00[Europe/Vienna]"
        assertThat(previous("* * * * *", now)).isEqualTo("2027-01-02T15:30")
        assertThat(previous("0 2 * * *", now)).isEqualTo("2027-01-02T02:00")
        assertThat(previous("0 16 * * *", now)).isEqualTo("2027-01-01T16:00")
        assertThat(previous("0 2 * * MON", now)).isEqualTo("2026-12-28T02:00")
        assertThat(previous("0 2 1 1 *", now)).isEqualTo("2027-01-01T02:00")
        assertThat(previous("0 0 29 2 *", now)).isEqualTo("2024-02-29T00:00")
        assertThat(previous("0 0 31 2 *", now)).isNull()
        // Only on Mondays, which is rare
        assertThat(previous("0 0 29 2 MON", now)).isEqualTo("2016-02-29T00:00")
    }

    @Test
    fun `a run at the same time counts`() {
        assertThat(previous("0 2 * * *", "2027-01-02T02:00:00Z")).isEqualTo("2027-01-02T02:00")
        assertThat(previous("0 2 * * *", "2027-01-02T02:30:00Z", since = "2027-01-02T02:00:00Z"))
            .isEqualTo("2027-01-02T02:00")
        assertThat(previous("0 2 * * *", "2027-01-02T02:30:00Z", since = "2027-01-02T02:00:01Z")).isNull()
    }

    @Test
    fun `notices hours that a time zone skips`() {
        val schedule = CronSchedule("30 2 ? MAR SUNL")
        fun isPossible(time: String) = schedule.isPossible(ZonedDateTime.parse(time))
        assertThat(isPossible("2027-01-02T00:00:00Z")).isTrue()
        assertThat(isPossible("2027-01-02T00:00:00+01:00[Europe/Vienna]")).isFalse()
    }

    @Test
    fun `only accepts five fields`() {
        fun isValid(value: String?) = CronSyntaxValidator().isValid(value, org.mockito.Mockito.mock())
        assertThat(listOf(null, "0 2 * * *", "0 0 29 2 *", "*/5 8-17 * * MON-FRI")).allMatch { isValid(it) }
        assertThat(listOf("", "abc", "0 2 * *", "0 0 2 * * *", "61 2 * * *", "@daily", "0 0 31 2 *")).noneMatch {
            isValid(
                it,
            )
        }
    }
}
