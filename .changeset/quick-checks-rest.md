---
'poweruptime': minor
---

Choose how long the logs of failed checks are kept, for the whole instance and for each team. They are kept for 90 days by default.

All other check logs are now kept for 30 days by default instead of 182 days, because they use most of the disk space. This deletes older logs soon after the update. If you have saved your own retention settings, your value stays. To keep older logs, save a longer time in the settings before you update.

Improvements

- Public status pages, monitors and the monitor list load much faster on instances with a long history.
- Hosts that answer slowly or not at all no longer slow down the rest of poweruptime while they are checked.
- Logos and profile pictures are cached by the browser instead of being downloaded again on every page.
- Old check results are deleted even if their logs should have been kept longer.
