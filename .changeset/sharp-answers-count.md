---
'poweruptime': minor
---

HTTP monitors can check more of an answer: compare values in a JSON answer, make sure that a text is missing, and set how long an answer may take. They can also send your own headers and sign in with a bearer token.

Push monitors can follow the schedule of your job. Enter a cron expression such as `0 2 * * *`, and the monitor only reports a problem when a run is missing. With a grace period, calls may arrive later than expected.
