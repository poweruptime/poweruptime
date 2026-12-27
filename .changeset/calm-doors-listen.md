---
'poweruptime': patch
---

Security and login

- Users can only end their own sessions.
- Using a refresh token a second time ends its session for good.
- The first-time setup only accepts the complete code from the test email.
- The codes of an authenticator app are also accepted shortly before and after they change.
- A backup code works only once, even for logins at the same moment, and the email about few remaining backup codes is sent.
- Behind the reverse proxy, the rate limit counts each visitor on their own instead of all of them together.
- The web app says when there were too many requests, instead of showing a wrong password or logging out.

Fixes

- If a change fails halfway through, nothing of it is saved.
- The list of sessions shows when a session was last used, and old sessions are cleaned up again.
- Turning off MFA without having set it up answers with a clear error.
- The clean-up of temporary notifications removes the old ones instead of the new ones.
- `MAIL_IGNORE_TLS_ERRORS` works, and the timeouts also apply to mail servers with TLS.
- An empty `MAIL_PORT` no longer stops the backend from starting, `587` is used instead.
- Admins get the email about a new version, and the list of dead letters loads.
- The web server no longer needs to reach its own public address to render pages.

Upgrading: The `proxy` network in `infrastructure/_base.yml` has new, private address ranges (`10.187.94.0/24` and `fd5c:8e1a:70f3::/112`), and the backend only trusts the fixed address of Traefik in it. `./pu up` recreates the network and restarts the containers in it. If you connected other containers to this network, disconnect them first.
