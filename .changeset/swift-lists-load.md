---
'poweruptime': minor
---

Lists, charts and the dashboard load much faster, most of all with a long history of checks. The database can now find checks, monitors and notifications with its indexes instead of reading whole tables, which also makes every check cheaper to save. The status changes on the dashboard, which took many seconds with millions of checks, appear right away.

The first start after the upgrade creates new indexes for the checks. With millions of checks, this can take from a few seconds to a few minutes.

The total number of checks in lists with more than 10,000 checks is updated every 10 minutes.

Fixes

- The list of sent notifications of a team or user no longer shows each notification once per monitor.
