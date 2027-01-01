package org.poweruptime.backend

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.poweruptime.backend.core.ModelFactory
import org.poweruptime.backend.features.monitor.service.buildPingTimelineResponse
import org.poweruptime.backend.features.monitor.service.generatePingTimelineEntries
import java.time.Instant

private const val PRECISION_IN_SECONDS = 15 * 60L

class PingTimelineTest {
    private val start = Instant.parse("2026-01-01T12:00:00Z")

    private fun getTimeline(vararg pings: Pair<Long, Long?>) = buildPingTimelineResponse(
        entries = generatePingTimelineEntries(
            start,
            start.plusSeconds(3 * PRECISION_IN_SECONDS),
            PRECISION_IN_SECONDS * 1000,
        ),
        checkResults = pings.map { (secondsAfterStart, pingMs) ->
            ModelFactory.getTestCheckResult(pickedUpAt = start.plusSeconds(secondsAfterStart), pingMs = pingMs)
        },
        halfPrecisionSeconds = PRECISION_IN_SECONDS / 2,
    )

    @Test
    fun `test buckets without a ping are null instead of 0`() {
        val timeline = getTimeline(
            0L to 120L,
            60L to 180L,
            PRECISION_IN_SECONDS to null,
            3 * PRECISION_IN_SECONDS to 210L,
        )

        assertThat(timeline.data.map { it.value }).containsExactly(150L, null, null, 210L)
        assertThat(timeline.smallestValue).isEqualTo(150L)
        assertThat(timeline.highestValue).isEqualTo(250L)
    }

    @Test
    fun `test average counts every ping instead of every bucket`() {
        val timeline = getTimeline(0L to 100L, 60L to 100L, 120L to 100L, PRECISION_IN_SECONDS to 1000L)

        assertThat(timeline.data.map { it.value }).containsExactly(100L, 1000L, null, null)
        assertThat(timeline.averagePingMs).isEqualTo(325L)
    }

    @Test
    fun `test a measured ping of 0 ms is kept`() {
        assertThat(getTimeline(0L to 0L).data.map { it.value }).containsExactly(0L, null, null, null)
    }

    @Test
    fun `test timeline without data`() {
        val timeline = getTimeline()

        assertThat(timeline.data.map { it.value }).containsOnlyNulls().hasSize(4)
        assertThat(timeline.averagePingMs).isNull()
        assertThat(timeline.smallestValue).isEqualTo(0L)
        assertThat(timeline.highestValue).isEqualTo(0L)
    }
}
