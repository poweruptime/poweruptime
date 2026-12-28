---
'poweruptime': minor
---

Enable HTTP/3 for the web app and API in production Docker Compose deployments. Traefik now binds UDP port 443 alongside TCP port 443. Allow inbound UDP traffic on port 443 to use HTTP/3.
