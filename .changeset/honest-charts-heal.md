---
'poweruptime': patch
---

Fixes

- The uptime of the last year is calculated instead of always showing 100%. A monitor with a shorter history shows the uptime of the days it has.
- A rising ping is shown in red and a falling ping in green, not the other way around.
- The ping chart shows a gap during an outage instead of a ping of 0 ms.
- Days with less than 90% uptime are no longer green in the uptime heatmap.
- A new monitor no longer misses its first check.
- Password forms only show that the passwords do not match after both were entered.
- Deleted monitors are no longer listed in notification methods. A restored monitor still gets its notification methods back, even if they were saved in the meantime.
