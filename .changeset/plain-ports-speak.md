---
'poweruptime': minor
---

"Ping (Port)" monitors are now called "TCP port", because they always opened a connection to a port. They accept host names and IPv6 addresses, not only IPv4. Existing monitors are converted automatically.

If you create or update monitors with the API, use the type `TCP` with `host` and `port` instead of `PING` with `ip` and `port`. The API also rejects monitors with invalid values, such as an unknown port or a malformed address, instead of saving them.
