---
'poweruptime': patch
---

Fixes

- Apprise notification methods accept the addresses of every service that Apprise supports, for example `tgram://`, `ntfys://` or `pagerduty://`. Before, the form only allowed web addresses.
- The link in a notification opens the check it is about instead of a page that does not exist.
- A recovery is sent as a success instead of an information. Discord and Slack show it in green instead of blue, and incident services such as Opsgenie can tell that the problem is over.
- Team members without admin rights no longer see the passwords, tokens and webhook addresses of notification methods. Team admins see them as before.
