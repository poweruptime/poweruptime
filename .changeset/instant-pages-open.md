---
'poweruptime': patch
---

Improvements

- Pages open two to five times faster, because the app loads their code in the background and no longer waits a moment before it loads a list.
- The name and status of a monitor are there as soon as you click it in a list.
- Hidden tabs, like the settings of a monitor, only load once you open them.
- Tables of checks keep their rows while the next page loads.
- The dashboard loads the latest checks of up to 50 monitors with one request. It is also available with API tokens as `GET /v1/check-result/latest`.

Bug Fixes

- "Cancel" on a new page did nothing if you clicked it before the team was loaded.
