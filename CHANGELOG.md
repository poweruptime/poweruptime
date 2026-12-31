# Changelog

## 0.8.0

### Minor Changes

- 45db50d: Use the poweruptime API from scripts and pipelines with API tokens. Create a token in your profile or team settings, limit it to one team and the permissions it needs, and choose when it expires. Team admins can see and revoke all tokens of their team. Only system admins can create tokens until you allow it for all users in the instance settings.
- 45db50d: Call the API from your server or CI with `purl`, a small script that only needs `curl`. Requests with an API token no longer need a team ID.
- 56562c1: Schedule maintenance for selected monitors or start it immediately. Choose when to notify your team, pause checks or adjust alerts, and extend or end maintenance as needed. Publish a description and timestamped updates on status pages while keeping internal notes private.
- 43fc881: Enable HTTP/3 for the web app and API in production Docker Compose deployments. Traefik now binds UDP port 443 alongside TCP port 443. Allow inbound UDP traffic on port 443 to use HTTP/3.

## 0.7.0

### Minor Changes

- c506df4: Security and login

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

  Upgrading: The `proxy` network in `infrastructure/_base.yml` has a new, private IPv6 range. `./pu up` recreates the network and restarts the containers in it. If you connected other containers to this network, disconnect them first.

### Patch Changes

- 4ab01de: Keep the RabbitMQ node name stable when Docker Compose recreates the broker.

  Before upgrading, run `docker exec poweruptime-rabbitmq hostname` and set `RABBIT_NODE_HOSTNAME` in `.env` to the result to keep existing queues and messages available. New installations default to `poweruptime-rabbitmq`.

## 0.6.1

### Patch Changes

- 7fcab18: Upgrade the bundled PostgreSQL service to version 18 and Apprise to version 2. Existing PostgreSQL installations must migrate their data before upgrading; see [Upgrading PostgreSQL](https://github.com/poweruptime/poweruptime/blob/main/infrastructure/README.md#upgrading-postgresql).

  Keep check results fresh across live updates and include recent dependency and runtime updates.

  Use Changesets to prepare releases, with one changelog for both channels and beta versions such as `0.6.1-beta.0`. Existing timestamp-based beta versions remain supported by the update checker.

## 0.6.1-beta.0

### Patch Changes

- 7fcab18: Upgrade the bundled PostgreSQL service to version 18 and Apprise to version 2. Existing PostgreSQL installations must migrate their data before upgrading; see [Upgrading PostgreSQL](https://github.com/poweruptime/poweruptime/blob/main/infrastructure/README.md#upgrading-postgresql).

  Keep check results fresh across live updates and include recent dependency and runtime updates.

  Use Changesets to prepare releases, with one changelog for both channels and beta versions such as `0.6.1-beta.0`. Existing timestamp-based beta versions remain supported by the update checker.

## 0.6.0-beta-1794308547 - 2026-11-10

### <!-- 0 -->🚀 Features

- Relace chart library by Dafnik ([31485f0](https://github.com/poweruptime/poweruptime/commit/31485f0ed778808a98d80c99d467a92bd26ec71c))
- Improve og image generation by Dafnik ([63fe9fd](https://github.com/poweruptime/poweruptime/commit/63fe9fd8c40f70fceb2bec50189473ce3c2bb267))
- Dialog hide close button by Dafnik ([b670cc3](https://github.com/poweruptime/poweruptime/commit/b670cc3239219dd5b918d76282d5606ac2b881b9))
- Add code based oauth2 login flow (#735) by Dafnik ([ad97585](https://github.com/poweruptime/poweruptime/commit/ad9758522b3acd87f848ab5ee4832c937ff5a074))
- Use rxMethod for push service connect (#740) by Dafnik ([572e34f](https://github.com/poweruptime/poweruptime/commit/572e34fa4e9364a8958cb5a80cab768809764374)), feat:make one day uptime calculation batch based

* feat: only make 4 check result requests concurrently

* fix: duplicate store update

* fix: return 100% uptime

* fix: new check results and notifications order

* fix: add necessary allowed hosts

* feat(web): optimize chunks

* fix(web): notification store

* fix: postgresql healtcheck role not exist

* fix(web): allowed hosts

- Add better web server startup information by Dafnik ([b2df8db](https://github.com/poweruptime/poweruptime/commit/b2df8db2683c38255dcddccafac8cd40f63f5352))
- Spread monitor start 120 seconds apart by Dafnik ([e1ac007](https://github.com/poweruptime/poweruptime/commit/e1ac007ffcbcb2dbda4fbe65de102ef76a1f8184))
- Enhance styling by Dafnik ([8626e6c](https://github.com/poweruptime/poweruptime/commit/8626e6c833dc349a5b73baae66adfbb0f7896b4f))
- Use spartan (tanstack) charts by Dafnik ([db6e5d6](https://github.com/poweruptime/poweruptime/commit/db6e5d68f1c6b7369e70a39051c2c2879298c253))

### <!-- 1 -->🐛 Bug Fixes

- Beta version display by Dafnik ([190fcc8](https://github.com/poweruptime/poweruptime/commit/190fcc843330875b0530d7f8fcf23e3153ff944e))
- LastCheckResults store only having one item or having duplicate items by Dafnik ([127407f](https://github.com/poweruptime/poweruptime/commit/127407fc3f189778bfef47781f84f56d88841c62))
- Confirm with user before pruning unused images by Dafnik ([5752aed](https://github.com/poweruptime/poweruptime/commit/5752aedcea08fe511e639d596e5b7623b465ca17))
- Do not return monitors which team has been deleted by Dafnik ([d50f9b3](https://github.com/poweruptime/poweruptime/commit/d50f9b34473b9535407254bde2457447cb09a42f))
- Scheduled check result log entry deletion not working by Dafnik ([6339e14](https://github.com/poweruptime/poweruptime/commit/6339e14202eb312328ad7c8f3df7fdc0b440f895))
- Use hosts of environment for allowed hosts (#746) by Dafnik ([71cfb32](https://github.com/poweruptime/poweruptime/commit/71cfb327f0a64c91a17a6219e8f02206cb7e48f5))
- Trust proxy headers by Dafnik ([a707489](https://github.com/poweruptime/poweruptime/commit/a70748950e7b25e972e3a5ba343b389809cebe69))
- Docker image prune running on negative answer by Dafnik ([b25b137](https://github.com/poweruptime/poweruptime/commit/b25b13738077572aed7e9f5bfc4e3743a97ab517))
- Cli source env by Dafnik ([46316be](https://github.com/poweruptime/poweruptime/commit/46316be072d361cb91908064b9838e8c998927e8))
- Ssr x-forwarded headers by Dafnik ([0c923a5](https://github.com/poweruptime/poweruptime/commit/0c923a5e9a8fee40dc676bd19b04026fff9b1a39))
- IsRefreshing is not reset when refresh fails, so later 401s can hang behind nextAccessTokenSubject by Dafnik ([7a7d1ea](https://github.com/poweruptime/poweruptime/commit/7a7d1eaa61e66b6eeab5184264f8fd312d056fb6))
- Hit logout endpoint by Dafnik ([32de561](https://github.com/poweruptime/poweruptime/commit/32de5616b1b1da4a2aead05db09f5e73108ebb8f))
- Monitor & notification method clone new team id not validated by Dafnik ([954697f](https://github.com/poweruptime/poweruptime/commit/954697f42d3a387f76b1915c5f252c943abd3bcd))
- Notification method clone by Dafnik ([73d2cb1](https://github.com/poweruptime/poweruptime/commit/73d2cb12bb7f45af8c19748c5e08d94d0a80037e))
- Is system admin guard not redirecting by Dafnik ([18fb0f4](https://github.com/poweruptime/poweruptime/commit/18fb0f49192dafad9a31fc6c0f554d0761f4af50))
- Add trust OAuth provider MFA instance setting by Dafnik ([35e28c3](https://github.com/poweruptime/poweruptime/commit/35e28c31d30e498d1aa0acb1c64a28e2189fefc5))
- Sanitize all user html before rendering by Dafnik ([02338df](https://github.com/poweruptime/poweruptime/commit/02338df6b0f60019a1f4c676a37ff18b2d8e2069))
- Ssr content flash (#813) by Dafnik ([320b056](https://github.com/poweruptime/poweruptime/commit/320b056de2173e0d8fd1ef62ffdcdd786da56c60))
- Date range input button by Dafnik ([4b2f486](https://github.com/poweruptime/poweruptime/commit/4b2f486ee9637f8db36eefb68d4d0facfce8c343))
- Auto-pick date range button ids by Dafnik ([70cf282](https://github.com/poweruptime/poweruptime/commit/70cf282ec64529c4c5efb684344eab38eb1df6c3))
- Keep check results fresh across live updates (#831) by Dafnik ([3f01686](https://github.com/poweruptime/poweruptime/commit/3f01686766429ed14c3ad15d1876e0239d4f7e60))

### <!-- 2 -->🚜 Refactor

- HlmLabel to hlmFieldLabel by Dafnik ([84382be](https://github.com/poweruptime/poweruptime/commit/84382beb0f31c5faccfb6774e92e245ba8f8f741))
- Speed up monitor fetching by Dafnik ([1af2aa5](https://github.com/poweruptime/poweruptime/commit/1af2aa5c674a0c8afb72ec588b1c312386e4cbd6))
- Remove unused method by Dafnik ([d889473](https://github.com/poweruptime/poweruptime/commit/d889473496aca8925c5ac8e2272239252b9019d9))
- PatchState (#755) by Dafnik ([e845574](https://github.com/poweruptime/poweruptime/commit/e845574c5aba762a185c9ee2085fbca550e70165))
- Use tw no-scrollbar by Dafnik ([9aa63f1](https://github.com/poweruptime/poweruptime/commit/9aa63f1f3e23bf483333e6839f08f44b06564359))

### <!-- 5 -->🎨 Styling

- Format by Dafnik ([c1b81f0](https://github.com/poweruptime/poweruptime/commit/c1b81f08747a31a3ebac7c3f7f7b87419a9c99cf))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Remove not needed close prs infrastructure action by Dafnik ([c56245b](https://github.com/poweruptime/poweruptime/commit/c56245bbe2157ac9ab726e5ce34ca3707455161b))
- Remove unused css by Dafnik ([5f0dddc](https://github.com/poweruptime/poweruptime/commit/5f0dddcef6f78d38d9b867c74e6c9242edfbcaa2))
- Kotlin way by Dafnik ([6dcb60f](https://github.com/poweruptime/poweruptime/commit/6dcb60f0ff6d14524e08b1a9b43cbd0d3a92cbb5))
- Remove unused dependencies by Dafnik ([9b3ab9b](https://github.com/poweruptime/poweruptime/commit/9b3ab9b69987a81b6a5c0b1c38d902cf92c31b6d))
- Remove duplicate loading indicator by Dafnik ([597dad1](https://github.com/poweruptime/poweruptime/commit/597dad19abb28a4d45bd159a27615d23b1257c3f))
- Include infrastructure changes in ci-infra path condition by Dafnik ([7b5cf1d](https://github.com/poweruptime/poweruptime/commit/7b5cf1d410f222c7962e6a06f1ab20bc4f688d1b))
- Update spartan by Dafnik ([c915717](https://github.com/poweruptime/poweruptime/commit/c915717e77cada90ed5f1d3dc655a18757116375))
- Align dependency versions by Dafnik ([811882d](https://github.com/poweruptime/poweruptime/commit/811882ddb78deefb1d16520a3e224fae969a591a))
- Remove hlmIcons by Dafnik ([79e46ec](https://github.com/poweruptime/poweruptime/commit/79e46ec9445b089612e311a7073ed42504509094))
- Upgrade PostgreSQL to v18 (#832) by Dafnik ([9fda092](https://github.com/poweruptime/poweruptime/commit/9fda09236d7e82e316cd6fc45bdd09e3e33e338d))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.0-beta-1777913261...0.6.0-beta-1794308547)

## 0.5.9 - 2026-10-12

### <!-- 0 -->🚀 Features

- Enhance styling by Dafnik ([8626e6c](https://github.com/poweruptime/poweruptime/commit/8626e6c833dc349a5b73baae66adfbb0f7896b4f))
- Use spartan (tanstack) charts by Dafnik ([db6e5d6](https://github.com/poweruptime/poweruptime/commit/db6e5d68f1c6b7369e70a39051c2c2879298c253))

### <!-- 1 -->🐛 Bug Fixes

- Ssr content flash (#813) by Dafnik ([320b056](https://github.com/poweruptime/poweruptime/commit/320b056de2173e0d8fd1ef62ffdcdd786da56c60))
- Date range input button by Dafnik ([4b2f486](https://github.com/poweruptime/poweruptime/commit/4b2f486ee9637f8db36eefb68d4d0facfce8c343))
- Auto-pick date range button ids by Dafnik ([70cf282](https://github.com/poweruptime/poweruptime/commit/70cf282ec64529c4c5efb684344eab38eb1df6c3))

### <!-- 2 -->🚜 Refactor

- Use tw no-scrollbar by Dafnik ([9aa63f1](https://github.com/poweruptime/poweruptime/commit/9aa63f1f3e23bf483333e6839f08f44b06564359))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Include infrastructure changes in ci-infra path condition by Dafnik ([7b5cf1d](https://github.com/poweruptime/poweruptime/commit/7b5cf1d410f222c7962e6a06f1ab20bc4f688d1b))
- Update spartan by Dafnik ([c915717](https://github.com/poweruptime/poweruptime/commit/c915717e77cada90ed5f1d3dc655a18757116375))
- Align dependency versions by Dafnik ([811882d](https://github.com/poweruptime/poweruptime/commit/811882ddb78deefb1d16520a3e224fae969a591a))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.8...0.5.9)

## 0.5.8 - 2026-09-24

### <!-- 0 -->🚀 Features

- Spread monitor start 120 seconds apart by Dafnik ([e1ac007](https://github.com/poweruptime/poweruptime/commit/e1ac007ffcbcb2dbda4fbe65de102ef76a1f8184))

### <!-- 1 -->🐛 Bug Fixes

- IsRefreshing is not reset when refresh fails, so later 401s can hang behind nextAccessTokenSubject by Dafnik ([7a7d1ea](https://github.com/poweruptime/poweruptime/commit/7a7d1eaa61e66b6eeab5184264f8fd312d056fb6))
- Hit logout endpoint by Dafnik ([32de561](https://github.com/poweruptime/poweruptime/commit/32de5616b1b1da4a2aead05db09f5e73108ebb8f))
- Monitor & notification method clone new team id not validated by Dafnik ([954697f](https://github.com/poweruptime/poweruptime/commit/954697f42d3a387f76b1915c5f252c943abd3bcd))
- Notification method clone by Dafnik ([73d2cb1](https://github.com/poweruptime/poweruptime/commit/73d2cb12bb7f45af8c19748c5e08d94d0a80037e))
- Is system admin guard not redirecting by Dafnik ([18fb0f4](https://github.com/poweruptime/poweruptime/commit/18fb0f49192dafad9a31fc6c0f554d0761f4af50))
- Add trust OAuth provider MFA instance setting by Dafnik ([35e28c3](https://github.com/poweruptime/poweruptime/commit/35e28c31d30e498d1aa0acb1c64a28e2189fefc5))
- Sanitize all user html before rendering by Dafnik ([02338df](https://github.com/poweruptime/poweruptime/commit/02338df6b0f60019a1f4c676a37ff18b2d8e2069))

### <!-- 2 -->🚜 Refactor

- Remove unused method by Dafnik ([d889473](https://github.com/poweruptime/poweruptime/commit/d889473496aca8925c5ac8e2272239252b9019d9))
- PatchState (#755) by Dafnik ([e845574](https://github.com/poweruptime/poweruptime/commit/e845574c5aba762a185c9ee2085fbca550e70165))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Kotlin way by Dafnik ([6dcb60f](https://github.com/poweruptime/poweruptime/commit/6dcb60f0ff6d14524e08b1a9b43cbd0d3a92cbb5))
- Remove unused dependencies by Dafnik ([9b3ab9b](https://github.com/poweruptime/poweruptime/commit/9b3ab9b69987a81b6a5c0b1c38d902cf92c31b6d))
- Remove duplicate loading indicator by Dafnik ([597dad1](https://github.com/poweruptime/poweruptime/commit/597dad19abb28a4d45bd159a27615d23b1257c3f))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.7...0.5.8)

## 0.5.7 - 2026-05-29

### <!-- 1 -->🐛 Bug Fixes

- Cli source env by Dafnik ([46316be](https://github.com/poweruptime/poweruptime/commit/46316be072d361cb91908064b9838e8c998927e8))
- Ssr x-forwarded headers by Dafnik ([0c923a5](https://github.com/poweruptime/poweruptime/commit/0c923a5e9a8fee40dc676bd19b04026fff9b1a39))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.6...0.5.7)

## 0.5.6 - 2026-05-28

### <!-- 0 -->🚀 Features

- Add better web server startup information by Dafnik ([b2df8db](https://github.com/poweruptime/poweruptime/commit/b2df8db2683c38255dcddccafac8cd40f63f5352))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.5...0.5.6)

## 0.5.5 - 2026-05-28

### <!-- 1 -->🐛 Bug Fixes

- Trust proxy headers by Dafnik ([a707489](https://github.com/poweruptime/poweruptime/commit/a70748950e7b25e972e3a5ba343b389809cebe69))
- Docker image prune running on negative answer by Dafnik ([b25b137](https://github.com/poweruptime/poweruptime/commit/b25b13738077572aed7e9f5bfc4e3743a97ab517))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.4...0.5.5)

## 0.5.4 - 2026-05-28

### <!-- 1 -->🐛 Bug Fixes

- Use hosts of environment for allowed hosts (#746) by Dafnik ([71cfb32](https://github.com/poweruptime/poweruptime/commit/71cfb327f0a64c91a17a6219e8f02206cb7e48f5))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.3...0.5.4)

## 0.5.3 - 2026-05-28

### <!-- 0 -->🚀 Features

- Use rxMethod for push service connect (#740) by Dafnik ([572e34f](https://github.com/poweruptime/poweruptime/commit/572e34fa4e9364a8958cb5a80cab768809764374)), feat:make one day uptime calculation batch based

* feat: only make 4 check result requests concurrently

* fix: duplicate store update

* fix: return 100% uptime

* fix: new check results and notifications order

* fix: add necessary allowed hosts

* feat(web): optimize chunks

* fix(web): notification store

* fix: postgresql healtcheck role not exist

* fix(web): allowed hosts

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.2...0.5.3)

## 0.5.2 - 2026-05-21

### <!-- 1 -->🐛 Bug Fixes

- LastCheckResults store only having one item or having duplicate items by Dafnik ([127407f](https://github.com/poweruptime/poweruptime/commit/127407fc3f189778bfef47781f84f56d88841c62))
- Confirm with user before pruning unused images by Dafnik ([5752aed](https://github.com/poweruptime/poweruptime/commit/5752aedcea08fe511e639d596e5b7623b465ca17))
- Do not return monitors which team has been deleted by Dafnik ([d50f9b3](https://github.com/poweruptime/poweruptime/commit/d50f9b34473b9535407254bde2457447cb09a42f))
- Scheduled check result log entry deletion not working by Dafnik ([6339e14](https://github.com/poweruptime/poweruptime/commit/6339e14202eb312328ad7c8f3df7fdc0b440f895))

### <!-- 2 -->🚜 Refactor

- HlmLabel to hlmFieldLabel by Dafnik ([84382be](https://github.com/poweruptime/poweruptime/commit/84382beb0f31c5faccfb6774e92e245ba8f8f741))
- Speed up monitor fetching by Dafnik ([1af2aa5](https://github.com/poweruptime/poweruptime/commit/1af2aa5c674a0c8afb72ec588b1c312386e4cbd6))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Remove not needed close prs infrastructure action by Dafnik ([c56245b](https://github.com/poweruptime/poweruptime/commit/c56245bbe2157ac9ab726e5ce34ca3707455161b))
- Remove unused css by Dafnik ([5f0dddc](https://github.com/poweruptime/poweruptime/commit/5f0dddcef6f78d38d9b867c74e6c9242edfbcaa2))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.1...0.5.2)

## 0.5.1 - 2026-05-14

### <!-- 0 -->🚀 Features

- Relace chart library by Dafnik ([31485f0](https://github.com/poweruptime/poweruptime/commit/31485f0ed778808a98d80c99d467a92bd26ec71c))
- Improve og image generation by Dafnik ([63fe9fd](https://github.com/poweruptime/poweruptime/commit/63fe9fd8c40f70fceb2bec50189473ce3c2bb267))
- Dialog hide close button by Dafnik ([b670cc3](https://github.com/poweruptime/poweruptime/commit/b670cc3239219dd5b918d76282d5606ac2b881b9))
- Add code based oauth2 login flow (#735) by Dafnik ([ad97585](https://github.com/poweruptime/poweruptime/commit/ad9758522b3acd87f848ab5ee4832c937ff5a074))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.0...0.5.1)

## 0.5.0 - 2026-05-04

### <!-- 0 -->🚀 Features

- Exposed rewrite (#440) by Dominik ([defed34](https://github.com/poweruptime/poweruptime/commit/defed343be403301c9a960675093f7fd1573e889)), feat:web exposed migration
- Help center (#465) by Dominik ([974d957](https://github.com/poweruptime/poweruptime/commit/974d95747f98d3f6dcd5105d6393f1e4c872caf4))
- Jackson v3 by Dafnik ([6b9953c](https://github.com/poweruptime/poweruptime/commit/6b9953cdda61d99213191adca7da87e41282cbf9))
- Migrate svgs to icons by Dafnik ([a88c461](https://github.com/poweruptime/poweruptime/commit/a88c461d3b8ab32e5f23bde12b6247cc70397991))
- Performance improvements by Dafnik ([2d94a0b](https://github.com/poweruptime/poweruptime/commit/2d94a0b513eaefb3ba3f8d7bc2d2f7ea9c833f68))
- Spartan ui by Dafnik ([04424dc](https://github.com/poweruptime/poweruptime/commit/04424dc0e8c2adcf7b1263b300d4a165fda87581)), feat:migrate material sidenav to spartan sidebar
- Instance settings navigation by Dafnik ([a1f375c](https://github.com/poweruptime/poweruptime/commit/a1f375cd0b0ae46d4f0ef0c4927cac960a528f2d))
- Breadcrumbs by Dafnik ([d907e45](https://github.com/poweruptime/poweruptime/commit/d907e453ae8071bbbffc94df70b61e0b65844bb0))
- Version check updates by Dafnik ([70c2c85](https://github.com/poweruptime/poweruptime/commit/70c2c8593d94d92d15499b7444ee2236f1fa792b))
- Remove notification dependency on check result by Dafnik ([5750445](https://github.com/poweruptime/poweruptime/commit/575044513e0f212a8619026ed578810c84f09bfd))
- Add hlm paginator and table by Dafnik ([e281ddf](https://github.com/poweruptime/poweruptime/commit/e281ddf2fe0ca9f5c7fcc8147e70fd7af214be91)), feat:migrate injectQueryParams
- Checkresult and notification list refactor by Dafnik ([82ddad1](https://github.com/poweruptime/poweruptime/commit/82ddad17b81d75879bbc7144c53b6585cf6e319d))
- Checkresult and notification list refactor by Dafnik ([13ce39d](https://github.com/poweruptime/poweruptime/commit/13ce39da64be10f97525c2f4e3d6188ab6a515d7))
- Add generic filter & user table refactor by Dafnik ([86368e5](https://github.com/poweruptime/poweruptime/commit/86368e502a9f1332caa061f9fb6267db50f27991))
- Team & instance info refactor by Dafnik ([76c5b43](https://github.com/poweruptime/poweruptime/commit/76c5b436a31d3b1aee69808064eaebb4ca5e3c5d))
- Update to dfx-theme by Dafnik ([a1f6ef0](https://github.com/poweruptime/poweruptime/commit/a1f6ef0f37c1358c348c56d794042e14e1548f55)), feat:refactor user profile settings design
- About dialog style refactor by Dafnik ([e45d830](https://github.com/poweruptime/poweruptime/commit/e45d8305945853ec96fce5ee18eee9e745b53b4a))
- Profile hlm migration by Dafnik ([c00eee4](https://github.com/poweruptime/poweruptime/commit/c00eee4b05411f231dea81bb7d63f8c322e7c05e))
- Migrate monitor detail to spartan by Dafnik ([c50e6da](https://github.com/poweruptime/poweruptime/commit/c50e6dadb00b26350eb82edb7599142cbf13f9c8))
- Monitor detail, team setting lists by Dafnik ([50b8a73](https://github.com/poweruptime/poweruptime/commit/50b8a7384d1bc4f02d6cefc4883084b29c95ab34))
- Remove material extensions and tailwindcss-motion by Dafnik ([7bc5728](https://github.com/poweruptime/poweruptime/commit/7bc572819787a87c2e74558dec74247af84a8b4c))
- Refactor mfa ui by Dafnik ([a19d07c](https://github.com/poweruptime/poweruptime/commit/a19d07cdd8b26090de1859e13f31e84d44e1b6dd))
- Ping statistics by Dafnik ([be58bc7](https://github.com/poweruptime/poweruptime/commit/be58bc7032174b500a07e54df4522d2ad3cc5495))
- Ping statistics by Dafnik ([8a9e6ff](https://github.com/poweruptime/poweruptime/commit/8a9e6ffaa8f105143f855d10c717c350c9df3bf1))
- Eslint remove unused imports automatically by Dafnik ([8e7ec3e](https://github.com/poweruptime/poweruptime/commit/8e7ec3e510306e242e5a7de1b900b8f1a975111f))
- Add playwright auth tests by Dafnik ([a58dde3](https://github.com/poweruptime/poweruptime/commit/a58dde3eab06e96e7c190e23d98ea2450e722957))
- Add placeholder to password show button by Dafnik ([230b646](https://github.com/poweruptime/poweruptime/commit/230b64639889c78a7a3f10cf61ba8ac08784591a))
- Optimize public status page by Dafnik ([ec8ddf8](https://github.com/poweruptime/poweruptime/commit/ec8ddf872172675ca99c1b24936fc604dc99edf7))
- Migrate status page and notification method table by Dafnik ([8ff452e](https://github.com/poweruptime/poweruptime/commit/8ff452e51c2d0dddc667d944981426fca1477154))
- Migrate monitor list by Dafnik ([3fb79f8](https://github.com/poweruptime/poweruptime/commit/3fb79f88febfc1f6cc28d889dd3f5608017ff96b))
- Remove mat-slide-toggle by Dafnik ([963a8b3](https://github.com/poweruptime/poweruptime/commit/963a8b38c9db515c9a457e796be91247fa380e71))
- Select & select search migration by Dafnik ([ef55ef0](https://github.com/poweruptime/poweruptime/commit/ef55ef0b68f008e7f79d82b3fbc702cc0996961d))
- Spartan migration by Dafnik ([014278f](https://github.com/poweruptime/poweruptime/commit/014278f96484214e22a26a41ee670e6b96b79411)), feat:team invites migration, feat:monitor edit enhancements
- Simplify permission handling by Dafnik ([33a6215](https://github.com/poweruptime/poweruptime/commit/33a6215fd260b68693bf3723506c2d0cea961c44))
- Spartan migration by Dafnik ([7e30ae5](https://github.com/poweruptime/poweruptime/commit/7e30ae51e42d0dfd78bb01a7e41493c4da5c7344)), refactor:pattern directive, refactor:team-select dropdown
- Spartan migration by Dafnik ([0f23d98](https://github.com/poweruptime/poweruptime/commit/0f23d9872c1676dc069df35bc72e5da343b5350b))
- Readd search to status page group edit by Dafnik ([eafad76](https://github.com/poweruptime/poweruptime/commit/eafad7633687bcdf221ab2b4877be764694d9a00))
- Refactor monitor edit form by Dafnik ([c027607](https://github.com/poweruptime/poweruptime/commit/c0276073dd1c1eebc6fb505495982324560d856c))
- Http monitor data refactor by Dafnik ([74285fa](https://github.com/poweruptime/poweruptime/commit/74285faef1a010c3f8ecc47b040c6012cb514444))
- Add monitor card context menu by Dafnik ([55f5a2f](https://github.com/poweruptime/poweruptime/commit/55f5a2f6044b0e8d79787e8837f76be2459291a9))
- Spartan migration by Dafnik ([c003412](https://github.com/poweruptime/poweruptime/commit/c003412e886212df3d808b807a2181c9a54cc77c))
- Spartan migration by Dafnik ([4319bb9](https://github.com/poweruptime/poweruptime/commit/4319bb92e18519a66041b343758491080c8979b4))
- Status page satori open graph image preview by Dafnik ([a727d89](https://github.com/poweruptime/poweruptime/commit/a727d89c1a5490ec1ec8964afdc0ccced9364937))
- Version check form migration by Dafnik ([91aaf23](https://github.com/poweruptime/poweruptime/commit/91aaf238d48e0b3a212d0452823116506bf51ac1)), feat:status page tab migration
- Spartan migration by Dafnik ([40fe027](https://github.com/poweruptime/poweruptime/commit/40fe027e490db708ed25bdda3baf03762e7268f5))
- Spartan migration by Dafnik ([67651f9](https://github.com/poweruptime/poweruptime/commit/67651f9eaaeffa66990b73f09241f61ccb59419a))
- Mentions & file upload spartan rewrite (#577) by Dafnik ([f0c8754](https://github.com/poweruptime/poweruptime/commit/f0c87544aebd1740082a5da325757e69c350a794))
- Team profile picture (#610) by Dafnik ([5e06dc7](https://github.com/poweruptime/poweruptime/commit/5e06dc72e1ac1811289978de26e1540b12a8df73))
- Status page preview enhancements by Dafnik ([6046a37](https://github.com/poweruptime/poweruptime/commit/6046a3758df4f706cec007c2846f3b074a3cb05e))
- Enhance DNS & SSL Certificate logs by Dafnik ([0a7df92](https://github.com/poweruptime/poweruptime/commit/0a7df92bccf330b52ac23db32399735e91a33c42))
- Enhance og image by Dafnik ([cc5b0d5](https://github.com/poweruptime/poweruptime/commit/cc5b0d574eadbeaf042b24797a3ae096341e2df2))
- Backend offline update only if affected by Dafnik ([13ffa99](https://github.com/poweruptime/poweruptime/commit/13ffa999073fde0edcbd27635d51ac8a209ed819))
- Ui & ux improvements by Dafnik ([5860fcd](https://github.com/poweruptime/poweruptime/commit/5860fcddfa9db4b169cc415645945acd8d58576d))

### <!-- 1 -->🐛 Bug Fixes

- Try to downgrade fastify again by Dafnik ([b6b004f](https://github.com/poweruptime/poweruptime/commit/b6b004f2ea627994c065bed80508d2a0408cf4d3))
- Try to fix angular reverse proxy by Dafnik ([f874c13](https://github.com/poweruptime/poweruptime/commit/f874c13397744c06a710835e26c652eb9046c6a4))
- Try to fix angular reverse proxy by Dafnik ([f5c75e4](https://github.com/poweruptime/poweruptime/commit/f5c75e41172f494aceea727bc05f6f6778bea3d6))
- Run fastify on 80 and 4200 port (#456) by Dominik ([b978d82](https://github.com/poweruptime/poweruptime/commit/b978d82ba6393f2bb246d8ad232ab0b4097abd39))
- Mobile monitor table by Dafnik ([b30db12](https://github.com/poweruptime/poweruptime/commit/b30db1299854f3247a3450f7d27635465d394e68)), feat:add new template variables
  previousStatusLabel and previousStatusDuration
- NotificationId missing in check result logs by Dafnik ([f1bf51a](https://github.com/poweruptime/poweruptime/commit/f1bf51ac8e4c23a860e7f744280b6cc8f7fbd8c6))
- Apprise payload problem by Dafnik ([77d0c64](https://github.com/poweruptime/poweruptime/commit/77d0c6428aa2ee5facb1f2697733bbfeecfeb0d2)), fix:isUserAllowedToCreateTeams debug info null
- Health check triggering error by Dafnik ([743179d](https://github.com/poweruptime/poweruptime/commit/743179de60b6ef5dd09dffc56f22e9ea10068b34))
- Status page guard can never error by Dafnik ([8c985c7](https://github.com/poweruptime/poweruptime/commit/8c985c72ef84131bf085e149a74eb1613257c8af))
- Status page findByDomainName by Dafnik ([d93ce1b](https://github.com/poweruptime/poweruptime/commit/d93ce1b2e6bf7eb53e74629efe8d09320e89952d))
- Apprise sender (#507) by Dominik ([d005547](https://github.com/poweruptime/poweruptime/commit/d00554773e460fdbf7bef386ba3e823b15b3cfd7))
- Instance settings autofocus by Dafnik ([a2a468b](https://github.com/poweruptime/poweruptime/commit/a2a468b0c1dab37549169093ba4867bc4c20cbda))
- Check result log view by Dafnik ([9e7ef8b](https://github.com/poweruptime/poweruptime/commit/9e7ef8bfe871c626d5e75f154a0299e01b12c642)), feat:instance settings design refactor, feat:help dialog, licenses & debug information dialog refactor
- Session invalidate not working by Dafnik ([4bf5136](https://github.com/poweruptime/poweruptime/commit/4bf513622580267378ac4f99e254be41e8c659cf))
- Check result statistics ping not available by Dafnik ([f25780f](https://github.com/poweruptime/poweruptime/commit/f25780ff9aa063d1479a1f3dc32b75962bdf9937))
- HlmBtn available to a tag by Dafnik ([670d866](https://github.com/poweruptime/poweruptime/commit/670d8664dbb7f8c333b7534ecfdc00070611d6c8)), refactor:login and password change login page
- Notification methods empty by Dafnik ([7afdfa8](https://github.com/poweruptime/poweruptime/commit/7afdfa8dbbe09788c2c6055e0ced9e4ebd946c68))
- Broken notifications by Dafnik ([3aa5ee6](https://github.com/poweruptime/poweruptime/commit/3aa5ee64a0648e7546bd07bdbce4d588b548a043))
- Tag update not working by Dafnik ([59a9134](https://github.com/poweruptime/poweruptime/commit/59a91343bf1455434e2c2ced0812563aa97d7cf0))
- Check result store not updating correctly by Dafnik ([2aa6e4a](https://github.com/poweruptime/poweruptime/commit/2aa6e4a856857c5e312e874d6d2dc0eaf60c2dd4))
- Monitor card list styling issue by Dafnik ([c384422](https://github.com/poweruptime/poweruptime/commit/c3844228651e2b7d4d8acb98054da9f8f069372d))
- Team delete, deleting monitors by Dafnik ([36fa9f4](https://github.com/poweruptime/poweruptime/commit/36fa9f4165876d6e026b44c3873293d8b62d370f))
- Satori by Dafnik ([3ef9e0d](https://github.com/poweruptime/poweruptime/commit/3ef9e0d2cfc77ffa47ea774d0513a36bc8add695))
- Historical sync by Dafnik ([b32c542](https://github.com/poweruptime/poweruptime/commit/b32c5428d03f908cbfe7968075e139abd0b27b15))
- Typo by Dafnik ([f5f0852](https://github.com/poweruptime/poweruptime/commit/f5f0852cffaa16364db1890c44fd0c956a35aac2))
- Beta version display by Dafnik ([190fcc8](https://github.com/poweruptime/poweruptime/commit/190fcc843330875b0530d7f8fcf23e3153ff944e))

### <!-- 2 -->🚜 Refactor

- MonitorListener and NotificationListener by Dafnik ([ebf7cde](https://github.com/poweruptime/poweruptime/commit/ebf7cdeb2c0dde53c4ac192fb52c4ef3479a9d82))
- SupporterService and VersionChecker to RestClient by Dafnik ([878ba51](https://github.com/poweruptime/poweruptime/commit/878ba5112db3e356c5c7437091e7d14e4237d12e))
- Frontend license reporter (#464) by Dominik ([2381305](https://github.com/poweruptime/poweruptime/commit/2381305eede09ffab3ea0d8bafeec51b98ead633))
- Update CheckResult, CheckResultLog and Notification findAll calls by Dafnik ([0cd2017](https://github.com/poweruptime/poweruptime/commit/0cd201799d97f529879335fe15177d208ee91ece))
- Ng-icons (#506) by Dominik ([9042d10](https://github.com/poweruptime/poweruptime/commit/9042d10af30502b6854e2ef77c92cc60be040ede))
- Replace pu-placeholder with hlm skeleton by Dafnik ([b77caa0](https://github.com/poweruptime/poweruptime/commit/b77caa03f0ead5d7518b3dd590e7c8abe5481982))
- Outside actions by Dafnik ([4d62ed6](https://github.com/poweruptime/poweruptime/commit/4d62ed6dd1a8f4761c64e21726c9697541494b85))
- Timezone input by Dafnik ([d1f08ff](https://github.com/poweruptime/poweruptime/commit/d1f08ffe9d7c32d4a5473f10d809dae3eb7df3cb))
- Monitor card by Dafnik ([627b23e](https://github.com/poweruptime/poweruptime/commit/627b23e1b838665cb4b6f52df6eabae76339f675))
- Status page table by Dafnik ([2c69a7a](https://github.com/poweruptime/poweruptime/commit/2c69a7a252a68c42e777ca7c460ce8f2da7138f2))
- Remove mat-card by Dafnik ([70dcc47](https://github.com/poweruptime/poweruptime/commit/70dcc4716b3900b7b7408201fef3d71304a1d4be))
- Material table by Dafnik ([d36f05a](https://github.com/poweruptime/poweruptime/commit/d36f05a58bd9f4cbe39a2be4323157dddfde6d81))
- User-edit by Dafnik ([58608ee](https://github.com/poweruptime/poweruptime/commit/58608ee25046db12cba75efab5473b8289e5d517))
- Remove weird reverse proxy pathRewrite by Dafnik ([63786fe](https://github.com/poweruptime/poweruptime/commit/63786fe50e534eea5c2b34328cc401c06e857614))

### <!-- 3 -->📚 Documentation

- Add alpha disclaimer by Dafnik ([2893746](https://github.com/poweruptime/poweruptime/commit/289374646eacf4c802f31d6e9ad385cabbc2b7b3))
- Update README, DEVELOPER and CONTRIBUTING guides by Dafnik ([bacfc64](https://github.com/poweruptime/poweruptime/commit/bacfc64b444cf0deb23f85e9c3b26bec5c1d7d32))
- Update by Dafnik ([05903b5](https://github.com/poweruptime/poweruptime/commit/05903b56a7147af9e1b288aa86271d0042803dc9))
- Screenshot updates by Dafnik ([c2bea45](https://github.com/poweruptime/poweruptime/commit/c2bea4513017478bf6200408ccb39f6d3e116d5e))

### <!-- 5 -->🎨 Styling

- Prettier by Dafnik ([e28b5e5](https://github.com/poweruptime/poweruptime/commit/e28b5e59af536ea754a2ef1865e8575e2286ad81))
- Format by Dafnik ([c1b742c](https://github.com/poweruptime/poweruptime/commit/c1b742ced6c626a48932a3b41e2a1130bfeaa079))
- Format by Dafnik ([8eb46f6](https://github.com/poweruptime/poweruptime/commit/8eb46f649eb24847e4468786374d5d1bbcec345b))
- Format by Dafnik ([c1b81f0](https://github.com/poweruptime/poweruptime/commit/c1b81f08747a31a3ebac7c3f7f7b87419a9c99cf))

### <!-- 6 -->🧪 Testing

- Fix by Dafnik ([3e9ba57](https://github.com/poweruptime/poweruptime/commit/3e9ba578a1a4996d8458ef21c93e3744ba3baf69))
- Add version check test by Dafnik ([169bf7e](https://github.com/poweruptime/poweruptime/commit/169bf7edc45d301b0473abe3d1ae0b80fabfcaa3))
- Playwright by Dafnik ([c66d30b](https://github.com/poweruptime/poweruptime/commit/c66d30b820920ceb432f9e6c459a7fc19c5b617d))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Set test LOG_LEVEL to INFO by Dafnik ([bf8f1cd](https://github.com/poweruptime/poweruptime/commit/bf8f1cd58aa0ad728bf5d4056611447e07615925))
- Change run config by Dafnik ([84e3ceb](https://github.com/poweruptime/poweruptime/commit/84e3ceb957e88d308e29345e3a856e8a24749723))
- Angular v21 update (#482) by Dafnik ([62dc19e](https://github.com/poweruptime/poweruptime/commit/62dc19e999cca45b120e5ca0a1446c1012887d72))
- Renovate custom manager fix by Dafnik ([d7a9111](https://github.com/poweruptime/poweruptime/commit/d7a9111e0b93d3ddcec2797c32564108c30004b3))
- Remove unused import by Dafnik ([8f20e35](https://github.com/poweruptime/poweruptime/commit/8f20e35e5cb653216c13ea8d5adcb5df932341b7))
- Enable HMR by Dafnik ([3dff3af](https://github.com/poweruptime/poweruptime/commit/3dff3af0dfb0e9f16f066970d1bd280c77ba8a25))
- Remove unused module by Dafnik ([551ea1f](https://github.com/poweruptime/poweruptime/commit/551ea1fd2aa147aefda37dafbf190db96896c4b9))
- Make uptime timeline smaller by Dafnik ([fa426b9](https://github.com/poweruptime/poweruptime/commit/fa426b9a3694bca5ab4b96d7f641044511321e1b))
- Pnpm fixes by Dafnik ([a4c162f](https://github.com/poweruptime/poweruptime/commit/a4c162f847ec5fe880b294c9b31c634340135844))
- Add @eslint/js by Dafnik ([948fa85](https://github.com/poweruptime/poweruptime/commit/948fa85779f6b2928bc6fa45821a4d8f2418cc2d))
- Can't be null by Dafnik ([07697ae](https://github.com/poweruptime/poweruptime/commit/07697ae2c74d669fd0174853cd27d08cd6002a89))
- Seed updates by Dafnik ([82c89b0](https://github.com/poweruptime/poweruptime/commit/82c89b0578e2c19ed2957d142a1ed4b8f3372085))
- Image optimizer by Dafnik ([79fdddf](https://github.com/poweruptime/poweruptime/commit/79fdddfa03e26b3901c313190241b27cef3aff80))
- Fix by Dafnik ([46b581b](https://github.com/poweruptime/poweruptime/commit/46b581b5be4064cca06a35b9c22c5814295275cb))
- Add og image preview to dev page by Dafnik ([eb78026](https://github.com/poweruptime/poweruptime/commit/eb78026e4b5debb9f68568d64d02aa24f8aa30b3))
- Add web e2e tests, update infra e2e tests to run against web docker container by Dafnik ([628779a](https://github.com/poweruptime/poweruptime/commit/628779add54fddcc1520f8b6b9e44db26506acfa))
- Only run e2e tests against dockerized application by Dafnik ([adc01e2](https://github.com/poweruptime/poweruptime/commit/adc01e27886ca91857bea2cfbedfc23e113eac03))
- Remove playwright asset upload by Dafnik ([f9d366f](https://github.com/poweruptime/poweruptime/commit/f9d366f67c8a3ca6095523408e036e7b50d3033b))
- Spartan update by Dafnik ([46689da](https://github.com/poweruptime/poweruptime/commit/46689da13cd5c885131c1f8f7f6c164872ec4d0a))
- Spartan update by Dafnik ([73efe5b](https://github.com/poweruptime/poweruptime/commit/73efe5b4cbb718f401ed13e650fbe8a8339c5cf4))
- Spartan update by Dafnik ([4b849c8](https://github.com/poweruptime/poweruptime/commit/4b849c8994bf3a12fc6df48098be73ee196b8c23))
- Better group dependencies by Dafnik ([5830aab](https://github.com/poweruptime/poweruptime/commit/5830aabd62e9068c8721878f73f7538c598e988f))
- Align dependency versions by Dafnik ([2c14d65](https://github.com/poweruptime/poweruptime/commit/2c14d65c09e58b7db5630af0996c96c7a8d0bc59))
- Downgrade httpclient version by Dafnik ([7f6c1e5](https://github.com/poweruptime/poweruptime/commit/7f6c1e574b1639e7ab57c596f1d91ea7782a0582))
- Spartan update by Dafnik ([46974a3](https://github.com/poweruptime/poweruptime/commit/46974a30c5c0eb5c5de64996d776d8f2ebc18b28))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.4.0...0.5.0)

## 0.5.0-beta-1777913261 - 2026-05-04

### <!-- 1 -->🐛 Bug Fixes

- Typo by Dafnik ([f5f0852](https://github.com/poweruptime/poweruptime/commit/f5f0852cffaa16364db1890c44fd0c956a35aac2))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Better group dependencies by Dafnik ([5830aab](https://github.com/poweruptime/poweruptime/commit/5830aabd62e9068c8721878f73f7538c598e988f))
- Align dependency versions by Dafnik ([2c14d65](https://github.com/poweruptime/poweruptime/commit/2c14d65c09e58b7db5630af0996c96c7a8d0bc59))
- Downgrade httpclient version by Dafnik ([7f6c1e5](https://github.com/poweruptime/poweruptime/commit/7f6c1e574b1639e7ab57c596f1d91ea7782a0582))
- Spartan update by Dafnik ([46974a3](https://github.com/poweruptime/poweruptime/commit/46974a30c5c0eb5c5de64996d776d8f2ebc18b28))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.0-beta-1773327559...0.5.0-beta-1777913261)

## 0.5.0-beta-1773327559 - 2026-03-12

### <!-- 0 -->🚀 Features

- Backend offline update only if affected by Dafnik ([13ffa99](https://github.com/poweruptime/poweruptime/commit/13ffa999073fde0edcbd27635d51ac8a209ed819))
- Ui & ux improvements by Dafnik ([5860fcd](https://github.com/poweruptime/poweruptime/commit/5860fcddfa9db4b169cc415645945acd8d58576d))

### <!-- 3 -->📚 Documentation

- Screenshot updates by Dafnik ([c2bea45](https://github.com/poweruptime/poweruptime/commit/c2bea4513017478bf6200408ccb39f6d3e116d5e))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Spartan update by Dafnik ([73efe5b](https://github.com/poweruptime/poweruptime/commit/73efe5b4cbb718f401ed13e650fbe8a8339c5cf4))
- Spartan update by Dafnik ([4b849c8](https://github.com/poweruptime/poweruptime/commit/4b849c8994bf3a12fc6df48098be73ee196b8c23))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.0-beta-1771362795...0.5.0-beta-1773327559)

## 0.5.0-beta-1771362795 - 2026-02-17

### <!-- 0 -->🚀 Features

- Enhance og image by Dafnik ([cc5b0d5](https://github.com/poweruptime/poweruptime/commit/cc5b0d574eadbeaf042b24797a3ae096341e2df2))

### <!-- 1 -->🐛 Bug Fixes

- Team delete, deleting monitors by Dafnik ([36fa9f4](https://github.com/poweruptime/poweruptime/commit/36fa9f4165876d6e026b44c3873293d8b62d370f))
- Satori by Dafnik ([3ef9e0d](https://github.com/poweruptime/poweruptime/commit/3ef9e0d2cfc77ffa47ea774d0513a36bc8add695))
- Historical sync by Dafnik ([b32c542](https://github.com/poweruptime/poweruptime/commit/b32c5428d03f908cbfe7968075e139abd0b27b15))

### <!-- 3 -->📚 Documentation

- Update by Dafnik ([05903b5](https://github.com/poweruptime/poweruptime/commit/05903b56a7147af9e1b288aa86271d0042803dc9))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Spartan update by Dafnik ([46689da](https://github.com/poweruptime/poweruptime/commit/46689da13cd5c885131c1f8f7f6c164872ec4d0a))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.0-beta-1770208085...0.5.0-beta-1771362795)

## 0.5.0-beta-1770208085 - 2026-02-04

### <!-- 2 -->🚜 Refactor

- Remove weird reverse proxy pathRewrite by Dafnik ([63786fe](https://github.com/poweruptime/poweruptime/commit/63786fe50e534eea5c2b34328cc401c06e857614))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Add web e2e tests, update infra e2e tests to run against web docker container by Dafnik ([628779a](https://github.com/poweruptime/poweruptime/commit/628779add54fddcc1520f8b6b9e44db26506acfa))
- Only run e2e tests against dockerized application by Dafnik ([adc01e2](https://github.com/poweruptime/poweruptime/commit/adc01e27886ca91857bea2cfbedfc23e113eac03))
- Remove playwright asset upload by Dafnik ([f9d366f](https://github.com/poweruptime/poweruptime/commit/f9d366f67c8a3ca6095523408e036e7b50d3033b))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.0-beta-1770147756...0.5.0-beta-1770208085)

## 0.5.0-beta-1770147756 - 2026-02-03

### <!-- 0 -->🚀 Features

- Spartan migration by Dafnik ([40fe027](https://github.com/poweruptime/poweruptime/commit/40fe027e490db708ed25bdda3baf03762e7268f5))
- Spartan migration by Dafnik ([67651f9](https://github.com/poweruptime/poweruptime/commit/67651f9eaaeffa66990b73f09241f61ccb59419a))
- Mentions & file upload spartan rewrite (#577) by Dafnik ([f0c8754](https://github.com/poweruptime/poweruptime/commit/f0c87544aebd1740082a5da325757e69c350a794))
- Team profile picture (#610) by Dafnik ([5e06dc7](https://github.com/poweruptime/poweruptime/commit/5e06dc72e1ac1811289978de26e1540b12a8df73))
- Status page preview enhancements by Dafnik ([6046a37](https://github.com/poweruptime/poweruptime/commit/6046a3758df4f706cec007c2846f3b074a3cb05e))
- Enhance DNS & SSL Certificate logs by Dafnik ([0a7df92](https://github.com/poweruptime/poweruptime/commit/0a7df92bccf330b52ac23db32399735e91a33c42))

### <!-- 1 -->🐛 Bug Fixes

- Check result store not updating correctly by Dafnik ([2aa6e4a](https://github.com/poweruptime/poweruptime/commit/2aa6e4a856857c5e312e874d6d2dc0eaf60c2dd4))
- Monitor card list styling issue by Dafnik ([c384422](https://github.com/poweruptime/poweruptime/commit/c3844228651e2b7d4d8acb98054da9f8f069372d))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Fix by Dafnik ([46b581b](https://github.com/poweruptime/poweruptime/commit/46b581b5be4064cca06a35b9c22c5814295275cb))
- Add og image preview to dev page by Dafnik ([eb78026](https://github.com/poweruptime/poweruptime/commit/eb78026e4b5debb9f68568d64d02aa24f8aa30b3))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.0-beta-1769536404...0.5.0-beta-1770147756)

## 0.5.0-beta-1769536404 - 2026-01-27

### <!-- 0 -->🚀 Features

- Performance improvements by Dafnik ([2d94a0b](https://github.com/poweruptime/poweruptime/commit/2d94a0b513eaefb3ba3f8d7bc2d2f7ea9c833f68))
- Spartan ui by Dafnik ([04424dc](https://github.com/poweruptime/poweruptime/commit/04424dc0e8c2adcf7b1263b300d4a165fda87581)), feat:migrate material sidenav to spartan sidebar
- Instance settings navigation by Dafnik ([a1f375c](https://github.com/poweruptime/poweruptime/commit/a1f375cd0b0ae46d4f0ef0c4927cac960a528f2d))
- Breadcrumbs by Dafnik ([d907e45](https://github.com/poweruptime/poweruptime/commit/d907e453ae8071bbbffc94df70b61e0b65844bb0))
- Version check updates by Dafnik ([70c2c85](https://github.com/poweruptime/poweruptime/commit/70c2c8593d94d92d15499b7444ee2236f1fa792b))
- Remove notification dependency on check result by Dafnik ([5750445](https://github.com/poweruptime/poweruptime/commit/575044513e0f212a8619026ed578810c84f09bfd))
- Add hlm paginator and table by Dafnik ([e281ddf](https://github.com/poweruptime/poweruptime/commit/e281ddf2fe0ca9f5c7fcc8147e70fd7af214be91)), feat:migrate injectQueryParams
- Checkresult and notification list refactor by Dafnik ([82ddad1](https://github.com/poweruptime/poweruptime/commit/82ddad17b81d75879bbc7144c53b6585cf6e319d))
- Checkresult and notification list refactor by Dafnik ([13ce39d](https://github.com/poweruptime/poweruptime/commit/13ce39da64be10f97525c2f4e3d6188ab6a515d7))
- Add generic filter & user table refactor by Dafnik ([86368e5](https://github.com/poweruptime/poweruptime/commit/86368e502a9f1332caa061f9fb6267db50f27991))
- Team & instance info refactor by Dafnik ([76c5b43](https://github.com/poweruptime/poweruptime/commit/76c5b436a31d3b1aee69808064eaebb4ca5e3c5d))
- Update to dfx-theme by Dafnik ([a1f6ef0](https://github.com/poweruptime/poweruptime/commit/a1f6ef0f37c1358c348c56d794042e14e1548f55)), feat:refactor user profile settings design
- About dialog style refactor by Dafnik ([e45d830](https://github.com/poweruptime/poweruptime/commit/e45d8305945853ec96fce5ee18eee9e745b53b4a))
- Profile hlm migration by Dafnik ([c00eee4](https://github.com/poweruptime/poweruptime/commit/c00eee4b05411f231dea81bb7d63f8c322e7c05e))
- Migrate monitor detail to spartan by Dafnik ([c50e6da](https://github.com/poweruptime/poweruptime/commit/c50e6dadb00b26350eb82edb7599142cbf13f9c8))
- Monitor detail, team setting lists by Dafnik ([50b8a73](https://github.com/poweruptime/poweruptime/commit/50b8a7384d1bc4f02d6cefc4883084b29c95ab34))
- Remove material extensions and tailwindcss-motion by Dafnik ([7bc5728](https://github.com/poweruptime/poweruptime/commit/7bc572819787a87c2e74558dec74247af84a8b4c))
- Refactor mfa ui by Dafnik ([a19d07c](https://github.com/poweruptime/poweruptime/commit/a19d07cdd8b26090de1859e13f31e84d44e1b6dd))
- Ping statistics by Dafnik ([be58bc7](https://github.com/poweruptime/poweruptime/commit/be58bc7032174b500a07e54df4522d2ad3cc5495))
- Ping statistics by Dafnik ([8a9e6ff](https://github.com/poweruptime/poweruptime/commit/8a9e6ffaa8f105143f855d10c717c350c9df3bf1))
- Eslint remove unused imports automatically by Dafnik ([8e7ec3e](https://github.com/poweruptime/poweruptime/commit/8e7ec3e510306e242e5a7de1b900b8f1a975111f))
- Add playwright auth tests by Dafnik ([a58dde3](https://github.com/poweruptime/poweruptime/commit/a58dde3eab06e96e7c190e23d98ea2450e722957))
- Add placeholder to password show button by Dafnik ([230b646](https://github.com/poweruptime/poweruptime/commit/230b64639889c78a7a3f10cf61ba8ac08784591a))
- Optimize public status page by Dafnik ([ec8ddf8](https://github.com/poweruptime/poweruptime/commit/ec8ddf872172675ca99c1b24936fc604dc99edf7))
- Migrate status page and notification method table by Dafnik ([8ff452e](https://github.com/poweruptime/poweruptime/commit/8ff452e51c2d0dddc667d944981426fca1477154))
- Migrate monitor list by Dafnik ([3fb79f8](https://github.com/poweruptime/poweruptime/commit/3fb79f88febfc1f6cc28d889dd3f5608017ff96b))
- Remove mat-slide-toggle by Dafnik ([963a8b3](https://github.com/poweruptime/poweruptime/commit/963a8b38c9db515c9a457e796be91247fa380e71))
- Select & select search migration by Dafnik ([ef55ef0](https://github.com/poweruptime/poweruptime/commit/ef55ef0b68f008e7f79d82b3fbc702cc0996961d))
- Spartan migration by Dafnik ([014278f](https://github.com/poweruptime/poweruptime/commit/014278f96484214e22a26a41ee670e6b96b79411)), feat:team invites migration, feat:monitor edit enhancements
- Simplify permission handling by Dafnik ([33a6215](https://github.com/poweruptime/poweruptime/commit/33a6215fd260b68693bf3723506c2d0cea961c44))
- Spartan migration by Dafnik ([7e30ae5](https://github.com/poweruptime/poweruptime/commit/7e30ae51e42d0dfd78bb01a7e41493c4da5c7344)), refactor:pattern directive, refactor:team-select dropdown
- Spartan migration by Dafnik ([0f23d98](https://github.com/poweruptime/poweruptime/commit/0f23d9872c1676dc069df35bc72e5da343b5350b))
- Readd search to status page group edit by Dafnik ([eafad76](https://github.com/poweruptime/poweruptime/commit/eafad7633687bcdf221ab2b4877be764694d9a00))
- Refactor monitor edit form by Dafnik ([c027607](https://github.com/poweruptime/poweruptime/commit/c0276073dd1c1eebc6fb505495982324560d856c))
- Http monitor data refactor by Dafnik ([74285fa](https://github.com/poweruptime/poweruptime/commit/74285faef1a010c3f8ecc47b040c6012cb514444))
- Add monitor card context menu by Dafnik ([55f5a2f](https://github.com/poweruptime/poweruptime/commit/55f5a2f6044b0e8d79787e8837f76be2459291a9))
- Spartan migration by Dafnik ([c003412](https://github.com/poweruptime/poweruptime/commit/c003412e886212df3d808b807a2181c9a54cc77c))
- Spartan migration by Dafnik ([4319bb9](https://github.com/poweruptime/poweruptime/commit/4319bb92e18519a66041b343758491080c8979b4))
- Status page satori open graph image preview by Dafnik ([a727d89](https://github.com/poweruptime/poweruptime/commit/a727d89c1a5490ec1ec8964afdc0ccced9364937))
- Version check form migration by Dafnik ([91aaf23](https://github.com/poweruptime/poweruptime/commit/91aaf238d48e0b3a212d0452823116506bf51ac1)), feat:status page tab migration

### <!-- 1 -->🐛 Bug Fixes

- Instance settings autofocus by Dafnik ([a2a468b](https://github.com/poweruptime/poweruptime/commit/a2a468b0c1dab37549169093ba4867bc4c20cbda))
- Check result log view by Dafnik ([9e7ef8b](https://github.com/poweruptime/poweruptime/commit/9e7ef8bfe871c626d5e75f154a0299e01b12c642)), feat:instance settings design refactor, feat:help dialog, licenses & debug information dialog refactor
- Session invalidate not working by Dafnik ([4bf5136](https://github.com/poweruptime/poweruptime/commit/4bf513622580267378ac4f99e254be41e8c659cf))
- Check result statistics ping not available by Dafnik ([f25780f](https://github.com/poweruptime/poweruptime/commit/f25780ff9aa063d1479a1f3dc32b75962bdf9937))
- HlmBtn available to a tag by Dafnik ([670d866](https://github.com/poweruptime/poweruptime/commit/670d8664dbb7f8c333b7534ecfdc00070611d6c8)), refactor:login and password change login page
- Notification methods empty by Dafnik ([7afdfa8](https://github.com/poweruptime/poweruptime/commit/7afdfa8dbbe09788c2c6055e0ced9e4ebd946c68))
- Broken notifications by Dafnik ([3aa5ee6](https://github.com/poweruptime/poweruptime/commit/3aa5ee64a0648e7546bd07bdbce4d588b548a043))
- Tag update not working by Dafnik ([59a9134](https://github.com/poweruptime/poweruptime/commit/59a91343bf1455434e2c2ced0812563aa97d7cf0))

### <!-- 2 -->🚜 Refactor

- Replace pu-placeholder with hlm skeleton by Dafnik ([b77caa0](https://github.com/poweruptime/poweruptime/commit/b77caa03f0ead5d7518b3dd590e7c8abe5481982))
- Outside actions by Dafnik ([4d62ed6](https://github.com/poweruptime/poweruptime/commit/4d62ed6dd1a8f4761c64e21726c9697541494b85))
- Timezone input by Dafnik ([d1f08ff](https://github.com/poweruptime/poweruptime/commit/d1f08ffe9d7c32d4a5473f10d809dae3eb7df3cb))
- Monitor card by Dafnik ([627b23e](https://github.com/poweruptime/poweruptime/commit/627b23e1b838665cb4b6f52df6eabae76339f675))
- Status page table by Dafnik ([2c69a7a](https://github.com/poweruptime/poweruptime/commit/2c69a7a252a68c42e777ca7c460ce8f2da7138f2))
- Remove mat-card by Dafnik ([70dcc47](https://github.com/poweruptime/poweruptime/commit/70dcc4716b3900b7b7408201fef3d71304a1d4be))
- Material table by Dafnik ([d36f05a](https://github.com/poweruptime/poweruptime/commit/d36f05a58bd9f4cbe39a2be4323157dddfde6d81))
- User-edit by Dafnik ([58608ee](https://github.com/poweruptime/poweruptime/commit/58608ee25046db12cba75efab5473b8289e5d517))

### <!-- 5 -->🎨 Styling

- Prettier by Dafnik ([e28b5e5](https://github.com/poweruptime/poweruptime/commit/e28b5e59af536ea754a2ef1865e8575e2286ad81))
- Format by Dafnik ([c1b742c](https://github.com/poweruptime/poweruptime/commit/c1b742ced6c626a48932a3b41e2a1130bfeaa079))
- Format by Dafnik ([8eb46f6](https://github.com/poweruptime/poweruptime/commit/8eb46f649eb24847e4468786374d5d1bbcec345b))

### <!-- 6 -->🧪 Testing

- Fix by Dafnik ([3e9ba57](https://github.com/poweruptime/poweruptime/commit/3e9ba578a1a4996d8458ef21c93e3744ba3baf69))
- Add version check test by Dafnik ([169bf7e](https://github.com/poweruptime/poweruptime/commit/169bf7edc45d301b0473abe3d1ae0b80fabfcaa3))
- Playwright by Dafnik ([c66d30b](https://github.com/poweruptime/poweruptime/commit/c66d30b820920ceb432f9e6c459a7fc19c5b617d))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Angular v21 update (#482) by Dafnik ([62dc19e](https://github.com/poweruptime/poweruptime/commit/62dc19e999cca45b120e5ca0a1446c1012887d72))
- Renovate custom manager fix by Dafnik ([d7a9111](https://github.com/poweruptime/poweruptime/commit/d7a9111e0b93d3ddcec2797c32564108c30004b3))
- Remove unused import by Dafnik ([8f20e35](https://github.com/poweruptime/poweruptime/commit/8f20e35e5cb653216c13ea8d5adcb5df932341b7))
- Enable HMR by Dafnik ([3dff3af](https://github.com/poweruptime/poweruptime/commit/3dff3af0dfb0e9f16f066970d1bd280c77ba8a25))
- Remove unused module by Dafnik ([551ea1f](https://github.com/poweruptime/poweruptime/commit/551ea1fd2aa147aefda37dafbf190db96896c4b9))
- Make uptime timeline smaller by Dafnik ([fa426b9](https://github.com/poweruptime/poweruptime/commit/fa426b9a3694bca5ab4b96d7f641044511321e1b))
- Pnpm fixes by Dafnik ([a4c162f](https://github.com/poweruptime/poweruptime/commit/a4c162f847ec5fe880b294c9b31c634340135844))
- Add @eslint/js by Dafnik ([948fa85](https://github.com/poweruptime/poweruptime/commit/948fa85779f6b2928bc6fa45821a4d8f2418cc2d))
- Can't be null by Dafnik ([07697ae](https://github.com/poweruptime/poweruptime/commit/07697ae2c74d669fd0174853cd27d08cd6002a89))
- Seed updates by Dafnik ([82c89b0](https://github.com/poweruptime/poweruptime/commit/82c89b0578e2c19ed2957d142a1ed4b8f3372085))
- Image optimizer by Dafnik ([79fdddf](https://github.com/poweruptime/poweruptime/commit/79fdddfa03e26b3901c313190241b27cef3aff80))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.0-beta-1764955224...0.5.0-beta-1769536404)

## 0.5.0-beta-1764955224 - 2025-12-05

### <!-- 0 -->🚀 Features

- Migrate svgs to icons by Dafnik ([a88c461](https://github.com/poweruptime/poweruptime/commit/a88c461d3b8ab32e5f23bde12b6247cc70397991))

### <!-- 1 -->🐛 Bug Fixes

- Apprise sender (#507) by Dominik ([d005547](https://github.com/poweruptime/poweruptime/commit/d00554773e460fdbf7bef386ba3e823b15b3cfd7))

### <!-- 2 -->🚜 Refactor

- Ng-icons (#506) by Dominik ([9042d10](https://github.com/poweruptime/poweruptime/commit/9042d10af30502b6854e2ef77c92cc60be040ede))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.0-beta-1764683635...0.5.0-beta-1764955224)

## 0.5.0-beta-1764683635 - 2025-12-02

### <!-- 1 -->🐛 Bug Fixes

- Status page findByDomainName by Dafnik ([d93ce1b](https://github.com/poweruptime/poweruptime/commit/d93ce1b2e6bf7eb53e74629efe8d09320e89952d))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.0-beta-1764681957...0.5.0-beta-1764683635)

## 0.5.0-beta-1764681957 - 2025-12-02

### <!-- 0 -->🚀 Features

- Jackson v3 by Dafnik ([6b9953c](https://github.com/poweruptime/poweruptime/commit/6b9953cdda61d99213191adca7da87e41282cbf9))

### <!-- 1 -->🐛 Bug Fixes

- Apprise payload problem by Dafnik ([77d0c64](https://github.com/poweruptime/poweruptime/commit/77d0c6428aa2ee5facb1f2697733bbfeecfeb0d2)), fix:isUserAllowedToCreateTeams debug info null
- Health check triggering error by Dafnik ([743179d](https://github.com/poweruptime/poweruptime/commit/743179de60b6ef5dd09dffc56f22e9ea10068b34))
- Status page guard can never error by Dafnik ([8c985c7](https://github.com/poweruptime/poweruptime/commit/8c985c72ef84131bf085e149a74eb1613257c8af))

### <!-- 2 -->🚜 Refactor

- Update CheckResult, CheckResultLog and Notification findAll calls by Dafnik ([0cd2017](https://github.com/poweruptime/poweruptime/commit/0cd201799d97f529879335fe15177d208ee91ece))

### <!-- 3 -->📚 Documentation

- Add alpha disclaimer by Dafnik ([2893746](https://github.com/poweruptime/poweruptime/commit/289374646eacf4c802f31d6e9ad385cabbc2b7b3))
- Update README, DEVELOPER and CONTRIBUTING guides by Dafnik ([bacfc64](https://github.com/poweruptime/poweruptime/commit/bacfc64b444cf0deb23f85e9c3b26bec5c1d7d32))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Change run config by Dafnik ([84e3ceb](https://github.com/poweruptime/poweruptime/commit/84e3ceb957e88d308e29345e3a856e8a24749723))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.0-beta-1764246432...0.5.0-beta-1764681957)

## 0.5.0-beta-1764246432 - 2025-11-27

### <!-- 0 -->🚀 Features

- Help center (#465) by Dominik ([974d957](https://github.com/poweruptime/poweruptime/commit/974d95747f98d3f6dcd5105d6393f1e4c872caf4))

### <!-- 1 -->🐛 Bug Fixes

- Run fastify on 80 and 4200 port (#456) by Dominik ([b978d82](https://github.com/poweruptime/poweruptime/commit/b978d82ba6393f2bb246d8ad232ab0b4097abd39))
- Mobile monitor table by Dafnik ([b30db12](https://github.com/poweruptime/poweruptime/commit/b30db1299854f3247a3450f7d27635465d394e68)), feat:add new template variables
  previousStatusLabel and previousStatusDuration
- NotificationId missing in check result logs by Dafnik ([f1bf51a](https://github.com/poweruptime/poweruptime/commit/f1bf51ac8e4c23a860e7f744280b6cc8f7fbd8c6))

### <!-- 2 -->🚜 Refactor

- MonitorListener and NotificationListener by Dafnik ([ebf7cde](https://github.com/poweruptime/poweruptime/commit/ebf7cdeb2c0dde53c4ac192fb52c4ef3479a9d82))
- SupporterService and VersionChecker to RestClient by Dafnik ([878ba51](https://github.com/poweruptime/poweruptime/commit/878ba5112db3e356c5c7437091e7d14e4237d12e))
- Frontend license reporter (#464) by Dominik ([2381305](https://github.com/poweruptime/poweruptime/commit/2381305eede09ffab3ea0d8bafeec51b98ead633))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.0-beta-1763646171...0.5.0-beta-1764246432)

## 0.4.0 - 2025-11-20

### <!-- 0 -->🚀 Features

- Add monitor and notification method clone by Dafnik ([ebcd3e7](https://github.com/poweruptime/poweruptime/commit/ebcd3e765f927900e875d911125389939d1fb3b6))
- Add oauth2 support (#250) by Dominik ([d6388df](https://github.com/poweruptime/poweruptime/commit/d6388dfa6cd1dc3cefe4977a55ab0df8f808d9d5))
- Add instance info by Dafnik ([66da5f1](https://github.com/poweruptime/poweruptime/commit/66da5f11df31d6cccae24f303b1266b16574ad1e))
- Add is team admin teamId input by Dafnik ([2501534](https://github.com/poweruptime/poweruptime/commit/250153425997b85baf790f450f83452ff26c3c6f))
- Add docker compose ps command by Dafnik ([eafcf2c](https://github.com/poweruptime/poweruptime/commit/eafcf2c0db0922a47bf541ab30c08ee010e19c5f)), fix:use --quiet-pull flag
- Add release github job by Dafnik ([dea8f81](https://github.com/poweruptime/poweruptime/commit/dea8f81da2adae10dd390ba0db1cc13be36c1945)), ci:do not overfetch commits
- Add check result statistics cache by Dafnik ([1ce7e3d](https://github.com/poweruptime/poweruptime/commit/1ce7e3d72ff08e43b4286db4a571f1afc6fbf5e9))
- Add cache header options for web static assets by Dafnik ([41f6b53](https://github.com/poweruptime/poweruptime/commit/41f6b538763d5841435662810f368f16d75a72dc))
- Add rabbitmq listener concurrency env variables by Dafnik ([cbff4d5](https://github.com/poweruptime/poweruptime/commit/cbff4d5570b6fb5902e5b424be46176dc4e09436))
- Add website redirect by Dafnik ([cedac88](https://github.com/poweruptime/poweruptime/commit/cedac88fc2627238011df5ac7a3d4c36b776f3b0))
- Add kotlin-jpa-specification-builder by Dafnik ([ec2b3d4](https://github.com/poweruptime/poweruptime/commit/ec2b3d4e3ce0c395fbcfb4d80f86a43356843e69))
- Add user and team table filters by Dafnik ([f28a9b0](https://github.com/poweruptime/poweruptime/commit/f28a9b0bc15c462267c424b2941b644cab0fb6d0))
- Notification detail blankslate by Dafnik ([86d1ebd](https://github.com/poweruptime/poweruptime/commit/86d1ebd2589fa26b751e653136355d35788ed293))
- Add insecure import by Dafnik ([b4f96b7](https://github.com/poweruptime/poweruptime/commit/b4f96b77f1146ac88104ab7b0780a8834bfda1c6))
- Add monitor auto start env variable by Dafnik ([8950785](https://github.com/poweruptime/poweruptime/commit/89507854df98364491838d8cc252b8f73fdc4726)), test:add check result and notification integration tests
- Add playwright (#371) by Dominik ([e9d150c](https://github.com/poweruptime/poweruptime/commit/e9d150c5f4cebdfb1835a0ffb5cb9d04fbc95c71))
- Compressed Images (#396) by github-actions[bot] ([7ac5e72](https://github.com/poweruptime/poweruptime/commit/7ac5e722f2727fe7fe13b45bd60dd4656d6d6781)), Co-authored-by:Dafnik <16242839+Dafnik@users.noreply.github.com>

### <!-- 1 -->🐛 Bug Fixes

- Mobile styles by Dafnik ([1b55c2c](https://github.com/poweruptime/poweruptime/commit/1b55c2cee20e2277b97326bef6d49ee7e38aa7e4))
- Monitor and notification method save by Dafnik ([466e31a](https://github.com/poweruptime/poweruptime/commit/466e31a27511efa4c2bfdc8c914420dff4d0eb52))
- CreatedAt relative time table width by Dafnik ([00d523c](https://github.com/poweruptime/poweruptime/commit/00d523c068c5d318c97f2acac8a0545b950f2f27))
- Multiple notifications for the same check result by Dafnik ([f662c0b](https://github.com/poweruptime/poweruptime/commit/f662c0b7fc56cefbe79069fe39d4c5983566790b))
- Remove ghcr cleanup by Dafnik ([a1452f5](https://github.com/poweruptime/poweruptime/commit/a1452f53f563db4293afd05aacd8e90b7ada2ca9))
- Casing by Dafnik ([98fdccf](https://github.com/poweruptime/poweruptime/commit/98fdccf8b5b0a9a4888feda657bb27b11237c4fb))
- Disable backend and web health check by Dafnik ([da23d26](https://github.com/poweruptime/poweruptime/commit/da23d2612055dda81e6167b42ca66ed9b7cad058))
- Add team to MonitorDto by Dafnik ([48f1ad8](https://github.com/poweruptime/poweruptime/commit/48f1ad8c4f654cbb558b0f8fa0308f18d5e03659))
- Show beta changelog for deployed beta instance by Dafnik ([9d13d58](https://github.com/poweruptime/poweruptime/commit/9d13d583c048d51d0dce1e4befd2bbfe7cea20fc))
- Try to fix http errors becoming certificate trust errors by Dafnik ([cc5a2cb](https://github.com/poweruptime/poweruptime/commit/cc5a2cb118752c3412002e62576618deeb688573))
- Check if the user is activated before logging him in via OAuth2 by Dafnik ([1360250](https://github.com/poweruptime/poweruptime/commit/13602509b1405cf21e9c0617471f52f5532d5f3d))
- Disable changing the email address when OAuth2 is enabled by Dafnik ([4f43062](https://github.com/poweruptime/poweruptime/commit/4f43062967890805287ae22b3022ab3b18c74228))
- Version check beta tag breaking weird by Dafnik ([34e357e](https://github.com/poweruptime/poweruptime/commit/34e357ee5a52dde13b4517f61c20cd361b8579d4))
- Only show login via oauth2, if oauth2 is enabled by Dafnik ([a65fe6f](https://github.com/poweruptime/poweruptime/commit/a65fe6f49c07b3065f28a16a6fe948bec9a94f1d))
- Add missing indexes by Dafnik ([3414346](https://github.com/poweruptime/poweruptime/commit/341434638f4dda7ac61db4692b968deb795b3c85))
- Quiet-pull option not available by Dafnik ([e5aa448](https://github.com/poweruptime/poweruptime/commit/e5aa4483fda6871cc5753a86937509395c8f551a))
- Github release by Dafnik ([64f3bb3](https://github.com/poweruptime/poweruptime/commit/64f3bb31f05a0d1af6683d366e970f71bedbab3d))
- Notification check result card ignoring monitor id by Dafnik ([d0f2b6d](https://github.com/poweruptime/poweruptime/commit/d0f2b6d61c0ad780be6ba0c8b4290908cd6c5849))
- Exec gradle 9 by Dafnik ([ce67ada](https://github.com/poweruptime/poweruptime/commit/ce67adae34aa95fcc87580430c80734374cdf7e9))
- Notification methods sort and filter sender to data migration by Dafnik ([975e2c9](https://github.com/poweruptime/poweruptime/commit/975e2c992aca60b6fade268216b6f8e2cbee4f88))
- Transactional having side effects by Dafnik ([2d5fad4](https://github.com/poweruptime/poweruptime/commit/2d5fad46b1fc4db208e6edf55301378f26d025c5))
- Http url debug log by Dafnik ([8fd1d52](https://github.com/poweruptime/poweruptime/commit/8fd1d52516a63593d21537b16322d6b184343608))
- Downgrade traefik by Dafnik ([e05939d](https://github.com/poweruptime/poweruptime/commit/e05939d99e2e63a3356f70dc8f7d8fec6fe4b025))
- Downgrade fastify by Dafnik ([5d0d722](https://github.com/poweruptime/poweruptime/commit/5d0d722d1fda455d390b499335aa5e1224d820e0))
- Add USER nobody to Dockerfiles by Dafnik ([960d887](https://github.com/poweruptime/poweruptime/commit/960d88779e4a757026dee4ffb28f2f122a1ef455))
- Do not load user MFA or personal team always when loading user by Dafnik ([c61c707](https://github.com/poweruptime/poweruptime/commit/c61c707a81120f42f664ef90a2327bbd4e646b00)), fix:auth user loading twice even when not necessary, fix:get teams n+1 query issue, load personal user instantly
- Docker user by Dafnik ([0d98777](https://github.com/poweruptime/poweruptime/commit/0d98777a10ce331e23047a6215be2678d31b4c04))
- Use amazoncorretto jdk image (#442) by Dominik ([c13e93a](https://github.com/poweruptime/poweruptime/commit/c13e93af0c793c975a2febc3914803e55be1c212))

### <!-- 2 -->🚜 Refactor

- Style mat-menu-item icon via css by Dafnik ([de1dd01](https://github.com/poweruptime/poweruptime/commit/de1dd0143296dcc1eec9dbb6602b2d1d7d8b7ede))
- Remove year from ping chart date format by Dafnik ([9a86bc6](https://github.com/poweruptime/poweruptime/commit/9a86bc62e6d292ebb0c494b59ce7e84b142dfae3))
- Cleanup notification method edit form by Dafnik ([975f154](https://github.com/poweruptime/poweruptime/commit/975f1548ac0b9f33e9c58b91bfa160b7bf5040c5))
- Change styling of uptime percentage cards by Dafnik ([1696624](https://github.com/poweruptime/poweruptime/commit/169662449c12263842b092a5783264c054d3560c))
- Performance improvements by Dafnik ([8189c51](https://github.com/poweruptime/poweruptime/commit/8189c5189523f8bcaa309d33dab7b55c11eb2c37))
- Allow auth interceptor only for /api requests by Dafnik ([e8cb116](https://github.com/poweruptime/poweruptime/commit/e8cb116fcd5de9756dc5346d72beea8a42186653))
- Move svg team card patterns into assets folder by Dafnik ([81c6bfd](https://github.com/poweruptime/poweruptime/commit/81c6bfd89cd9b284126536464b0ce799266b073a))
- InfoService cacheable by Dafnik ([a3305a7](https://github.com/poweruptime/poweruptime/commit/a3305a7b812d889e1bbb6fade7e121ab29f2aa69))
- Theme service into store by Dafnik ([8403dbb](https://github.com/poweruptime/poweruptime/commit/8403dbbfd999ae9fd00658c32ad967cf8fddf2df)), fix:theme flickering light / dark mode
- Environment utils by Dafnik ([1a04ea5](https://github.com/poweruptime/poweruptime/commit/1a04ea5e398321e144f5e157095227834acc0ac7))
- Environment utils by Dafnik ([7d0224e](https://github.com/poweruptime/poweruptime/commit/7d0224e976e9fe625980c19b55eb911f137d3593))
- Simplify environment utils typing by Dafnik ([f936d35](https://github.com/poweruptime/poweruptime/commit/f936d3581b45b664f90313a00fba15becdcc4d17))
- Get last check results in bulk when possible by Dafnik ([757dfc1](https://github.com/poweruptime/poweruptime/commit/757dfc1bc03c644e3d28287605674b6b752cad81))
- Cache daily uptime by Dafnik ([0e86d87](https://github.com/poweruptime/poweruptime/commit/0e86d875d50ea49e3eaebe91ab31199999cfde1e))
- Run configuration and dev compose files by Dafnik ([d312a23](https://github.com/poweruptime/poweruptime/commit/d312a23e0820c85e60494fcaf051bea6b3a1ded0))
- Style & performance updates by Dafnik ([6b921c9](https://github.com/poweruptime/poweruptime/commit/6b921c98206014de713fa468e8231f473dc85be7))
- Monitor store by Dafnik ([c13b877](https://github.com/poweruptime/poweruptime/commit/c13b8778a39506e35b064c3494c469e001200567))
- Move HealthCheck from compose file into container by Dafnik ([aa87fd6](https://github.com/poweruptime/poweruptime/commit/aa87fd68ef8a02e1f743510d381871349da5da74))
- Instance settings, info service and default controller by Dafnik ([b894bef](https://github.com/poweruptime/poweruptime/commit/b894befd335e5b143a09b9ed242c2e2d8676273d))
- Check result and notification list by Dafnik ([763cd1f](https://github.com/poweruptime/poweruptime/commit/763cd1f4aae61ffc2e62d22ddcab9c2c4010b2e2))
- Update wording of retry step by Dafnik ([6eba5ec](https://github.com/poweruptime/poweruptime/commit/6eba5ec06ba0d552d156c68bd74fd211f3c09235))
- Theming by Dafnik ([64fcefa](https://github.com/poweruptime/poweruptime/commit/64fcefaa485f9da9a51300e669f95970d1bf8fbc))
- Monitor listener by Dafnik ([356af34](https://github.com/poweruptime/poweruptime/commit/356af3464c53246c59bee83726370584c34f9c75))

### <!-- 3 -->📚 Documentation

- Add OAuth2 setup guide by Dafnik ([5c08f7a](https://github.com/poweruptime/poweruptime/commit/5c08f7a67ea5d2dce222d3e23520f7c85e2b855e))
- Add screenshots by Dafnik ([0d6690e](https://github.com/poweruptime/poweruptime/commit/0d6690ef83c6076848a28af5d11a708e4897f617))
- Fix formatting error by Dafnik ([bdd1958](https://github.com/poweruptime/poweruptime/commit/bdd1958d90b6ca86f7a7f05d5af9ea953584bf8e))

### <!-- 5 -->🎨 Styling

- Format imports by Dafnik ([4370306](https://github.com/poweruptime/poweruptime/commit/4370306b3abef49ae6c70c3642be066b0d1f7eee))

### <!-- 6 -->🧪 Testing

- Fix support info by Dafnik ([0cf78c7](https://github.com/poweruptime/poweruptime/commit/0cf78c79c9b113228d56ef2a91c3462af11200a8))
- Fix validation error by Dafnik ([f0b6d12](https://github.com/poweruptime/poweruptime/commit/f0b6d122c616560df1819c15dd1ffeac9a843710))
- Try to fix playwright by Dafnik ([2e6ce05](https://github.com/poweruptime/poweruptime/commit/2e6ce05fde5e662c5932edc62c2c529d5780e551))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Remove unused packages by Dafnik ([7dcae63](https://github.com/poweruptime/poweruptime/commit/7dcae63eb4ac6d4e42d42dacbcf0b04ed7c52f27))
- Dev badge by Dafnik ([22f9df0](https://github.com/poweruptime/poweruptime/commit/22f9df04bbeefd8867261a4883cfb6437e596e3f))
- Replace MatAnchor with MatButton by Dafnik ([70874f8](https://github.com/poweruptime/poweruptime/commit/70874f848d73d432f11bba6167c2c79c8c8f5612))
- Add spring boot actuator endpoints by Dafnik ([de2a16d](https://github.com/poweruptime/poweruptime/commit/de2a16dae7c48edd29d67fd4a0905c68d95270a1))
- Fix commitlint not having commits available by Dafnik ([8ae51af](https://github.com/poweruptime/poweruptime/commit/8ae51af7ef52351be2b987a2845efbd91f36630f))
- Add backend seed run configuration by Dafnik ([e61b0e9](https://github.com/poweruptime/poweruptime/commit/e61b0e9b5a7f6d94d8dee640c62dafb1dd6a81c8))
- Run web:build:docker for Containerized run configuration by Dafnik ([1a23e26](https://github.com/poweruptime/poweruptime/commit/1a23e261bbf5c061b53a6629923df23bf2618dfa))
- Enhance pu cli by Dafnik ([15c13f3](https://github.com/poweruptime/poweruptime/commit/15c13f367db0d2add4312066a4179241575a9f60))
- Style updates by Dafnik ([889638f](https://github.com/poweruptime/poweruptime/commit/889638f743a72e2b3d41206a5e59272a1bee252e))
- Fix commitlint by Dafnik ([63fd50e](https://github.com/poweruptime/poweruptime/commit/63fd50ed43d3538637c4137567deaf69d33ac394))
- Log backend host environment variable in web container by Dafnik ([7485024](https://github.com/poweruptime/poweruptime/commit/7485024478cfbc1f9c0cc28573fad3ce04b5f791))
- Split react and react-email updates by Dafnik ([5033e77](https://github.com/poweruptime/poweruptime/commit/5033e778f77540ab7c3134fdc28096294ac613b2))
- Renovate package patterns by Dafnik ([a71fcd9](https://github.com/poweruptime/poweruptime/commit/a71fcd96689ed39055c5f1ba73e198db23d60b7a))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.3.1...0.4.0)

## 0.5.0-beta-1763646171 - 2025-11-20

### <!-- 1 -->🐛 Bug Fixes

- Try to fix angular reverse proxy by Dafnik ([f5c75e4](https://github.com/poweruptime/poweruptime/commit/f5c75e41172f494aceea727bc05f6f6778bea3d6))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.0-beta-1763644742...0.5.0-beta-1763646171)

## 0.5.0-beta-1763644742 - 2025-11-20

### <!-- 1 -->🐛 Bug Fixes

- Try to fix angular reverse proxy by Dafnik ([f874c13](https://github.com/poweruptime/poweruptime/commit/f874c13397744c06a710835e26c652eb9046c6a4))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.0-beta-1763642110...0.5.0-beta-1763644742)

## 0.5.0-beta-1763642110 - 2025-11-20

### <!-- 1 -->🐛 Bug Fixes

- Try to downgrade fastify again by Dafnik ([b6b004f](https://github.com/poweruptime/poweruptime/commit/b6b004f2ea627994c065bed80508d2a0408cf4d3))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Set test LOG_LEVEL to INFO by Dafnik ([bf8f1cd](https://github.com/poweruptime/poweruptime/commit/bf8f1cd58aa0ad728bf5d4056611447e07615925))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.5.0-beta-1763628805...0.5.0-beta-1763642110)

## 0.5.0-beta-1763628805 - 2025-11-20

### <!-- 0 -->🚀 Features

- Add monitor auto start env variable by Dafnik ([8950785](https://github.com/poweruptime/poweruptime/commit/89507854df98364491838d8cc252b8f73fdc4726)), test:add check result and notification integration tests
- Add playwright (#371) by Dominik ([e9d150c](https://github.com/poweruptime/poweruptime/commit/e9d150c5f4cebdfb1835a0ffb5cb9d04fbc95c71))
- Compressed Images (#396) by github-actions[bot] ([7ac5e72](https://github.com/poweruptime/poweruptime/commit/7ac5e722f2727fe7fe13b45bd60dd4656d6d6781)), Co-authored-by:Dafnik <16242839+Dafnik@users.noreply.github.com>
- Exposed rewrite (#440) by Dominik ([defed34](https://github.com/poweruptime/poweruptime/commit/defed343be403301c9a960675093f7fd1573e889)), feat:web exposed migration

### <!-- 1 -->🐛 Bug Fixes

- Add USER nobody to Dockerfiles by Dafnik ([960d887](https://github.com/poweruptime/poweruptime/commit/960d88779e4a757026dee4ffb28f2f122a1ef455))
- Do not load user MFA or personal team always when loading user by Dafnik ([c61c707](https://github.com/poweruptime/poweruptime/commit/c61c707a81120f42f664ef90a2327bbd4e646b00)), fix:auth user loading twice even when not necessary, fix:get teams n+1 query issue, load personal user instantly
- Docker user by Dafnik ([0d98777](https://github.com/poweruptime/poweruptime/commit/0d98777a10ce331e23047a6215be2678d31b4c04))
- Use amazoncorretto jdk image (#442) by Dominik ([c13e93a](https://github.com/poweruptime/poweruptime/commit/c13e93af0c793c975a2febc3914803e55be1c212))

### <!-- 6 -->🧪 Testing

- Try to fix playwright by Dafnik ([2e6ce05](https://github.com/poweruptime/poweruptime/commit/2e6ce05fde5e662c5932edc62c2c529d5780e551))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Split react and react-email updates by Dafnik ([5033e77](https://github.com/poweruptime/poweruptime/commit/5033e778f77540ab7c3134fdc28096294ac613b2))
- Renovate package patterns by Dafnik ([a71fcd9](https://github.com/poweruptime/poweruptime/commit/a71fcd96689ed39055c5f1ba73e198db23d60b7a))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.4.0-beta-1755356737...0.5.0-beta-1763628805)

## 0.4.0-beta-1755356737 - 2025-08-16

### <!-- 1 -->🐛 Bug Fixes

- Downgrade fastify by Dafnik ([5d0d722](https://github.com/poweruptime/poweruptime/commit/5d0d722d1fda455d390b499335aa5e1224d820e0))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.4.0-beta-1755355622...0.4.0-beta-1755356737)

## 0.4.0-beta-1755355622 - 2025-08-16

### <!-- 0 -->🚀 Features

- Add insecure import by Dafnik ([b4f96b7](https://github.com/poweruptime/poweruptime/commit/b4f96b77f1146ac88104ab7b0780a8834bfda1c6))

### <!-- 1 -->🐛 Bug Fixes

- Downgrade traefik by Dafnik ([e05939d](https://github.com/poweruptime/poweruptime/commit/e05939d99e2e63a3356f70dc8f7d8fec6fe4b025))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Log backend host environment variable in web container by Dafnik ([7485024](https://github.com/poweruptime/poweruptime/commit/7485024478cfbc1f9c0cc28573fad3ce04b5f791))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.4.0-beta-1755351663...0.4.0-beta-1755355622)

## 0.4.0-beta-1755351663 - 2025-08-16

### <!-- 0 -->🚀 Features

- Add website redirect by Dafnik ([cedac88](https://github.com/poweruptime/poweruptime/commit/cedac88fc2627238011df5ac7a3d4c36b776f3b0))
- Add kotlin-jpa-specification-builder by Dafnik ([ec2b3d4](https://github.com/poweruptime/poweruptime/commit/ec2b3d4e3ce0c395fbcfb4d80f86a43356843e69))
- Add user and team table filters by Dafnik ([f28a9b0](https://github.com/poweruptime/poweruptime/commit/f28a9b0bc15c462267c424b2941b644cab0fb6d0))
- Notification detail blankslate by Dafnik ([86d1ebd](https://github.com/poweruptime/poweruptime/commit/86d1ebd2589fa26b751e653136355d35788ed293))

### <!-- 1 -->🐛 Bug Fixes

- Notification methods sort and filter sender to data migration by Dafnik ([975e2c9](https://github.com/poweruptime/poweruptime/commit/975e2c992aca60b6fade268216b6f8e2cbee4f88))
- Transactional having side effects by Dafnik ([2d5fad4](https://github.com/poweruptime/poweruptime/commit/2d5fad46b1fc4db208e6edf55301378f26d025c5))
- Http url debug log by Dafnik ([8fd1d52](https://github.com/poweruptime/poweruptime/commit/8fd1d52516a63593d21537b16322d6b184343608))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.4.0-beta-1754582539...0.4.0-beta-1755351663)

## 0.4.0-beta-1754582539 - 2025-08-07

### <!-- 1 -->🐛 Bug Fixes

- Notification check result card ignoring monitor id by Dafnik ([d0f2b6d](https://github.com/poweruptime/poweruptime/commit/d0f2b6d61c0ad780be6ba0c8b4290908cd6c5849))
- Exec gradle 9 by Dafnik ([ce67ada](https://github.com/poweruptime/poweruptime/commit/ce67adae34aa95fcc87580430c80734374cdf7e9))

### <!-- 2 -->🚜 Refactor

- Monitor listener by Dafnik ([356af34](https://github.com/poweruptime/poweruptime/commit/356af3464c53246c59bee83726370584c34f9c75))

### <!-- 6 -->🧪 Testing

- Fix support info by Dafnik ([0cf78c7](https://github.com/poweruptime/poweruptime/commit/0cf78c79c9b113228d56ef2a91c3462af11200a8))
- Fix validation error by Dafnik ([f0b6d12](https://github.com/poweruptime/poweruptime/commit/f0b6d122c616560df1819c15dd1ffeac9a843710))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Fix commitlint by Dafnik ([63fd50e](https://github.com/poweruptime/poweruptime/commit/63fd50ed43d3538637c4137567deaf69d33ac394))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.4.0-beta-1753709570...0.4.0-beta-1754582539)

## 0.4.0-beta-1753709570 - 2025-07-28

### <!-- 0 -->🚀 Features

- Add rabbitmq listener concurrency env variables by Dafnik ([cbff4d5](https://github.com/poweruptime/poweruptime/commit/cbff4d5570b6fb5902e5b424be46176dc4e09436))

### <!-- 2 -->🚜 Refactor

- Style & performance updates by Dafnik ([6b921c9](https://github.com/poweruptime/poweruptime/commit/6b921c98206014de713fa468e8231f473dc85be7))
- Monitor store by Dafnik ([c13b877](https://github.com/poweruptime/poweruptime/commit/c13b8778a39506e35b064c3494c469e001200567))
- Move HealthCheck from compose file into container by Dafnik ([aa87fd6](https://github.com/poweruptime/poweruptime/commit/aa87fd68ef8a02e1f743510d381871349da5da74))
- Instance settings, info service and default controller by Dafnik ([b894bef](https://github.com/poweruptime/poweruptime/commit/b894befd335e5b143a09b9ed242c2e2d8676273d))
- Check result and notification list by Dafnik ([763cd1f](https://github.com/poweruptime/poweruptime/commit/763cd1f4aae61ffc2e62d22ddcab9c2c4010b2e2))
- Update wording of retry step by Dafnik ([6eba5ec](https://github.com/poweruptime/poweruptime/commit/6eba5ec06ba0d552d156c68bd74fd211f3c09235))
- Theming by Dafnik ([64fcefa](https://github.com/poweruptime/poweruptime/commit/64fcefaa485f9da9a51300e669f95970d1bf8fbc))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Fix commitlint not having commits available by Dafnik ([8ae51af](https://github.com/poweruptime/poweruptime/commit/8ae51af7ef52351be2b987a2845efbd91f36630f))
- Add backend seed run configuration by Dafnik ([e61b0e9](https://github.com/poweruptime/poweruptime/commit/e61b0e9b5a7f6d94d8dee640c62dafb1dd6a81c8))
- Run web:build:docker for Containerized run configuration by Dafnik ([1a23e26](https://github.com/poweruptime/poweruptime/commit/1a23e261bbf5c061b53a6629923df23bf2618dfa))
- Enhance pu cli by Dafnik ([15c13f3](https://github.com/poweruptime/poweruptime/commit/15c13f367db0d2add4312066a4179241575a9f60))
- Style updates by Dafnik ([889638f](https://github.com/poweruptime/poweruptime/commit/889638f743a72e2b3d41206a5e59272a1bee252e))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.4.0-beta-1752429965...0.4.0-beta-1753709570)

## 0.4.0-beta-1752429965 - 2025-07-13

### <!-- 1 -->🐛 Bug Fixes

- Github release by Dafnik ([64f3bb3](https://github.com/poweruptime/poweruptime/commit/64f3bb31f05a0d1af6683d366e970f71bedbab3d))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.4.0-beta-1752429414...0.4.0-beta-1752429965)

## 0.4.0-beta-1752429414 - 2025-07-13

### <!-- 0 -->🚀 Features

- Add docker compose ps command by Dafnik ([eafcf2c](https://github.com/poweruptime/poweruptime/commit/eafcf2c0db0922a47bf541ab30c08ee010e19c5f)), fix:use --quiet-pull flag
- Add release github job by Dafnik ([dea8f81](https://github.com/poweruptime/poweruptime/commit/dea8f81da2adae10dd390ba0db1cc13be36c1945)), ci:do not overfetch commits
- Add check result statistics cache by Dafnik ([1ce7e3d](https://github.com/poweruptime/poweruptime/commit/1ce7e3d72ff08e43b4286db4a571f1afc6fbf5e9))
- Add cache header options for web static assets by Dafnik ([41f6b53](https://github.com/poweruptime/poweruptime/commit/41f6b538763d5841435662810f368f16d75a72dc))

### <!-- 1 -->🐛 Bug Fixes

- Quiet-pull option not available by Dafnik ([e5aa448](https://github.com/poweruptime/poweruptime/commit/e5aa4483fda6871cc5753a86937509395c8f551a))

### <!-- 2 -->🚜 Refactor

- Cache daily uptime by Dafnik ([0e86d87](https://github.com/poweruptime/poweruptime/commit/0e86d875d50ea49e3eaebe91ab31199999cfde1e))
- Run configuration and dev compose files by Dafnik ([d312a23](https://github.com/poweruptime/poweruptime/commit/d312a23e0820c85e60494fcaf051bea6b3a1ded0))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.4.0-beta-1752226296...0.4.0-beta-1752429414)

## 0.4.0-beta-1752226296 - 2025-07-11

### <!-- 0 -->🚀 Features

- Add instance info by Dafnik ([66da5f1](https://github.com/poweruptime/poweruptime/commit/66da5f11df31d6cccae24f303b1266b16574ad1e))
- Add is team admin teamId input by Dafnik ([2501534](https://github.com/poweruptime/poweruptime/commit/250153425997b85baf790f450f83452ff26c3c6f))

### <!-- 1 -->🐛 Bug Fixes

- Version check beta tag breaking weird by Dafnik ([34e357e](https://github.com/poweruptime/poweruptime/commit/34e357ee5a52dde13b4517f61c20cd361b8579d4))
- Only show login via oauth2, if oauth2 is enabled by Dafnik ([a65fe6f](https://github.com/poweruptime/poweruptime/commit/a65fe6f49c07b3065f28a16a6fe948bec9a94f1d))
- Add missing indexes by Dafnik ([3414346](https://github.com/poweruptime/poweruptime/commit/341434638f4dda7ac61db4692b968deb795b3c85))

### <!-- 2 -->🚜 Refactor

- Theme service into store by Dafnik ([8403dbb](https://github.com/poweruptime/poweruptime/commit/8403dbbfd999ae9fd00658c32ad967cf8fddf2df)), fix:theme flickering light / dark mode
- Environment utils by Dafnik ([1a04ea5](https://github.com/poweruptime/poweruptime/commit/1a04ea5e398321e144f5e157095227834acc0ac7))
- Environment utils by Dafnik ([7d0224e](https://github.com/poweruptime/poweruptime/commit/7d0224e976e9fe625980c19b55eb911f137d3593))
- Simplify environment utils typing by Dafnik ([f936d35](https://github.com/poweruptime/poweruptime/commit/f936d3581b45b664f90313a00fba15becdcc4d17))
- Get last check results in bulk when possible by Dafnik ([757dfc1](https://github.com/poweruptime/poweruptime/commit/757dfc1bc03c644e3d28287605674b6b752cad81))

### <!-- 3 -->📚 Documentation

- Add screenshots by Dafnik ([0d6690e](https://github.com/poweruptime/poweruptime/commit/0d6690ef83c6076848a28af5d11a708e4897f617))
- Fix formatting error by Dafnik ([bdd1958](https://github.com/poweruptime/poweruptime/commit/bdd1958d90b6ca86f7a7f05d5af9ea953584bf8e))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.4.0-beta-1751831283...0.4.0-beta-1752226296)

## 0.4.0-beta-1751831283 - 2025-07-06

### <!-- 0 -->🚀 Features

- Add oauth2 support (#250) by Dominik ([d6388df](https://github.com/poweruptime/poweruptime/commit/d6388dfa6cd1dc3cefe4977a55ab0df8f808d9d5))

### <!-- 1 -->🐛 Bug Fixes

- Show beta changelog for deployed beta instance by Dafnik ([9d13d58](https://github.com/poweruptime/poweruptime/commit/9d13d583c048d51d0dce1e4befd2bbfe7cea20fc))
- Try to fix http errors becoming certificate trust errors by Dafnik ([cc5a2cb](https://github.com/poweruptime/poweruptime/commit/cc5a2cb118752c3412002e62576618deeb688573))
- Check if the user is activated before logging him in via OAuth2 by Dafnik ([1360250](https://github.com/poweruptime/poweruptime/commit/13602509b1405cf21e9c0617471f52f5532d5f3d))
- Disable changing the email address when OAuth2 is enabled by Dafnik ([4f43062](https://github.com/poweruptime/poweruptime/commit/4f43062967890805287ae22b3022ab3b18c74228))

### <!-- 2 -->🚜 Refactor

- Allow auth interceptor only for /api requests by Dafnik ([e8cb116](https://github.com/poweruptime/poweruptime/commit/e8cb116fcd5de9756dc5346d72beea8a42186653))
- Move svg team card patterns into assets folder by Dafnik ([81c6bfd](https://github.com/poweruptime/poweruptime/commit/81c6bfd89cd9b284126536464b0ce799266b073a))
- InfoService cacheable by Dafnik ([a3305a7](https://github.com/poweruptime/poweruptime/commit/a3305a7b812d889e1bbb6fade7e121ab29f2aa69))

### <!-- 3 -->📚 Documentation

- Add OAuth2 setup guide by Dafnik ([5c08f7a](https://github.com/poweruptime/poweruptime/commit/5c08f7a67ea5d2dce222d3e23520f7c85e2b855e))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.4.0-beta-1750694580...0.4.0-beta-1751831283)

## 0.4.0-beta-1750694580 - 2025-06-23

### <!-- 1 -->🐛 Bug Fixes

- Disable backend and web health check by Dafnik ([da23d26](https://github.com/poweruptime/poweruptime/commit/da23d2612055dda81e6167b42ca66ed9b7cad058))
- Add team to MonitorDto by Dafnik ([48f1ad8](https://github.com/poweruptime/poweruptime/commit/48f1ad8c4f654cbb558b0f8fa0308f18d5e03659))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.4.0-beta-1750690322...0.4.0-beta-1750694580)

## 0.4.0-beta-1750690322 - 2025-06-23

### <!-- 1 -->🐛 Bug Fixes

- Casing by Dafnik ([98fdccf](https://github.com/poweruptime/poweruptime/commit/98fdccf8b5b0a9a4888feda657bb27b11237c4fb))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.4.0-beta-1750688139...0.4.0-beta-1750690322)

## 0.4.0-beta-1750687541 - 2025-06-23

### <!-- 2 -->🚜 Refactor

- Performance improvements by Dafnik ([8189c51](https://github.com/poweruptime/poweruptime/commit/8189c5189523f8bcaa309d33dab7b55c11eb2c37))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.4.0-beta-1750679987...0.4.0-beta-1750687541)

## 0.4.0-beta-1750679987 - 2025-06-23

### <!-- 0 -->🚀 Features

- Angular 20 update (#200) by Dominik ([c13a291](https://github.com/poweruptime/poweruptime/commit/c13a2915c6c46d5999d3bffa8d38539dc7d32170))
- Show notification methods and tags on monitor detail page by Dafnik ([1756c72](https://github.com/poweruptime/poweruptime/commit/1756c72d35e662655c591f2c26b0054ba6d0ad42))
- Add notification method test functionality by Dafnik ([1e2edc2](https://github.com/poweruptime/poweruptime/commit/1e2edc26668c9714ae1bc6739bb96c3f6df155cf))
- Search by monitor type on detail page chip click by Dafnik ([3ebfccf](https://github.com/poweruptime/poweruptime/commit/3ebfccf9b3ecbc9c71269659979a26b3cd10836e))
- Set monitors from notification methods by Dafnik ([6140f17](https://github.com/poweruptime/poweruptime/commit/6140f1758d43019485612c1f9595538352c8de3d))
- Add monitor and notification method clone by Dafnik ([ebcd3e7](https://github.com/poweruptime/poweruptime/commit/ebcd3e765f927900e875d911125389939d1fb3b6))

### <!-- 1 -->🐛 Bug Fixes

- Disallow duplicate tags in team by Dafnik ([1aa6e64](https://github.com/poweruptime/poweruptime/commit/1aa6e64b38a6c9c9c041668cd8a14bc077d6e8f6))
- Whitespace wrap in tags by Dafnik ([ab9845a](https://github.com/poweruptime/poweruptime/commit/ab9845a714363f602c09d67d1aecbbd26eeb6c0c))
- Try to increase margin of offline alert by Dafnik ([ce95da6](https://github.com/poweruptime/poweruptime/commit/ce95da69359bd5f475bea2731e4ee1b975b706df))
- Monitor detail page notification method badge link by Dafnik ([be81c92](https://github.com/poweruptime/poweruptime/commit/be81c92e4c264b14bb02e5932a5c117bfc011ed8))
- Update script not sourcing the .env file by Dafnik ([4d20e41](https://github.com/poweruptime/poweruptime/commit/4d20e41814ac38c9262b63fecf2271300c97b2f4))
- Mobile styles by Dafnik ([1b55c2c](https://github.com/poweruptime/poweruptime/commit/1b55c2cee20e2277b97326bef6d49ee7e38aa7e4))
- Monitor and notification method save by Dafnik ([466e31a](https://github.com/poweruptime/poweruptime/commit/466e31a27511efa4c2bfdc8c914420dff4d0eb52))
- CreatedAt relative time table width by Dafnik ([00d523c](https://github.com/poweruptime/poweruptime/commit/00d523c068c5d318c97f2acac8a0545b950f2f27))
- Multiple notifications for the same check result by Dafnik ([f662c0b](https://github.com/poweruptime/poweruptime/commit/f662c0b7fc56cefbe79069fe39d4c5983566790b))
- Remove ghcr cleanup by Dafnik ([a1452f5](https://github.com/poweruptime/poweruptime/commit/a1452f53f563db4293afd05aacd8e90b7ada2ca9))

### <!-- 2 -->🚜 Refactor

- Replace ngx-charts with chart.js by Dafnik ([0e6c453](https://github.com/poweruptime/poweruptime/commit/0e6c453b543f06bfe0bb67fc3cfee8db2252125b))
- Team card hover effect by Dafnik ([5a0a9f2](https://github.com/poweruptime/poweruptime/commit/5a0a9f216c2489b13fb72adf3110e28ce4ed5269))
- Style mat-menu-item icon via css by Dafnik ([de1dd01](https://github.com/poweruptime/poweruptime/commit/de1dd0143296dcc1eec9dbb6602b2d1d7d8b7ede))
- Remove year from ping chart date format by Dafnik ([9a86bc6](https://github.com/poweruptime/poweruptime/commit/9a86bc62e6d292ebb0c494b59ce7e84b142dfae3))
- Cleanup notification method edit form by Dafnik ([975f154](https://github.com/poweruptime/poweruptime/commit/975f1548ac0b9f33e9c58b91bfa160b7bf5040c5))
- Change styling of uptime percentage cards by Dafnik ([1696624](https://github.com/poweruptime/poweruptime/commit/169662449c12263842b092a5783264c054d3560c))

### <!-- 5 -->🎨 Styling

- Format imports by Dafnik ([4370306](https://github.com/poweruptime/poweruptime/commit/4370306b3abef49ae6c70c3642be066b0d1f7eee))

### <!-- 6 -->🧪 Testing

- Fix dto change by Dafnik ([0aa57fc](https://github.com/poweruptime/poweruptime/commit/0aa57fc9135dfd5c4a3e88e9c63f58957f46c900))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Remove unused packages by Dafnik ([7dcae63](https://github.com/poweruptime/poweruptime/commit/7dcae63eb4ac6d4e42d42dacbcf0b04ed7c52f27))
- Dev badge by Dafnik ([22f9df0](https://github.com/poweruptime/poweruptime/commit/22f9df04bbeefd8867261a4883cfb6437e596e3f))
- Replace MatAnchor with MatButton by Dafnik ([70874f8](https://github.com/poweruptime/poweruptime/commit/70874f848d73d432f11bba6167c2c79c8c8f5612))
- Add spring boot actuator endpoints by Dafnik ([de2a16d](https://github.com/poweruptime/poweruptime/commit/de2a16dae7c48edd29d67fd4a0905c68d95270a1))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.2.4-beta-1749720011...0.4.0-beta-1750679987)

## 0.3.1 - 2025-06-17

### <!-- 1 -->🐛 Bug Fixes

- Update script not sourcing the .env file by Dafnik ([4d20e41](https://github.com/poweruptime/poweruptime/commit/4d20e41814ac38c9262b63fecf2271300c97b2f4))

### <!-- 6 -->🧪 Testing

- Fix dto change by Dafnik ([0aa57fc](https://github.com/poweruptime/poweruptime/commit/0aa57fc9135dfd5c4a3e88e9c63f58957f46c900))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.3.0...0.3.1)

## 0.3.0 - 2025-06-17

### <!-- 0 -->🚀 Features

- Angular 20 update (#200) by Dominik ([c13a291](https://github.com/poweruptime/poweruptime/commit/c13a2915c6c46d5999d3bffa8d38539dc7d32170))
- Show notification methods and tags on monitor detail page by Dafnik ([1756c72](https://github.com/poweruptime/poweruptime/commit/1756c72d35e662655c591f2c26b0054ba6d0ad42))
- Add notification method test functionality by Dafnik ([1e2edc2](https://github.com/poweruptime/poweruptime/commit/1e2edc26668c9714ae1bc6739bb96c3f6df155cf))
- Search by monitor type on detail page chip click by Dafnik ([3ebfccf](https://github.com/poweruptime/poweruptime/commit/3ebfccf9b3ecbc9c71269659979a26b3cd10836e))
- Set monitors from notification methods by Dafnik ([6140f17](https://github.com/poweruptime/poweruptime/commit/6140f1758d43019485612c1f9595538352c8de3d))

### <!-- 1 -->🐛 Bug Fixes

- Disallow duplicate tags in team by Dafnik ([1aa6e64](https://github.com/poweruptime/poweruptime/commit/1aa6e64b38a6c9c9c041668cd8a14bc077d6e8f6))
- Whitespace wrap in tags by Dafnik ([ab9845a](https://github.com/poweruptime/poweruptime/commit/ab9845a714363f602c09d67d1aecbbd26eeb6c0c))
- Try to increase margin of offline alert by Dafnik ([ce95da6](https://github.com/poweruptime/poweruptime/commit/ce95da69359bd5f475bea2731e4ee1b975b706df))
- Monitor detail page notification method badge link by Dafnik ([be81c92](https://github.com/poweruptime/poweruptime/commit/be81c92e4c264b14bb02e5932a5c117bfc011ed8))

### <!-- 2 -->🚜 Refactor

- Replace ngx-charts with chart.js by Dafnik ([0e6c453](https://github.com/poweruptime/poweruptime/commit/0e6c453b543f06bfe0bb67fc3cfee8db2252125b))
- Team card hover effect by Dafnik ([5a0a9f2](https://github.com/poweruptime/poweruptime/commit/5a0a9f216c2489b13fb72adf3110e28ce4ed5269))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.2.4...0.3.0)

## 0.2.4 - 2025-06-12

### <!-- 1 -->🐛 Bug Fixes

- Layout for mobile devices by Dafnik ([5b2220c](https://github.com/poweruptime/poweruptime/commit/5b2220cf617273f75449a578e0c7773bf10a61dc))
- Styles by Dafnik ([51395ce](https://github.com/poweruptime/poweruptime/commit/51395ce777cc480a9f79012f55dcaf510f1e3ec6))
- Render root page on server by Dafnik ([2ec529e](https://github.com/poweruptime/poweruptime/commit/2ec529e5566049996da3f1a1bed53b66f5b94ce8))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.2.3...0.2.4)

## 0.2.3 - 2025-06-12

### <!-- 0 -->🚀 Features

- Increase createdAt size by Dafnik ([85c00e9](https://github.com/poweruptime/poweruptime/commit/85c00e9e4bcbedaf894db031f596631e3f05a80c))
- Add LOG_LEVEL environment variable by Dafnik ([1fd0000](https://github.com/poweruptime/poweruptime/commit/1fd00006969b941c0c8d0afffd03af275914d58c))

### <!-- 1 -->🐛 Bug Fixes

- Add default APPRISE_WORKER_COUNT to silence warning by Dafnik ([dfb0cde](https://github.com/poweruptime/poweruptime/commit/dfb0cde34e54a56b6ce57d2e59c7959178ead5f5))
- Rename Show Changelog to only Changelog by Dafnik ([4dd3e0d](https://github.com/poweruptime/poweruptime/commit/4dd3e0da56de9877c5e7805aa81e134ce4adc66d))
- APPRISE_URL default value by Dafnik ([113c9df](https://github.com/poweruptime/poweruptime/commit/113c9df6810a7421c28a96b3a108163b8da634ce))

### <!-- 2 -->🚜 Refactor

- Add logging to AppriseSender by Dafnik ([99e9191](https://github.com/poweruptime/poweruptime/commit/99e9191ecdbe5c802f2a5e1c9c4e8ce7aa16d005))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.2.2...0.2.3)

## 0.2.4-beta-1749720011 - 2025-06-12

### <!-- 1 -->🐛 Bug Fixes

- Layout for mobile devices by Dafnik ([5b2220c](https://github.com/poweruptime/poweruptime/commit/5b2220cf617273f75449a578e0c7773bf10a61dc))
- Styles by Dafnik ([51395ce](https://github.com/poweruptime/poweruptime/commit/51395ce777cc480a9f79012f55dcaf510f1e3ec6))
- Render root page on server by Dafnik ([2ec529e](https://github.com/poweruptime/poweruptime/commit/2ec529e5566049996da3f1a1bed53b66f5b94ce8))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.2.3-beta-1749716466...0.2.4-beta-1749720011)

## 0.2.3-beta-1749716466 - 2025-06-12

### <!-- 1 -->🐛 Bug Fixes

- APPRISE_URL default value by Dafnik ([113c9df](https://github.com/poweruptime/poweruptime/commit/113c9df6810a7421c28a96b3a108163b8da634ce))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.2.3-beta-1749716076...0.2.3-beta-1749716466)

## 0.2.3-beta-1749716076 - 2025-06-12

### <!-- 0 -->🚀 Features

- Increase createdAt size by Dafnik ([85c00e9](https://github.com/poweruptime/poweruptime/commit/85c00e9e4bcbedaf894db031f596631e3f05a80c))
- Add LOG_LEVEL environment variable by Dafnik ([1fd0000](https://github.com/poweruptime/poweruptime/commit/1fd00006969b941c0c8d0afffd03af275914d58c))

### <!-- 1 -->🐛 Bug Fixes

- Dns matches not removable by Dafnik ([9b14ebc](https://github.com/poweruptime/poweruptime/commit/9b14ebc7a6eeb2d57757a09d1117a44f92c69c41))
- Rename setup test mail subject by Dafnik ([b842e80](https://github.com/poweruptime/poweruptime/commit/b842e80c929da751bd1bf2e3f46605261f3ebb0a))
- Status page monitor not removed in UI by Dafnik ([1d66382](https://github.com/poweruptime/poweruptime/commit/1d66382c7a18d93f47b249f6aebcd5b566791bbc))
- Add default APPRISE_WORKER_COUNT to silence warning by Dafnik ([dfb0cde](https://github.com/poweruptime/poweruptime/commit/dfb0cde34e54a56b6ce57d2e59c7959178ead5f5))
- Rename Show Changelog to only Changelog by Dafnik ([4dd3e0d](https://github.com/poweruptime/poweruptime/commit/4dd3e0da56de9877c5e7805aa81e134ce4adc66d))

### <!-- 2 -->🚜 Refactor

- Add logging to AppriseSender by Dafnik ([99e9191](https://github.com/poweruptime/poweruptime/commit/99e9191ecdbe5c802f2a5e1c9c4e8ce7aa16d005))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.2.2-beta-1749644582...0.2.3-beta-1749716076)

## 0.2.2 - 2025-06-11

### <!-- 1 -->🐛 Bug Fixes

- Dns matches not removable by Dafnik ([9b14ebc](https://github.com/poweruptime/poweruptime/commit/9b14ebc7a6eeb2d57757a09d1117a44f92c69c41))
- Rename setup test mail subject by Dafnik ([b842e80](https://github.com/poweruptime/poweruptime/commit/b842e80c929da751bd1bf2e3f46605261f3ebb0a))
- Status page monitor not removed in UI by Dafnik ([1d66382](https://github.com/poweruptime/poweruptime/commit/1d66382c7a18d93f47b249f6aebcd5b566791bbc))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.2.1...0.2.2)

## 0.2.1 - 2025-06-11

### <!-- 1 -->🐛 Bug Fixes

- Web port by Dafnik ([4032407](https://github.com/poweruptime/poweruptime/commit/4032407d8cf4ba0f894a0d9889b0c3da75b70de2))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.2.0...0.2.1)

## 0.2.0 - 2025-06-11

### <!-- 0 -->🚀 Features

- Remove semantic-gitlog by Dafnik ([42cbcc1](https://github.com/poweruptime/poweruptime/commit/42cbcc1cbba76070a85aa56cf6dcdae9c985fd34))
- Add changelog generator by Dafnik ([b1a3234](https://github.com/poweruptime/poweruptime/commit/b1a32344a52e387ec183f15dfcc7c9ca6f65ef19))
- Add changelog modal by Dafnik ([b2ce717](https://github.com/poweruptime/poweruptime/commit/b2ce717fac9a84e7df0adfc0ae8033b31a7d12b1))
- Add changelog by Dafnik ([c8764c9](https://github.com/poweruptime/poweruptime/commit/c8764c95689823d98a4e2a3d13ed98c5af895c41))
- Update changelog functionality by Dafnik ([5394d4a](https://github.com/poweruptime/poweruptime/commit/5394d4a2df75d37ef44cafbc2d008db82ac2c160))
- Style update by Dafnik ([84f1a1d](https://github.com/poweruptime/poweruptime/commit/84f1a1d9e770e7ac857f1f12ef053a62c409896a)), feat:heatmap selection
- Style update by Dafnik ([131118d](https://github.com/poweruptime/poweruptime/commit/131118db4e20325b3d1284ad74c498f155407e76))
- Style update by Dafnik ([103c1a1](https://github.com/poweruptime/poweruptime/commit/103c1a1969cb3ecda785f6b0dc18d387a8fb31f1))
- Add local new logo by Dafnik ([9f9a576](https://github.com/poweruptime/poweruptime/commit/9f9a5764a7534b1933b4d5af9745e3c52d6d0966))
- Enhance the setup process with email service verification by Dafnik ([f7795bc](https://github.com/poweruptime/poweruptime/commit/f7795bcd159323c22918fb8ffb789e6fd194ff1c))
- Add team member to web by Dafnik ([13c4be1](https://github.com/poweruptime/poweruptime/commit/13c4be10ebe9320c55c57a4c902e3db76461d8bc)), fix:backend permission issues
- Add tags by Dafnik ([5e86fe8](https://github.com/poweruptime/poweruptime/commit/5e86fe882d046926ea1a615cb886ab50d490d4c1))
- Get teams role filtering by Dafnik ([264d3ad](https://github.com/poweruptime/poweruptime/commit/264d3ad6d38e3c8d8def29b0ddb9a3e81bcd53cd))
- Load logo in emails from backend by Dafnik ([0e90441](https://github.com/poweruptime/poweruptime/commit/0e9044108955fe88c712790014d855d0d93b88da))
- Add tags by Dafnik ([a8f0c11](https://github.com/poweruptime/poweruptime/commit/a8f0c11e323c06db8ba3c2fc15c281d30dea6fec)), refactor:notification method setting to monitor
- Add favicon by Dafnik ([9217c6b](https://github.com/poweruptime/poweruptime/commit/9217c6b337780d5db4b8a3c74b4c08c4ef80e415))
- Add preview flag to team join, email change confirm and email undo page by Dafnik ([a1f5041](https://github.com/poweruptime/poweruptime/commit/a1f50412a7aaf6a00995b3adcb927977077b017d)), feat:add the mentioned pages to the profile dev page for easy navigation
- Finish setup confetti by Dafnik ([669f3bf](https://github.com/poweruptime/poweruptime/commit/669f3bf074b6fe0054c9bf46b87d0d41a7b7f0d9))
- Add seed command by Dafnik ([d946684](https://github.com/poweruptime/poweruptime/commit/d946684f12aea91cb829c4bed3737e40fb7a8cac))
- Update monitor filter styling by Dafnik ([70a2f14](https://github.com/poweruptime/poweruptime/commit/70a2f14a7d372dd8284a12b455eb8066d005c65e))
- Add check result status filter by Dafnik ([1f0f28e](https://github.com/poweruptime/poweruptime/commit/1f0f28e71241f782c75dcb842bd45c036492e231))
- Notification methods type filter by Dafnik ([7b4b01d](https://github.com/poweruptime/poweruptime/commit/7b4b01d866db593379b472886dd6a0cf2216c6ad))
- Status page and notification method filter by Dafnik ([98fe51b](https://github.com/poweruptime/poweruptime/commit/98fe51b83da922fa3b4a226b3ca14075fa682ee7)), refactor:arrayToParam linkedQueryParam stringify
- Add tinymce by Dafnik ([0a2cdc7](https://github.com/poweruptime/poweruptime/commit/0a2cdc76e46a6eaf921eb1be6f38f409a8a878b6)), refactor:tinker on design, fix:check result added if teams are different
- Infra manager by Dafnik ([d16aad9](https://github.com/poweruptime/poweruptime/commit/d16aad9657a69ee466fb8a4e75ef5b7084444d17))
- Remove ngx editor by Dafnik ([68fc03a](https://github.com/poweruptime/poweruptime/commit/68fc03a79e7a43d52d45a3df118342db78b36e76)), feat:add build analyzer
- Add docker hub container registry by Dafnik ([ccc5139](https://github.com/poweruptime/poweruptime/commit/ccc51399fb312b8b5ba3cfc52a75e1804b79db7b))
- Apprise (#163) by Dominik ([2aa589c](https://github.com/poweruptime/poweruptime/commit/2aa589c3950af97474366d663c21e7183929f300)), feat:add notifications details

* feat: add slack mrkdwn, feat:update notification template features

* feat: template features, feat:apprise notification

* feat: disable spring banner

* feat: add apprise form data

* feat: add angular-eslint

* feat: add angular-eslint

* chore: pin dependencies

* feat: add apprise docker integration

* feat: add setup command to pu manager

* fix: backend tests, fix:apprise form data

* feat: add web lint to pnpm detekt

* feat: remove dev proxy

* feat: reset template

- Replace express with fastify by Dafnik ([6692d0d](https://github.com/poweruptime/poweruptime/commit/6692d0de71801a38e3cdd819adb305ebfb70df99))
- Replace express with fastify by Dafnik ([f82d195](https://github.com/poweruptime/poweruptime/commit/f82d195ac54c07f40c89f771e16321bf63f6a4fd))
- Add set old changelog button by Dafnik ([f7f6421](https://github.com/poweruptime/poweruptime/commit/f7f6421927cb19b7213d27e78e0bc64d129b9193))
- Add notification cleanup by Dafnik ([db9f3bd](https://github.com/poweruptime/poweruptime/commit/db9f3bd245f555035e7c416441107c5c9cb0d238))
- Add supporter badge by Dafnik ([e165923](https://github.com/poweruptime/poweruptime/commit/e165923e09f0e041d0f646c209ef4d3b6dc4a71c))
- Add supporter badge by Dafnik ([250fdd5](https://github.com/poweruptime/poweruptime/commit/250fdd5da47eb5ea889eed17a395346bd60e8dcb))
- Version check by Dafnik ([d5af26e](https://github.com/poweruptime/poweruptime/commit/d5af26ecece08f432e5c18fd59b50ba4565dba55))
- Migrate to docker hub registry by Dafnik ([dc32aa5](https://github.com/poweruptime/poweruptime/commit/dc32aa57cb05e3de778ab8d28af36a6336efb449))
- New version mail by Dafnik ([b831734](https://github.com/poweruptime/poweruptime/commit/b8317346ebea8efd1b1fbcf9a2d8e458fbfb9071))
- Update translations by Dafnik ([2149d3f](https://github.com/poweruptime/poweruptime/commit/2149d3fd19c54c1d7edb1ec612df1673c1e22ca1))
- Apprise integration tests by Dafnik ([54ba8e7](https://github.com/poweruptime/poweruptime/commit/54ba8e7dd4c68ba1f8ec984b48eb0bf2a4b75d6e))
- Render changelog markdown on server by Dafnik ([ae18076](https://github.com/poweruptime/poweruptime/commit/ae180768412faebab6a24c4d20865e941d5824c7))

### <!-- 1 -->🐛 Bug Fixes

- Public routes meta updating by Dafnik ([e87aa7f](https://github.com/poweruptime/poweruptime/commit/e87aa7f760689b54a5652405f995b29eabb399b4))
- Auth layout always same size by Dafnik ([2472dda](https://github.com/poweruptime/poweruptime/commit/2472dda4057614803778493d36930086fdb6bc89))
- Allow tags to be loaded without team by Dafnik ([a264259](https://github.com/poweruptime/poweruptime/commit/a264259ad22db67896b20f08df5631a0fc443639))
- Infinite monitor loading by Dafnik ([7e15f84](https://github.com/poweruptime/poweruptime/commit/7e15f84ad4485473b9da9c3655797814cee1a37c))
- Not loading tags by team id by Dafnik ([5da202b](https://github.com/poweruptime/poweruptime/commit/5da202b04a45b49b1d592f971f21a26692817085))
- Heatmap selection by Dafnik ([a0ec220](https://github.com/poweruptime/poweruptime/commit/a0ec220aba808e8214a46be9ac5a3d13f455b022))
- Update angular monorepo to v19.2.12 (#154) by renovate[bot] ([0165705](https://github.com/poweruptime/poweruptime/commit/01657053ff961e2fc786f8770c459ee11a5a960c)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Format CHANGELOG file after generating it by Dafnik ([5d64bca](https://github.com/poweruptime/poweruptime/commit/5d64bca187bf1eb6840d18718d9eb0322dc250c3))
- Global exception handler issues and kotlin compiler warning by Dafnik ([6b9d868](https://github.com/poweruptime/poweruptime/commit/6b9d8688fd5f7e5484820d20170d888e8f4e0429))

### <!-- 2 -->🚜 Refactor

- Rename getIsSetup to isSetup by Dafnik ([8229ead](https://github.com/poweruptime/poweruptime/commit/8229eadf81b4b5e48865562b1154b84c9eb58cec))
- Clearnup by Dafnik ([f849756](https://github.com/poweruptime/poweruptime/commit/f8497568905ca492b52287211c63f2d348b2b432)), feat:add tags
- Tinker on design by Dafnik ([e98ae49](https://github.com/poweruptime/poweruptime/commit/e98ae4989bda20553372c1f8aca31d518aedd4d8))
- Infra manager by Dafnik ([7c86e61](https://github.com/poweruptime/poweruptime/commit/7c86e615b71885dde0a66e0fdb2e45d5940ae691))
- Kotlin logger by Dafnik ([a5491e4](https://github.com/poweruptime/poweruptime/commit/a5491e4179052395af281084f76c51f053c834a5))
- Global exception handler by Dafnik ([7f0824d](https://github.com/poweruptime/poweruptime/commit/7f0824dc8fc40125777aa8c48ab1e0c3613fac79))

### <!-- 6 -->🧪 Testing

- Add discord and slack notification sender test by Dafnik ([5393ef5](https://github.com/poweruptime/poweruptime/commit/5393ef5af765de69995369c98356b2dc2438464c))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Remove cmdk by Dafnik ([9ef9d66](https://github.com/poweruptime/poweruptime/commit/9ef9d6665923d98edf2bce0b98219a8a99ca4ca1))
- Run transloco validator in right scope by Dafnik ([a602e12](https://github.com/poweruptime/poweruptime/commit/a602e12a3f28c7bfb124413283ed56132f5ee20e))
- Update dependency software.xdev.mockserver:testcontainers to v1.0.16 (#146) by renovate[bot] ([026c984](https://github.com/poweruptime/poweruptime/commit/026c984d58bfea7a5e81b1e51f904db2abf8743e)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency org.springdoc:springdoc-openapi-starter-webmvc-ui to v2.8.8 (#144) by renovate[bot] ([6915599](https://github.com/poweruptime/poweruptime/commit/691559963e1a8c8824d48c2a1df4c2c16ef47252)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update react email (#147) by renovate[bot] ([1816f4d](https://github.com/poweruptime/poweruptime/commit/1816f4d36d90698c6b618e3dcdc7a8ee0d081256)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update angularmaterial monorepo to v19.2.15 (#143) by renovate[bot] ([b080772](https://github.com/poweruptime/poweruptime/commit/b08077213eb13d54fd9e065b8d80865daad10695)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency tailwindcss to v4.1.6 (#139) by renovate[bot] ([b1d5617](https://github.com/poweruptime/poweruptime/commit/b1d5617bcfde6207495d98bc4b42d5e51ce7b222)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update traefik docker tag to v3.4 (#152) by renovate[bot] ([515ca3a](https://github.com/poweruptime/poweruptime/commit/515ca3a990a05496135026a0daed54af026429c2)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update angularmaterial monorepo to v19.2.16 (#149) by renovate[bot] ([d2bbba9](https://github.com/poweruptime/poweruptime/commit/d2bbba9be8f7745de65de7fcb43322fe8ba8aa44)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update kotlin dependencies to v2.1.21 (#140) by renovate[bot] ([583bd41](https://github.com/poweruptime/poweruptime/commit/583bd41a6605c047bab0eb53cbeb2cc15f889480)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency @react-email/components to v0.0.41 (#150) by renovate[bot] ([3420d75](https://github.com/poweruptime/poweruptime/commit/3420d754e36d77aa50279c5dced9f93a197bbeb4)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency software.xdev.mockserver:client to v1.0.16 (#145) by renovate[bot] ([cc2904a](https://github.com/poweruptime/poweruptime/commit/cc2904a032370daa7924dbe6d54505d745458ddb)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency openapi-typescript to v7.8.0 (#148) by renovate[bot] ([892b11d](https://github.com/poweruptime/poweruptime/commit/892b11d3e0568b68c7dd3a686553155050d31b07)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update postgres docker tag to v17.5 (#151) by renovate[bot] ([96411fd](https://github.com/poweruptime/poweruptime/commit/96411fdde80c951613a29e32480e6013fcc72ad8)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency @std/fmt to v1.0.8 (#155) by renovate[bot] ([5e332ab](https://github.com/poweruptime/poweruptime/commit/5e332abe7c48e924bb72e095547a27e8a1af88b3)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update pnpm to v10.11.0 (#156) by renovate[bot] ([368efa4](https://github.com/poweruptime/poweruptime/commit/368efa4d2b49ea4d60632e9b975f5c75f7854d22)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update ngrx to v19.2.0 (#157) by renovate[bot] ([d4880fc](https://github.com/poweruptime/poweruptime/commit/d4880fc8361db0764b5a2e692c3864824687fad2)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency eventsource to v4 (#158) by renovate[bot] ([0715c8e](https://github.com/poweruptime/poweruptime/commit/0715c8ec8803c4dfc50287c2fdb1506544122602)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency @swimlane/ngx-charts to v22 (#159) by renovate[bot] ([2fe4595](https://github.com/poweruptime/poweruptime/commit/2fe45955563be9a3e965244f37fd1d81a70ada4b)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Try to fix renovate to use chore semantic commit type by Dafnik ([3b5dcb3](https://github.com/poweruptime/poweruptime/commit/3b5dcb39e2d60fe0cd7461e4c7e1c4d4ab57b980))
- Fix format by Dafnik ([d8eafe8](https://github.com/poweruptime/poweruptime/commit/d8eafe87e19138c6d375f63556a82220f836a905))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.1.0...0.2.0)

## 0.2.1-beta-1749642330 - 2025-06-11

### <!-- 0 -->🚀 Features

- Add notification cleanup by Dafnik ([db9f3bd](https://github.com/poweruptime/poweruptime/commit/db9f3bd245f555035e7c416441107c5c9cb0d238))
- Add supporter badge by Dafnik ([e165923](https://github.com/poweruptime/poweruptime/commit/e165923e09f0e041d0f646c209ef4d3b6dc4a71c))
- Add supporter badge by Dafnik ([250fdd5](https://github.com/poweruptime/poweruptime/commit/250fdd5da47eb5ea889eed17a395346bd60e8dcb))
- Version check by Dafnik ([d5af26e](https://github.com/poweruptime/poweruptime/commit/d5af26ecece08f432e5c18fd59b50ba4565dba55))
- Migrate to docker hub registry by Dafnik ([dc32aa5](https://github.com/poweruptime/poweruptime/commit/dc32aa57cb05e3de778ab8d28af36a6336efb449))
- New version mail by Dafnik ([b831734](https://github.com/poweruptime/poweruptime/commit/b8317346ebea8efd1b1fbcf9a2d8e458fbfb9071))
- Update translations by Dafnik ([2149d3f](https://github.com/poweruptime/poweruptime/commit/2149d3fd19c54c1d7edb1ec612df1673c1e22ca1))
- Apprise integration tests by Dafnik ([54ba8e7](https://github.com/poweruptime/poweruptime/commit/54ba8e7dd4c68ba1f8ec984b48eb0bf2a4b75d6e))
- Render changelog markdown on server by Dafnik ([ae18076](https://github.com/poweruptime/poweruptime/commit/ae180768412faebab6a24c4d20865e941d5824c7))

### <!-- 1 -->🐛 Bug Fixes

- Format CHANGELOG file after generating it by Dafnik ([5d64bca](https://github.com/poweruptime/poweruptime/commit/5d64bca187bf1eb6840d18718d9eb0322dc250c3))
- Global exception handler issues and kotlin compiler warning by Dafnik ([6b9d868](https://github.com/poweruptime/poweruptime/commit/6b9d8688fd5f7e5484820d20170d888e8f4e0429))
- Web port by Dafnik ([4032407](https://github.com/poweruptime/poweruptime/commit/4032407d8cf4ba0f894a0d9889b0c3da75b70de2))

### <!-- 2 -->🚜 Refactor

- Kotlin logger by Dafnik ([a5491e4](https://github.com/poweruptime/poweruptime/commit/a5491e4179052395af281084f76c51f053c834a5))
- Global exception handler by Dafnik ([7f0824d](https://github.com/poweruptime/poweruptime/commit/7f0824dc8fc40125777aa8c48ab1e0c3613fac79))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Fix format by Dafnik ([d8eafe8](https://github.com/poweruptime/poweruptime/commit/d8eafe87e19138c6d375f63556a82220f836a905))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.2.0-beta-1747925021...0.2.1-beta-1749642330)

## 0.2.0-beta-1747925021 - 2025-05-22

### <!-- 0 -->🚀 Features

- Add recycle bin by Dafnik ([eaad8ba](https://github.com/poweruptime/poweruptime/commit/eaad8ba5eef9368dcc7a16f0fd1be98ab6443cbe))
- Improve monitors layout by Dafnik ([4fa13bd](https://github.com/poweruptime/poweruptime/commit/4fa13bd989324104df93d7de37300a2debf8ce1f))
- Add quick team select by Dafnik ([9ed3ecb](https://github.com/poweruptime/poweruptime/commit/9ed3ecbef900a22ebded92d38f7b38257378a0b3))
- Monitor edit fixes by Dafnik ([0d98552](https://github.com/poweruptime/poweruptime/commit/0d985523e1727f6f35b0e510b5625db83ea23f06))
- Add status page preview by Dafnik ([c1b7eb4](https://github.com/poweruptime/poweruptime/commit/c1b7eb46227d79276e5ac93a5267133cec03cec2))
- Enhance discord integration by Dafnik ([3bfbf8f](https://github.com/poweruptime/poweruptime/commit/3bfbf8fc89201756c40601d69071c5e96a51321e)), feat:layout enhancements
- Add slack notification method by Dafnik ([b931377](https://github.com/poweruptime/poweruptime/commit/b9313774962ce47d01be96d36bf3ba31356d6bee))
- Add bold, italic and link transpilers by Dafnik ([cb79814](https://github.com/poweruptime/poweruptime/commit/cb79814892648c59f1a67f577b9cea2e18d11daa))
- Add discord webhook help url by Dafnik ([a67d4e8](https://github.com/poweruptime/poweruptime/commit/a67d4e8e65c453f0dee999ca9ebbd3648472fa5f))
- Add trackBy to all tables by Dafnik ([9a714ff](https://github.com/poweruptime/poweruptime/commit/9a714ff1634cee2a9de751b289b3c11164e9730c))
- Add setup by Dafnik ([6f23040](https://github.com/poweruptime/poweruptime/commit/6f230403f96c024914f7b5669c7506f9d0cda57e)), feat:add forgot password
- Add pnpm version by Dafnik ([e04bf12](https://github.com/poweruptime/poweruptime/commit/e04bf12a126c9fe0d992738405aeef5a68845dee))
- Add licenses export by Dafnik ([2192154](https://github.com/poweruptime/poweruptime/commit/21921549b2d3e37150e93688ea751bff1d279600))
- Add licenses to about dialog by Dafnik ([184abe8](https://github.com/poweruptime/poweruptime/commit/184abe85821b00d0a5aae936634664f16507c9c5)), refactor:outside, auth and not found bottom actions
- Monitor retries refactor by Dafnik ([5965ec7](https://github.com/poweruptime/poweruptime/commit/5965ec7fc83448eead35cbecc65cbb6886b023e3)), fix:layout bug
- Add m3 theme by Dafnik ([b4f962a](https://github.com/poweruptime/poweruptime/commit/b4f962a623d697ecab1e57daf7711c80b3ed65ba))
- Show remove team button only on hover by Dafnik ([8fc8227](https://github.com/poweruptime/poweruptime/commit/8fc82274aef7cc87eeae73d0004d1924f2fd0383))
- Styling updates by Dafnik ([b001f64](https://github.com/poweruptime/poweruptime/commit/b001f643c367ec39bf0f15f5c3dcceda7a5bc3b6))
- Refactor mfa backup code hashing by Dafnik ([e43239d](https://github.com/poweruptime/poweruptime/commit/e43239d00d06fd303ee4ea167703dc60a608828f)), feat:add low backup codes email
- Add logo to top bar by Dafnik ([a138d7f](https://github.com/poweruptime/poweruptime/commit/a138d7f7cda1930d016c07c0cd6a4d6dce4ecd0e))
- Increase password reset and email change token size by Dafnik ([4641a4b](https://github.com/poweruptime/poweruptime/commit/4641a4bc6766b23659ab2916d5336e0a65738ddd)), fix:incorrect slack notification sender data
- Add angular dev proxy by Dafnik ([9ed1dd0](https://github.com/poweruptime/poweruptime/commit/9ed1dd0da39b090b063a2d4328710592abc40048))
- Add url to temp notification by Dafnik ([aad2046](https://github.com/poweruptime/poweruptime/commit/aad20463e5f4839e5f94edb82c76b1eceb87b36a))
- Web proxy (#115) by Dominik ([a547278](https://github.com/poweruptime/poweruptime/commit/a5472785a1ec1558a079838e636c80aec70a3ae2))
- Add semantic-gitlog by Dafnik ([24e39ba](https://github.com/poweruptime/poweruptime/commit/24e39ba7299316cceaa87ad1c10824584c24d5ab))
- Remove semantic-gitlog by Dafnik ([42cbcc1](https://github.com/poweruptime/poweruptime/commit/42cbcc1cbba76070a85aa56cf6dcdae9c985fd34))
- Add changelog generator by Dafnik ([b1a3234](https://github.com/poweruptime/poweruptime/commit/b1a32344a52e387ec183f15dfcc7c9ca6f65ef19))
- Add changelog modal by Dafnik ([b2ce717](https://github.com/poweruptime/poweruptime/commit/b2ce717fac9a84e7df0adfc0ae8033b31a7d12b1))
- Add changelog by Dafnik ([c8764c9](https://github.com/poweruptime/poweruptime/commit/c8764c95689823d98a4e2a3d13ed98c5af895c41))
- Update changelog functionality by Dafnik ([5394d4a](https://github.com/poweruptime/poweruptime/commit/5394d4a2df75d37ef44cafbc2d008db82ac2c160))
- Style update by Dafnik ([84f1a1d](https://github.com/poweruptime/poweruptime/commit/84f1a1d9e770e7ac857f1f12ef053a62c409896a)), feat:heatmap selection
- Style update by Dafnik ([131118d](https://github.com/poweruptime/poweruptime/commit/131118db4e20325b3d1284ad74c498f155407e76))
- Style update by Dafnik ([103c1a1](https://github.com/poweruptime/poweruptime/commit/103c1a1969cb3ecda785f6b0dc18d387a8fb31f1))
- Add local new logo by Dafnik ([9f9a576](https://github.com/poweruptime/poweruptime/commit/9f9a5764a7534b1933b4d5af9745e3c52d6d0966))
- Enhance the setup process with email service verification by Dafnik ([f7795bc](https://github.com/poweruptime/poweruptime/commit/f7795bcd159323c22918fb8ffb789e6fd194ff1c))
- Add team member to web by Dafnik ([13c4be1](https://github.com/poweruptime/poweruptime/commit/13c4be10ebe9320c55c57a4c902e3db76461d8bc)), fix:backend permission issues
- Add tags by Dafnik ([5e86fe8](https://github.com/poweruptime/poweruptime/commit/5e86fe882d046926ea1a615cb886ab50d490d4c1))
- Get teams role filtering by Dafnik ([264d3ad](https://github.com/poweruptime/poweruptime/commit/264d3ad6d38e3c8d8def29b0ddb9a3e81bcd53cd))
- Load logo in emails from backend by Dafnik ([0e90441](https://github.com/poweruptime/poweruptime/commit/0e9044108955fe88c712790014d855d0d93b88da))
- Add tags by Dafnik ([a8f0c11](https://github.com/poweruptime/poweruptime/commit/a8f0c11e323c06db8ba3c2fc15c281d30dea6fec)), refactor:notification method setting to monitor
- Add favicon by Dafnik ([9217c6b](https://github.com/poweruptime/poweruptime/commit/9217c6b337780d5db4b8a3c74b4c08c4ef80e415))
- Add preview flag to team join, email change confirm and email undo page by Dafnik ([a1f5041](https://github.com/poweruptime/poweruptime/commit/a1f50412a7aaf6a00995b3adcb927977077b017d)), feat:add the mentioned pages to the profile dev page for easy navigation
- Finish setup confetti by Dafnik ([669f3bf](https://github.com/poweruptime/poweruptime/commit/669f3bf074b6fe0054c9bf46b87d0d41a7b7f0d9))
- Add seed command by Dafnik ([d946684](https://github.com/poweruptime/poweruptime/commit/d946684f12aea91cb829c4bed3737e40fb7a8cac))
- Update monitor filter styling by Dafnik ([70a2f14](https://github.com/poweruptime/poweruptime/commit/70a2f14a7d372dd8284a12b455eb8066d005c65e))
- Add check result status filter by Dafnik ([1f0f28e](https://github.com/poweruptime/poweruptime/commit/1f0f28e71241f782c75dcb842bd45c036492e231))
- Notification methods type filter by Dafnik ([7b4b01d](https://github.com/poweruptime/poweruptime/commit/7b4b01d866db593379b472886dd6a0cf2216c6ad))
- Status page and notification method filter by Dafnik ([98fe51b](https://github.com/poweruptime/poweruptime/commit/98fe51b83da922fa3b4a226b3ca14075fa682ee7)), refactor:arrayToParam linkedQueryParam stringify
- Add tinymce by Dafnik ([0a2cdc7](https://github.com/poweruptime/poweruptime/commit/0a2cdc76e46a6eaf921eb1be6f38f409a8a878b6)), refactor:tinker on design, fix:check result added if teams are different
- Infra manager by Dafnik ([d16aad9](https://github.com/poweruptime/poweruptime/commit/d16aad9657a69ee466fb8a4e75ef5b7084444d17))
- Remove ngx editor by Dafnik ([68fc03a](https://github.com/poweruptime/poweruptime/commit/68fc03a79e7a43d52d45a3df118342db78b36e76)), feat:add build analyzer
- Add docker hub container registry by Dafnik ([ccc5139](https://github.com/poweruptime/poweruptime/commit/ccc51399fb312b8b5ba3cfc52a75e1804b79db7b))
- Apprise (#163) by Dominik ([2aa589c](https://github.com/poweruptime/poweruptime/commit/2aa589c3950af97474366d663c21e7183929f300)), feat:add notifications details

* feat: add slack mrkdwn, feat:update notification template features

* feat: template features, feat:apprise notification

* feat: disable spring banner

* feat: add apprise form data

* feat: add angular-eslint

* feat: add angular-eslint

* chore: pin dependencies

* feat: add apprise docker integration

* feat: add setup command to pu manager

* fix: backend tests, fix:apprise form data

* feat: add web lint to pnpm detekt

* feat: remove dev proxy

* feat: reset template

- Replace express with fastify by Dafnik ([6692d0d](https://github.com/poweruptime/poweruptime/commit/6692d0de71801a38e3cdd819adb305ebfb70df99))
- Replace express with fastify by Dafnik ([f82d195](https://github.com/poweruptime/poweruptime/commit/f82d195ac54c07f40c89f771e16321bf63f6a4fd))
- Add set old changelog button by Dafnik ([f7f6421](https://github.com/poweruptime/poweruptime/commit/f7f6421927cb19b7213d27e78e0bc64d129b9193))

### <!-- 1 -->🐛 Bug Fixes

- Web local container port by Dafnik ([e82013d](https://github.com/poweruptime/poweruptime/commit/e82013d7757ed4fb2c11473c9609ecece90b3a57))
- Dashboard filter by Dafnik ([0254741](https://github.com/poweruptime/poweruptime/commit/025474167b12754d8bec4de9ba0de003c5926830))
- Update dependency org.springframework.cloud:spring-cloud-dependencies to v2024.0.1 by renovate[bot] ([305eb55](https://github.com/poweruptime/poweruptime/commit/305eb5582bd98de05e3599fc1062e410366c46bc))
- Update dependency org.springdoc:springdoc-openapi-starter-webmvc-ui to v2.8.6 by renovate[bot] ([4a28d61](https://github.com/poweruptime/poweruptime/commit/4a28d619ea6ea575251b32f11df6ce5dc1a79a28))
- Update dependency io.hypersistence:hypersistence-utils-hibernate-63 to v3.9.9 by renovate[bot] ([2ec10dd](https://github.com/poweruptime/poweruptime/commit/2ec10dd8f88e4c4d70296a78171e2f716d581661))
- Update angularmaterial monorepo to v19.2.7 by renovate[bot] ([e8cb317](https://github.com/poweruptime/poweruptime/commit/e8cb3172b9eccffb5831b6348d75c264c6a5f713))
- Public status page monitor ping list by Dafnik ([acbb276](https://github.com/poweruptime/poweruptime/commit/acbb27609a858795c90db9b16d4bcf55c0f2a2be))
- Circular import dependency by Dafnik ([7f979a2](https://github.com/poweruptime/poweruptime/commit/7f979a201d2107d972e10c1636decc2b88494a53))
- Run historical uptime calculation after a fixed delay by Dafnik ([a2696bf](https://github.com/poweruptime/poweruptime/commit/a2696bfa1c7169a6b05aadfe64b5b811279dfb29))
- Update dependency @ng-matero/extensions to v19.3.0 by renovate[bot] ([09263b2](https://github.com/poweruptime/poweruptime/commit/09263b2ba528d7f97d1e60295de6dbd1b398feb0))
- Update dependency ngx-sonner to v3.1.0 by renovate[bot] ([ee4e10a](https://github.com/poweruptime/poweruptime/commit/ee4e10ae796698df62ea75c6e02576f4fdd7d50b))
- Update angular monorepo by renovate[bot] ([0222ab6](https://github.com/poweruptime/poweruptime/commit/0222ab611da3d0596b5d3c16ec7b08a406bd8b25))
- Update react email by renovate[bot] ([a0ad40c](https://github.com/poweruptime/poweruptime/commit/a0ad40ca0ab409362d1c01f48a616a5acdcc4527))
- Update dependency org.apache.httpcomponents.client5:httpclient5 to v5.4.3 by renovate[bot] ([4a46576](https://github.com/poweruptime/poweruptime/commit/4a46576e3356889840b5ede1a23d2e4ff3ac61bd))
- Update dependency ngxtension to v5 by renovate[bot] ([37f05fb](https://github.com/poweruptime/poweruptime/commit/37f05fb3488e6585c1f0bda888b14c64b6057c5c))
- Update dependency org.jetbrains.kotlinx:kotlinx-serialization-json to v1.8.1 by renovate[bot] ([eea5f8e](https://github.com/poweruptime/poweruptime/commit/eea5f8e2cbedc0ca4287bbb62f6b3e151da564b5))
- Build error by Dafnik ([e906a5e](https://github.com/poweruptime/poweruptime/commit/e906a5e2b5b31e28f2753f9d09ff83623acebc48))
- Select search transparent input by Dafnik ([2353623](https://github.com/poweruptime/poweruptime/commit/2353623765517a63e94e5be4da002a8533e7f583)), refactor:timezone input, feat:add markdown preview renderer for Discord and Slack message body
- Update angular monorepo by renovate[bot] ([d863387](https://github.com/poweruptime/poweruptime/commit/d863387f242544f773c4aa294c00a14d37d79557))
- Update angularmaterial monorepo to v19.2.9 by renovate[bot] ([2942c15](https://github.com/poweruptime/poweruptime/commit/2942c15ccd8697204ae590553d959e5ff4409ab2))
- Update dependency @ngneat/overview to v6.1.2 by renovate[bot] ([867cf68](https://github.com/poweruptime/poweruptime/commit/867cf683a718becabed087cdb25cbacbcc0801d6))
- Update react email by renovate[bot] ([9be29af](https://github.com/poweruptime/poweruptime/commit/9be29af07f49c53079b02f4a5b1e3a1f43eb6cef))
- Update ngrx to v19.1.0 by renovate[bot] ([1f1a3fd](https://github.com/poweruptime/poweruptime/commit/1f1a3fd3931cdcc6535c430c97af22c93dce0e72))
- Update dependency org.jetbrains.kotlinx:kotlinx-coroutines-test to v1.10.2 by renovate[bot] ([ddf5590](https://github.com/poweruptime/poweruptime/commit/ddf559050b317be79e70141a908b896e6b9c9899))
- Infra mirror not working by Dafnik ([a3bf5ac](https://github.com/poweruptime/poweruptime/commit/a3bf5ac4b51ba338387541584f9e5c4aa942c059))
- Print the correct version on release command by Dafnik ([cf3b6b4](https://github.com/poweruptime/poweruptime/commit/cf3b6b421e19ee682242dbc233193cd5907b2d97))
- Only mirror beta and release if build and publish docker succeeds by Dafnik ([cfacae1](https://github.com/poweruptime/poweruptime/commit/cfacae1c7d859bdcc6a18137d632c29c34153761))
- Force reload page after logout to clear states by Dafnik ([7a6c79c](https://github.com/poweruptime/poweruptime/commit/7a6c79c6269c4fdbb2a46504962f5fd5435590cd))
- Public routes meta updating by Dafnik ([e87aa7f](https://github.com/poweruptime/poweruptime/commit/e87aa7f760689b54a5652405f995b29eabb399b4))
- Auth layout always same size by Dafnik ([2472dda](https://github.com/poweruptime/poweruptime/commit/2472dda4057614803778493d36930086fdb6bc89))
- Allow tags to be loaded without team by Dafnik ([a264259](https://github.com/poweruptime/poweruptime/commit/a264259ad22db67896b20f08df5631a0fc443639))
- Infinite monitor loading by Dafnik ([7e15f84](https://github.com/poweruptime/poweruptime/commit/7e15f84ad4485473b9da9c3655797814cee1a37c))
- Not loading tags by team id by Dafnik ([5da202b](https://github.com/poweruptime/poweruptime/commit/5da202b04a45b49b1d592f971f21a26692817085))
- Heatmap selection by Dafnik ([a0ec220](https://github.com/poweruptime/poweruptime/commit/a0ec220aba808e8214a46be9ac5a3d13f455b022))
- Update angular monorepo to v19.2.12 (#154) by renovate[bot] ([0165705](https://github.com/poweruptime/poweruptime/commit/01657053ff961e2fc786f8770c459ee11a5a960c)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>

### <!-- 2 -->🚜 Refactor

- OrThrowNotFound by Dafnik ([f8e6a67](https://github.com/poweruptime/poweruptime/commit/f8e6a6770a690b940b494a1a4efd7dac2aa7c1c1))
- Confirm dialog for team delete by Dafnik ([cc3842d](https://github.com/poweruptime/poweruptime/commit/cc3842d5f9a9e5568e44f1159a9f3ab8a7672939))
- Split uptime-timeline component into infinite loading and not by Dafnik ([3f48837](https://github.com/poweruptime/poweruptime/commit/3f4883790715f6bc1b6ba4b1883454743ec5865c))
- Use mat-toolbar by Dafnik ([159a6b6](https://github.com/poweruptime/poweruptime/commit/159a6b674540c2c025acb946c13778b8fb750a5d))
- Simplify monitor notification methods selector by Dafnik ([6bcb395](https://github.com/poweruptime/poweruptime/commit/6bcb39581a19cf9a79aa4567a9484e3795312461)), refactor:simplify notification methods store, refactor:simplify monitor edit, http and dns checker edit layout, feat:add monitor tags
- Split pagination feature by Dafnik ([a1ddfac](https://github.com/poweruptime/poweruptime/commit/a1ddfac3dcd761161aba765b9eb6d9207d748225)), refactor:migrate to one monitors load store feature
- Split styles.scss file by Dafnik ([505ac92](https://github.com/poweruptime/poweruptime/commit/505ac923293fc110c711cdd16a7b1b8893ae6c39))
- Import refactor by Dafnik ([8f61409](https://github.com/poweruptime/poweruptime/commit/8f61409483657edb601d2fead1f8fb26ad9f1f0a))
- Cleanup and split dev ci by Dafnik ([eafa4ff](https://github.com/poweruptime/poweruptime/commit/eafa4ff596c22f7dd2c4ffaab4a6130805a59a3f))
- Use ngx-meta by Dafnik ([dc44ef7](https://github.com/poweruptime/poweruptime/commit/dc44ef7556f6133f1ed90d08c9abbd2fae91a07f))
- Rename getIsSetup to isSetup by Dafnik ([8229ead](https://github.com/poweruptime/poweruptime/commit/8229eadf81b4b5e48865562b1154b84c9eb58cec))
- Clearnup by Dafnik ([f849756](https://github.com/poweruptime/poweruptime/commit/f8497568905ca492b52287211c63f2d348b2b432)), feat:add tags
- Tinker on design by Dafnik ([e98ae49](https://github.com/poweruptime/poweruptime/commit/e98ae4989bda20553372c1f8aca31d518aedd4d8))
- Infra manager by Dafnik ([7c86e61](https://github.com/poweruptime/poweruptime/commit/7c86e615b71885dde0a66e0fdb2e45d5940ae691))

### <!-- 3 -->📚 Documentation

- Add environment variables by Dafnik ([3932016](https://github.com/poweruptime/poweruptime/commit/39320163aad3e6d696875702c24bf5e738f213dd))
- Add available environment variables by Dafnik ([1075216](https://github.com/poweruptime/poweruptime/commit/107521622177065e6110d9e8903cd6f8be7d5fff))
- Enhancements by Dafnik ([1bafb01](https://github.com/poweruptime/poweruptime/commit/1bafb01aeb69e28d955472b9c36627ad349f1cf7))

### <!-- 6 -->🧪 Testing

- Fix updated dtos by Dafnik ([8b61eee](https://github.com/poweruptime/poweruptime/commit/8b61eeef90cdaf3041ba8f0420946f4160d46a67))
- Add MFA login tests by Dafnik ([fbe5e85](https://github.com/poweruptime/poweruptime/commit/fbe5e8531985a0073ad33c2683972263be276ecb))
- MFA integration by Dafnik ([ef1d32e](https://github.com/poweruptime/poweruptime/commit/ef1d32e3839e24e38e6106655aaf60be5940d142))
- Fix by Dafnik ([3dc6c17](https://github.com/poweruptime/poweruptime/commit/3dc6c172f843646389d843c6c1ba6ea69f636d16))
- Backend fixes by Dafnik ([29979ee](https://github.com/poweruptime/poweruptime/commit/29979ee3627d0e96a3bb3a2fe2eb31450881d467))
- Add notification method tests by Dafnik ([136fac4](https://github.com/poweruptime/poweruptime/commit/136fac420f580c50994bd9317d6b942852b9f888))
- Fix get all monitors class name by Dafnik ([173c0ac](https://github.com/poweruptime/poweruptime/commit/173c0ac6a5639fb11dbe7d44653f4fe763aa49f0))
- Add discord and slack notification sender test by Dafnik ([5393ef5](https://github.com/poweruptime/poweruptime/commit/5393ef5af765de69995369c98356b2dc2438464c))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Make release not concurrent by Dafnik ([3d72de5](https://github.com/poweruptime/poweruptime/commit/3d72de5827e654a33e0b7b5bae1c307447c4d19e)), docs:add issue templates
- Repository cleanup & fixes by Dafnik ([0e89595](https://github.com/poweruptime/poweruptime/commit/0e895951b43eecda08c3f0c29a7c097cc4e95501))
- Tailwind v4 migration by Dafnik ([539a18f](https://github.com/poweruptime/poweruptime/commit/539a18fe26e260b9ee87204d2dede46715432dbf))
- Only run infra mirror on changes to the infra directory by Dafnik ([c2d0256](https://github.com/poweruptime/poweruptime/commit/c2d0256288fea0c81596a125d2087db9643da4ee))
- Remove cmdk by Dafnik ([9ef9d66](https://github.com/poweruptime/poweruptime/commit/9ef9d6665923d98edf2bce0b98219a8a99ca4ca1))
- Run transloco validator in right scope by Dafnik ([a602e12](https://github.com/poweruptime/poweruptime/commit/a602e12a3f28c7bfb124413283ed56132f5ee20e))
- Update dependency software.xdev.mockserver:testcontainers to v1.0.16 (#146) by renovate[bot] ([026c984](https://github.com/poweruptime/poweruptime/commit/026c984d58bfea7a5e81b1e51f904db2abf8743e)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency org.springdoc:springdoc-openapi-starter-webmvc-ui to v2.8.8 (#144) by renovate[bot] ([6915599](https://github.com/poweruptime/poweruptime/commit/691559963e1a8c8824d48c2a1df4c2c16ef47252)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update react email (#147) by renovate[bot] ([1816f4d](https://github.com/poweruptime/poweruptime/commit/1816f4d36d90698c6b618e3dcdc7a8ee0d081256)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update angularmaterial monorepo to v19.2.15 (#143) by renovate[bot] ([b080772](https://github.com/poweruptime/poweruptime/commit/b08077213eb13d54fd9e065b8d80865daad10695)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency tailwindcss to v4.1.6 (#139) by renovate[bot] ([b1d5617](https://github.com/poweruptime/poweruptime/commit/b1d5617bcfde6207495d98bc4b42d5e51ce7b222)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update traefik docker tag to v3.4 (#152) by renovate[bot] ([515ca3a](https://github.com/poweruptime/poweruptime/commit/515ca3a990a05496135026a0daed54af026429c2)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update angularmaterial monorepo to v19.2.16 (#149) by renovate[bot] ([d2bbba9](https://github.com/poweruptime/poweruptime/commit/d2bbba9be8f7745de65de7fcb43322fe8ba8aa44)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update kotlin dependencies to v2.1.21 (#140) by renovate[bot] ([583bd41](https://github.com/poweruptime/poweruptime/commit/583bd41a6605c047bab0eb53cbeb2cc15f889480)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency @react-email/components to v0.0.41 (#150) by renovate[bot] ([3420d75](https://github.com/poweruptime/poweruptime/commit/3420d754e36d77aa50279c5dced9f93a197bbeb4)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency software.xdev.mockserver:client to v1.0.16 (#145) by renovate[bot] ([cc2904a](https://github.com/poweruptime/poweruptime/commit/cc2904a032370daa7924dbe6d54505d745458ddb)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency openapi-typescript to v7.8.0 (#148) by renovate[bot] ([892b11d](https://github.com/poweruptime/poweruptime/commit/892b11d3e0568b68c7dd3a686553155050d31b07)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update postgres docker tag to v17.5 (#151) by renovate[bot] ([96411fd](https://github.com/poweruptime/poweruptime/commit/96411fdde80c951613a29e32480e6013fcc72ad8)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency @std/fmt to v1.0.8 (#155) by renovate[bot] ([5e332ab](https://github.com/poweruptime/poweruptime/commit/5e332abe7c48e924bb72e095547a27e8a1af88b3)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update pnpm to v10.11.0 (#156) by renovate[bot] ([368efa4](https://github.com/poweruptime/poweruptime/commit/368efa4d2b49ea4d60632e9b975f5c75f7854d22)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update ngrx to v19.2.0 (#157) by renovate[bot] ([d4880fc](https://github.com/poweruptime/poweruptime/commit/d4880fc8361db0764b5a2e692c3864824687fad2)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency eventsource to v4 (#158) by renovate[bot] ([0715c8e](https://github.com/poweruptime/poweruptime/commit/0715c8ec8803c4dfc50287c2fdb1506544122602)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Update dependency @swimlane/ngx-charts to v22 (#159) by renovate[bot] ([2fe4595](https://github.com/poweruptime/poweruptime/commit/2fe45955563be9a3e965244f37fd1d81a70ada4b)), Co-authored-by:renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>
- Try to fix renovate to use chore semantic commit type by Dafnik ([3b5dcb3](https://github.com/poweruptime/poweruptime/commit/3b5dcb39e2d60fe0cd7461e4c7e1c4d4ab57b980))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.0.9-beta-1743093279751...0.2.0-beta-1747925021)

## 0.1.0 - 2025-04-30

### <!-- 0 -->🚀 Features

- Add DOMAIN_NAMES variable for traefik by Dafnik ([dfada40](https://github.com/poweruptime/poweruptime/commit/dfada401e3295e1ba54d7ccf58a8119c7809321a))
- Finish translation of project by Dafnik ([7a13753](https://github.com/poweruptime/poweruptime/commit/7a13753cfb697603a3be69bdfaf1de69cb624c23))
- Add backend offline alert to home layout by Dafnik ([fa995c1](https://github.com/poweruptime/poweruptime/commit/fa995c199cb7f233a76dd3d4651f07872e1b9d2a))
- Ad language switcher and german language by Dafnik ([14c858a](https://github.com/poweruptime/poweruptime/commit/14c858ab369160ab42a83d8c203b5e3c118589ef))
- Responsiveness by Dafnik ([6265560](https://github.com/poweruptime/poweruptime/commit/6265560eadde94c3cfaabf0a6ed4018755311d31))
- Responsiveness by Dafnik ([fb29ecc](https://github.com/poweruptime/poweruptime/commit/fb29ecc79d05ed31bc2a5db959368664bb6af0fe))
- Add image alt tags by Dafnik ([f77be1e](https://github.com/poweruptime/poweruptime/commit/f77be1e7112678450d9cbf25eca16fb38bd12bfd)), feat:add public page images
- Finish responsiveness migration by Dafnik ([6f04024](https://github.com/poweruptime/poweruptime/commit/6f04024ac5310ef7a0c7249114f83a55b9253a87)), feat:add mobile monitor dashboard
- Add recycle bin by Dafnik ([eaad8ba](https://github.com/poweruptime/poweruptime/commit/eaad8ba5eef9368dcc7a16f0fd1be98ab6443cbe))
- Improve monitors layout by Dafnik ([4fa13bd](https://github.com/poweruptime/poweruptime/commit/4fa13bd989324104df93d7de37300a2debf8ce1f))
- Add quick team select by Dafnik ([9ed3ecb](https://github.com/poweruptime/poweruptime/commit/9ed3ecbef900a22ebded92d38f7b38257378a0b3))
- Monitor edit fixes by Dafnik ([0d98552](https://github.com/poweruptime/poweruptime/commit/0d985523e1727f6f35b0e510b5625db83ea23f06))
- Add status page preview by Dafnik ([c1b7eb4](https://github.com/poweruptime/poweruptime/commit/c1b7eb46227d79276e5ac93a5267133cec03cec2))
- Enhance discord integration by Dafnik ([3bfbf8f](https://github.com/poweruptime/poweruptime/commit/3bfbf8fc89201756c40601d69071c5e96a51321e)), feat:layout enhancements
- Add slack notification method by Dafnik ([b931377](https://github.com/poweruptime/poweruptime/commit/b9313774962ce47d01be96d36bf3ba31356d6bee))
- Add bold, italic and link transpilers by Dafnik ([cb79814](https://github.com/poweruptime/poweruptime/commit/cb79814892648c59f1a67f577b9cea2e18d11daa))
- Add discord webhook help url by Dafnik ([a67d4e8](https://github.com/poweruptime/poweruptime/commit/a67d4e8e65c453f0dee999ca9ebbd3648472fa5f))
- Add trackBy to all tables by Dafnik ([9a714ff](https://github.com/poweruptime/poweruptime/commit/9a714ff1634cee2a9de751b289b3c11164e9730c))
- Add setup by Dafnik ([6f23040](https://github.com/poweruptime/poweruptime/commit/6f230403f96c024914f7b5669c7506f9d0cda57e)), feat:add forgot password
- Add pnpm version by Dafnik ([e04bf12](https://github.com/poweruptime/poweruptime/commit/e04bf12a126c9fe0d992738405aeef5a68845dee))
- Add licenses export by Dafnik ([2192154](https://github.com/poweruptime/poweruptime/commit/21921549b2d3e37150e93688ea751bff1d279600))
- Add licenses to about dialog by Dafnik ([184abe8](https://github.com/poweruptime/poweruptime/commit/184abe85821b00d0a5aae936634664f16507c9c5)), refactor:outside, auth and not found bottom actions
- Monitor retries refactor by Dafnik ([5965ec7](https://github.com/poweruptime/poweruptime/commit/5965ec7fc83448eead35cbecc65cbb6886b023e3)), fix:layout bug
- Add m3 theme by Dafnik ([b4f962a](https://github.com/poweruptime/poweruptime/commit/b4f962a623d697ecab1e57daf7711c80b3ed65ba))
- Show remove team button only on hover by Dafnik ([8fc8227](https://github.com/poweruptime/poweruptime/commit/8fc82274aef7cc87eeae73d0004d1924f2fd0383))
- Styling updates by Dafnik ([b001f64](https://github.com/poweruptime/poweruptime/commit/b001f643c367ec39bf0f15f5c3dcceda7a5bc3b6))
- Refactor mfa backup code hashing by Dafnik ([e43239d](https://github.com/poweruptime/poweruptime/commit/e43239d00d06fd303ee4ea167703dc60a608828f)), feat:add low backup codes email
- Add logo to top bar by Dafnik ([a138d7f](https://github.com/poweruptime/poweruptime/commit/a138d7f7cda1930d016c07c0cd6a4d6dce4ecd0e))
- Increase password reset and email change token size by Dafnik ([4641a4b](https://github.com/poweruptime/poweruptime/commit/4641a4bc6766b23659ab2916d5336e0a65738ddd)), fix:incorrect slack notification sender data
- Add angular dev proxy by Dafnik ([9ed1dd0](https://github.com/poweruptime/poweruptime/commit/9ed1dd0da39b090b063a2d4328710592abc40048))
- Add url to temp notification by Dafnik ([aad2046](https://github.com/poweruptime/poweruptime/commit/aad20463e5f4839e5f94edb82c76b1eceb87b36a))
- Web proxy (#115) by Dominik ([a547278](https://github.com/poweruptime/poweruptime/commit/a5472785a1ec1558a079838e636c80aec70a3ae2))
- Add semantic-gitlog by Dafnik ([24e39ba](https://github.com/poweruptime/poweruptime/commit/24e39ba7299316cceaa87ad1c10824584c24d5ab))

### <!-- 1 -->🐛 Bug Fixes

- Public status page prerender by Dafnik ([a7b4d79](https://github.com/poweruptime/poweruptime/commit/a7b4d795295d2fdf9faa9c0f6d10007622a4583c))
- Svg not loadable by Dafnik ([d701054](https://github.com/poweruptime/poweruptime/commit/d701054471a8c5e3832190c5b0909b382cbb8bfe))
- Web local container port by Dafnik ([e82013d](https://github.com/poweruptime/poweruptime/commit/e82013d7757ed4fb2c11473c9609ecece90b3a57))
- Dashboard filter by Dafnik ([0254741](https://github.com/poweruptime/poweruptime/commit/025474167b12754d8bec4de9ba0de003c5926830))
- Update dependency org.springframework.cloud:spring-cloud-dependencies to v2024.0.1 by renovate[bot] ([305eb55](https://github.com/poweruptime/poweruptime/commit/305eb5582bd98de05e3599fc1062e410366c46bc))
- Update dependency org.springdoc:springdoc-openapi-starter-webmvc-ui to v2.8.6 by renovate[bot] ([4a28d61](https://github.com/poweruptime/poweruptime/commit/4a28d619ea6ea575251b32f11df6ce5dc1a79a28))
- Update dependency io.hypersistence:hypersistence-utils-hibernate-63 to v3.9.9 by renovate[bot] ([2ec10dd](https://github.com/poweruptime/poweruptime/commit/2ec10dd8f88e4c4d70296a78171e2f716d581661))
- Update angularmaterial monorepo to v19.2.7 by renovate[bot] ([e8cb317](https://github.com/poweruptime/poweruptime/commit/e8cb3172b9eccffb5831b6348d75c264c6a5f713))
- Public status page monitor ping list by Dafnik ([acbb276](https://github.com/poweruptime/poweruptime/commit/acbb27609a858795c90db9b16d4bcf55c0f2a2be))
- Circular import dependency by Dafnik ([7f979a2](https://github.com/poweruptime/poweruptime/commit/7f979a201d2107d972e10c1636decc2b88494a53))
- Run historical uptime calculation after a fixed delay by Dafnik ([a2696bf](https://github.com/poweruptime/poweruptime/commit/a2696bfa1c7169a6b05aadfe64b5b811279dfb29))
- Update dependency @ng-matero/extensions to v19.3.0 by renovate[bot] ([09263b2](https://github.com/poweruptime/poweruptime/commit/09263b2ba528d7f97d1e60295de6dbd1b398feb0))
- Update dependency ngx-sonner to v3.1.0 by renovate[bot] ([ee4e10a](https://github.com/poweruptime/poweruptime/commit/ee4e10ae796698df62ea75c6e02576f4fdd7d50b))
- Update angular monorepo by renovate[bot] ([0222ab6](https://github.com/poweruptime/poweruptime/commit/0222ab611da3d0596b5d3c16ec7b08a406bd8b25))
- Update react email by renovate[bot] ([a0ad40c](https://github.com/poweruptime/poweruptime/commit/a0ad40ca0ab409362d1c01f48a616a5acdcc4527))
- Update dependency org.apache.httpcomponents.client5:httpclient5 to v5.4.3 by renovate[bot] ([4a46576](https://github.com/poweruptime/poweruptime/commit/4a46576e3356889840b5ede1a23d2e4ff3ac61bd))
- Update dependency ngxtension to v5 by renovate[bot] ([37f05fb](https://github.com/poweruptime/poweruptime/commit/37f05fb3488e6585c1f0bda888b14c64b6057c5c))
- Update dependency org.jetbrains.kotlinx:kotlinx-serialization-json to v1.8.1 by renovate[bot] ([eea5f8e](https://github.com/poweruptime/poweruptime/commit/eea5f8e2cbedc0ca4287bbb62f6b3e151da564b5))
- Build error by Dafnik ([e906a5e](https://github.com/poweruptime/poweruptime/commit/e906a5e2b5b31e28f2753f9d09ff83623acebc48))
- Select search transparent input by Dafnik ([2353623](https://github.com/poweruptime/poweruptime/commit/2353623765517a63e94e5be4da002a8533e7f583)), refactor:timezone input, feat:add markdown preview renderer for Discord and Slack message body
- Update angular monorepo by renovate[bot] ([d863387](https://github.com/poweruptime/poweruptime/commit/d863387f242544f773c4aa294c00a14d37d79557))
- Update angularmaterial monorepo to v19.2.9 by renovate[bot] ([2942c15](https://github.com/poweruptime/poweruptime/commit/2942c15ccd8697204ae590553d959e5ff4409ab2))
- Update dependency @ngneat/overview to v6.1.2 by renovate[bot] ([867cf68](https://github.com/poweruptime/poweruptime/commit/867cf683a718becabed087cdb25cbacbcc0801d6))
- Update react email by renovate[bot] ([9be29af](https://github.com/poweruptime/poweruptime/commit/9be29af07f49c53079b02f4a5b1e3a1f43eb6cef))
- Update ngrx to v19.1.0 by renovate[bot] ([1f1a3fd](https://github.com/poweruptime/poweruptime/commit/1f1a3fd3931cdcc6535c430c97af22c93dce0e72))
- Update dependency org.jetbrains.kotlinx:kotlinx-coroutines-test to v1.10.2 by renovate[bot] ([ddf5590](https://github.com/poweruptime/poweruptime/commit/ddf559050b317be79e70141a908b896e6b9c9899))
- Infra mirror not working by Dafnik ([a3bf5ac](https://github.com/poweruptime/poweruptime/commit/a3bf5ac4b51ba338387541584f9e5c4aa942c059))
- Print the correct version on release command by Dafnik ([cf3b6b4](https://github.com/poweruptime/poweruptime/commit/cf3b6b421e19ee682242dbc233193cd5907b2d97))
- Only mirror beta and release if build and publish docker succeeds by Dafnik ([cfacae1](https://github.com/poweruptime/poweruptime/commit/cfacae1c7d859bdcc6a18137d632c29c34153761))
- Force reload page after logout to clear states by Dafnik ([7a6c79c](https://github.com/poweruptime/poweruptime/commit/7a6c79c6269c4fdbb2a46504962f5fd5435590cd))

### <!-- 2 -->🚜 Refactor

- Use date-fns by Dafnik ([fb22200](https://github.com/poweruptime/poweruptime/commit/fb22200407098fede0e6d977e75e0acf3090ddaf))
- Remove _remote.yml by Dafnik ([9c349d8](https://github.com/poweruptime/poweruptime/commit/9c349d82b75917a44cc7d5cd2c4a4103be49f068))
- OrThrowNotFound by Dafnik ([f8e6a67](https://github.com/poweruptime/poweruptime/commit/f8e6a6770a690b940b494a1a4efd7dac2aa7c1c1))
- Confirm dialog for team delete by Dafnik ([cc3842d](https://github.com/poweruptime/poweruptime/commit/cc3842d5f9a9e5568e44f1159a9f3ab8a7672939))
- Split uptime-timeline component into infinite loading and not by Dafnik ([3f48837](https://github.com/poweruptime/poweruptime/commit/3f4883790715f6bc1b6ba4b1883454743ec5865c))
- Use mat-toolbar by Dafnik ([159a6b6](https://github.com/poweruptime/poweruptime/commit/159a6b674540c2c025acb946c13778b8fb750a5d))
- Simplify monitor notification methods selector by Dafnik ([6bcb395](https://github.com/poweruptime/poweruptime/commit/6bcb39581a19cf9a79aa4567a9484e3795312461)), refactor:simplify notification methods store, refactor:simplify monitor edit, http and dns checker edit layout, feat:add monitor tags
- Split pagination feature by Dafnik ([a1ddfac](https://github.com/poweruptime/poweruptime/commit/a1ddfac3dcd761161aba765b9eb6d9207d748225)), refactor:migrate to one monitors load store feature
- Split styles.scss file by Dafnik ([505ac92](https://github.com/poweruptime/poweruptime/commit/505ac923293fc110c711cdd16a7b1b8893ae6c39))
- Import refactor by Dafnik ([8f61409](https://github.com/poweruptime/poweruptime/commit/8f61409483657edb601d2fead1f8fb26ad9f1f0a))
- Cleanup and split dev ci by Dafnik ([eafa4ff](https://github.com/poweruptime/poweruptime/commit/eafa4ff596c22f7dd2c4ffaab4a6130805a59a3f))
- Use ngx-meta by Dafnik ([dc44ef7](https://github.com/poweruptime/poweruptime/commit/dc44ef7556f6133f1ed90d08c9abbd2fae91a07f))

### <!-- 3 -->📚 Documentation

- Add infrastructure README.md by Dafnik ([2fa8558](https://github.com/poweruptime/poweruptime/commit/2fa8558d4f154a99cc56002cf5b2464a67d4c667))
- Update README.md by Dafnik ([be4c987](https://github.com/poweruptime/poweruptime/commit/be4c987aa957086c5950d845a8b29f4035f65786))
- Add environment variables by Dafnik ([3932016](https://github.com/poweruptime/poweruptime/commit/39320163aad3e6d696875702c24bf5e738f213dd))
- Add available environment variables by Dafnik ([1075216](https://github.com/poweruptime/poweruptime/commit/107521622177065e6110d9e8903cd6f8be7d5fff))
- Enhancements by Dafnik ([1bafb01](https://github.com/poweruptime/poweruptime/commit/1bafb01aeb69e28d955472b9c36627ad349f1cf7))

### <!-- 6 -->🧪 Testing

- Fix updated dtos by Dafnik ([8b61eee](https://github.com/poweruptime/poweruptime/commit/8b61eeef90cdaf3041ba8f0420946f4160d46a67))
- Add MFA login tests by Dafnik ([fbe5e85](https://github.com/poweruptime/poweruptime/commit/fbe5e8531985a0073ad33c2683972263be276ecb))
- MFA integration by Dafnik ([ef1d32e](https://github.com/poweruptime/poweruptime/commit/ef1d32e3839e24e38e6106655aaf60be5940d142))
- Fix by Dafnik ([3dc6c17](https://github.com/poweruptime/poweruptime/commit/3dc6c172f843646389d843c6c1ba6ea69f636d16))
- Backend fixes by Dafnik ([29979ee](https://github.com/poweruptime/poweruptime/commit/29979ee3627d0e96a3bb3a2fe2eb31450881d467))
- Add notification method tests by Dafnik ([136fac4](https://github.com/poweruptime/poweruptime/commit/136fac420f580c50994bd9317d6b942852b9f888))
- Fix get all monitors class name by Dafnik ([173c0ac](https://github.com/poweruptime/poweruptime/commit/173c0ac6a5639fb11dbe7d44653f4fe763aa49f0))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Add infra mirror by Dafnik ([4cb5f99](https://github.com/poweruptime/poweruptime/commit/4cb5f9985cf6ec1e8ea50e04241df97b58f30cbc))
- Typo by Dafnik ([19a7165](https://github.com/poweruptime/poweruptime/commit/19a71655c69e61fb8ec1b55aa4ae0f253c2f7c7b))
- Try to fix mirror by Dafnik ([4e1a1eb](https://github.com/poweruptime/poweruptime/commit/4e1a1eb43cf5730a843a8fe3ba4c5df9072eaf3c))
- Try to fix mirror by Dafnik ([a08323c](https://github.com/poweruptime/poweruptime/commit/a08323cb92cb01142f76887f032ff40b6e971f40))
- Use ssh deploy key by Dafnik ([17f8aae](https://github.com/poweruptime/poweruptime/commit/17f8aaec7356dc7c1ff32b60a0ba53ac6a8644e4))
- Version infra mirror by Dafnik ([66e3fb7](https://github.com/poweruptime/poweruptime/commit/66e3fb79e0939e7c72d409d8a466147ebafb9bef))
- Fix formatting by Dafnik ([5f6056b](https://github.com/poweruptime/poweruptime/commit/5f6056bb6cda3483ef91967f2dd1001b65acf988))
- Fix formatting by Dafnik ([4e9ebdd](https://github.com/poweruptime/poweruptime/commit/4e9ebdd9df40e51dc6cd52d077f4437de1332296))
- Fix release tag by Dafnik ([c8ba8b4](https://github.com/poweruptime/poweruptime/commit/c8ba8b48cd7426752127538b379d89c38b3156fa))
- Make release not concurrent by Dafnik ([3d72de5](https://github.com/poweruptime/poweruptime/commit/3d72de5827e654a33e0b7b5bae1c307447c4d19e)), docs:add issue templates
- Repository cleanup & fixes by Dafnik ([0e89595](https://github.com/poweruptime/poweruptime/commit/0e895951b43eecda08c3f0c29a7c097cc4e95501))
- Tailwind v4 migration by Dafnik ([539a18f](https://github.com/poweruptime/poweruptime/commit/539a18fe26e260b9ee87204d2dede46715432dbf))
- Only run infra mirror on changes to the infra directory by Dafnik ([c2d0256](https://github.com/poweruptime/poweruptime/commit/c2d0256288fea0c81596a125d2087db9643da4ee))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.0.8...0.1.0)

## 0.0.9-beta-1743093279751 - 2025-03-27

### <!-- 3 -->📚 Documentation

- Update README.md by Dafnik ([be4c987](https://github.com/poweruptime/poweruptime/commit/be4c987aa957086c5950d845a8b29f4035f65786))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.0.9-beta-1743089696479...0.0.9-beta-1743093279751)

## 0.0.9-beta-1743089696479 - 2025-03-27

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Fix release tag by Dafnik ([c8ba8b4](https://github.com/poweruptime/poweruptime/commit/c8ba8b48cd7426752127538b379d89c38b3156fa))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.0.9-beta-1743089330987...0.0.9-beta-1743089696479)

## 0.0.9-beta-1743089330987 - 2025-03-27

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Fix formatting by Dafnik ([4e9ebdd](https://github.com/poweruptime/poweruptime/commit/4e9ebdd9df40e51dc6cd52d077f4437de1332296))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.0.9-beta-1743089226770...0.0.9-beta-1743089330987)

## 0.0.9-beta-1743089226770 - 2025-03-27

### <!-- 0 -->🚀 Features

- Add DOMAIN_NAMES variable for traefik by Dafnik ([dfada40](https://github.com/poweruptime/poweruptime/commit/dfada401e3295e1ba54d7ccf58a8119c7809321a))
- Finish translation of project by Dafnik ([7a13753](https://github.com/poweruptime/poweruptime/commit/7a13753cfb697603a3be69bdfaf1de69cb624c23))
- Add backend offline alert to home layout by Dafnik ([fa995c1](https://github.com/poweruptime/poweruptime/commit/fa995c199cb7f233a76dd3d4651f07872e1b9d2a))
- Ad language switcher and german language by Dafnik ([14c858a](https://github.com/poweruptime/poweruptime/commit/14c858ab369160ab42a83d8c203b5e3c118589ef))
- Responsiveness by Dafnik ([6265560](https://github.com/poweruptime/poweruptime/commit/6265560eadde94c3cfaabf0a6ed4018755311d31))
- Responsiveness by Dafnik ([fb29ecc](https://github.com/poweruptime/poweruptime/commit/fb29ecc79d05ed31bc2a5db959368664bb6af0fe))
- Add image alt tags by Dafnik ([f77be1e](https://github.com/poweruptime/poweruptime/commit/f77be1e7112678450d9cbf25eca16fb38bd12bfd)), feat:add public page images
- Finish responsiveness migration by Dafnik ([6f04024](https://github.com/poweruptime/poweruptime/commit/6f04024ac5310ef7a0c7249114f83a55b9253a87)), feat:add mobile monitor dashboard

### <!-- 1 -->🐛 Bug Fixes

- Rename lava to beta by Dafnik ([c66c8a0](https://github.com/poweruptime/poweruptime/commit/c66c8a0c66947d031c47385df07dce0d29d2ff70)), fix:database infrastructure
- Team pattern blocked by CSP by Dafnik ([fad0670](https://github.com/poweruptime/poweruptime/commit/fad0670eeeee074a1f480f8f99125de7213b990d)), fix:translations not loaded using SSR
- Public status page prerender by Dafnik ([a7b4d79](https://github.com/poweruptime/poweruptime/commit/a7b4d795295d2fdf9faa9c0f6d10007622a4583c))
- Svg not loadable by Dafnik ([d701054](https://github.com/poweruptime/poweruptime/commit/d701054471a8c5e3832190c5b0909b382cbb8bfe))

### <!-- 2 -->🚜 Refactor

- Use date-fns by Dafnik ([fb22200](https://github.com/poweruptime/poweruptime/commit/fb22200407098fede0e6d977e75e0acf3090ddaf))
- Remove _remote.yml by Dafnik ([9c349d8](https://github.com/poweruptime/poweruptime/commit/9c349d82b75917a44cc7d5cd2c4a4103be49f068))

### <!-- 3 -->📚 Documentation

- Add infrastructure README.md by Dafnik ([2fa8558](https://github.com/poweruptime/poweruptime/commit/2fa8558d4f154a99cc56002cf5b2464a67d4c667))

### <!-- 6 -->🧪 Testing

- Truncate all by Dafnik ([39f6c1f](https://github.com/poweruptime/poweruptime/commit/39f6c1f793227e9da262f85f51bf31ca23ec5d86))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Disable prerender by Dafnik ([2cb2132](https://github.com/poweruptime/poweruptime/commit/2cb21329dabe3d67582143eecd2ebe43e548c6a2))
- Add infra mirror by Dafnik ([4cb5f99](https://github.com/poweruptime/poweruptime/commit/4cb5f9985cf6ec1e8ea50e04241df97b58f30cbc))
- Typo by Dafnik ([19a7165](https://github.com/poweruptime/poweruptime/commit/19a71655c69e61fb8ec1b55aa4ae0f253c2f7c7b))
- Try to fix mirror by Dafnik ([4e1a1eb](https://github.com/poweruptime/poweruptime/commit/4e1a1eb43cf5730a843a8fe3ba4c5df9072eaf3c))
- Try to fix mirror by Dafnik ([a08323c](https://github.com/poweruptime/poweruptime/commit/a08323cb92cb01142f76887f032ff40b6e971f40))
- Use ssh deploy key by Dafnik ([17f8aae](https://github.com/poweruptime/poweruptime/commit/17f8aaec7356dc7c1ff32b60a0ba53ac6a8644e4))
- Version infra mirror by Dafnik ([66e3fb7](https://github.com/poweruptime/poweruptime/commit/66e3fb79e0939e7c72d409d8a466147ebafb9bef))
- Fix formatting by Dafnik ([5f6056b](https://github.com/poweruptime/poweruptime/commit/5f6056bb6cda3483ef91967f2dd1001b65acf988))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.0.4-beta-1726575462741...0.0.9-beta-1743089226770)

## 0.0.8 - 2025-03-24

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Disable prerender by Dafnik ([2cb2132](https://github.com/poweruptime/poweruptime/commit/2cb21329dabe3d67582143eecd2ebe43e548c6a2))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.0.7...0.0.8)

## 0.0.7 - 2025-03-24

### <!-- 1 -->🐛 Bug Fixes

- Team pattern blocked by CSP by Dafnik ([fad0670](https://github.com/poweruptime/poweruptime/commit/fad0670eeeee074a1f480f8f99125de7213b990d)), fix:translations not loaded using SSR

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.0.6...0.0.7)

## 0.0.6 - 2025-03-24

### <!-- 1 -->🐛 Bug Fixes

- Rename lava to beta by Dafnik ([c66c8a0](https://github.com/poweruptime/poweruptime/commit/c66c8a0c66947d031c47385df07dce0d29d2ff70)), fix:database infrastructure

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.0.5...0.0.6)

## 0.0.5 - 2025-03-24

### <!-- 0 -->🚀 Features

- Add icons loader by Dafnik ([f0df1f8](https://github.com/poweruptime/poweruptime/commit/f0df1f8f446cbf0273df7fe08d6535f15ac459fa))
- Add new icons loader url function by Dafnik ([3126193](https://github.com/poweruptime/poweruptime/commit/312619397962e1e7fc0f2439a3a7b9f8dc2516cf))
- Remove ntfy and add own push SSE implementation by Dafnik ([01476b8](https://github.com/poweruptime/poweruptime/commit/01476b85707e2721276e8d62db6aeeaf67dc904a))
- Add transloco and form validations by Dafnik ([871abfb](https://github.com/poweruptime/poweruptime/commit/871abfbcb64e9eacd6b0bda20c4b19662dbe9fd7)), feat:add team invites list
- Transloco keys manager by Dafnik ([b0815ed](https://github.com/poweruptime/poweruptime/commit/b0815ed4fea69153f48b731a1db11fbf629d1c9a))
- Add prettier json sort by Dafnik ([ca54f74](https://github.com/poweruptime/poweruptime/commit/ca54f74c99653dbc1cd0a4336bacc05c2b1a3f18))
- Transloco optimize and transloco validate by Dafnik ([8b63328](https://github.com/poweruptime/poweruptime/commit/8b633288b814b74783c7be202309ec74e474603c))
- Transloco, monitor form validation, json sorting by Dafnik ([e5081a6](https://github.com/poweruptime/poweruptime/commit/e5081a60559bfcfdcb92862cf85719db06c3d92a)), feat:file upload
- File upload by Dafnik ([989c5a6](https://github.com/poweruptime/poweruptime/commit/989c5a65f9dfe5dbb081f207a20f2ea9d856fc71))
- File upload by Dafnik ([fc13845](https://github.com/poweruptime/poweruptime/commit/fc13845f64b9a2790a87617ae07494e6f464db97)), revert:push changes
- Add file upload by Dafnik ([e553455](https://github.com/poweruptime/poweruptime/commit/e55345567c4f97d67ec0ec09385a6e357b454ec6))
- MFA by Dafnik ([fe2e413](https://github.com/poweruptime/poweruptime/commit/fe2e41353df8ee4224df1c1f90d6394981857c47))
- Password change login matcher by Dafnik ([f8ac93d](https://github.com/poweruptime/poweruptime/commit/f8ac93d7bf9c97578f3fb9b96cc3e3417cd0ddc1))
- Push improvements, list improvements, delete improvements by Dafnik ([f093758](https://github.com/poweruptime/poweruptime/commit/f093758ade1c36e2dc7cc60f37c83e8f26865223))
- Push improvements, list improvements, delete improvements by Dafnik ([35853af](https://github.com/poweruptime/poweruptime/commit/35853af714d2e9cae93b4f8109440b9e736f5607))
- Monitor form layout improvements by Dafnik ([c364e7f](https://github.com/poweruptime/poweruptime/commit/c364e7f928319559c06686360aeddf901dc60f60))
- Add email to, cc and bcc list, smtps and ignore tls error by Dafnik ([12498bf](https://github.com/poweruptime/poweruptime/commit/12498bf6292c96ea2a9a5c7335412484397c62dc)), refactor:split checker and sender data tables
- Add email to, cc and bcc list by Dafnik ([dbc41d2](https://github.com/poweruptime/poweruptime/commit/dbc41d2b07fae094303239ad01a0549a5931d794))
- Translations by Dafnik ([9824fa8](https://github.com/poweruptime/poweruptime/commit/9824fa8f0fb0d47c077d8135c48395ec40b24064)), feat:add alert, refactor:monitor search
- Translations by Dafnik ([68ec691](https://github.com/poweruptime/poweruptime/commit/68ec6918a86e6fa48b78634289d7265816b0c281)), refactor:monitor search, fix:heatmap colors, fix:home dashboard personal route
- Ping timeline infinite loading by Dafnik ([a51ddd5](https://github.com/poweruptime/poweruptime/commit/a51ddd538249380dd6f1f3a2e4ec60c0e9de2246)), feat:dashboard monitor filters
- Ping chart, uptime timeline pagination by Dafnik ([6ae683f](https://github.com/poweruptime/poweruptime/commit/6ae683f96e781ab50fae3afe67d974d004e23f16))
- Ping chart filters by Dafnik ([a78ef6c](https://github.com/poweruptime/poweruptime/commit/a78ef6c40b1cab565c7bc90e1e075b6bb09bccef))
- Query param changes by Dafnik ([d13b459](https://github.com/poweruptime/poweruptime/commit/d13b459c2afb055ae47f0fc962c59cb56ab998dc))
- Add link to ping list by Dafnik ([dad1e5f](https://github.com/poweruptime/poweruptime/commit/dad1e5f252f1eec6a35ebe681618120497c86e6f)), fix:backend file cleanup
- Add link to ping list by Dafnik ([a5a637b](https://github.com/poweruptime/poweruptime/commit/a5a637b032819c683e3a493b7f906785f902e638)), fix:backend file cleanup
- Domain names by Dafnik ([d3c7a0b](https://github.com/poweruptime/poweruptime/commit/d3c7a0b923ace1dfa273dcbf9fe979401291a6d7)), feat:slug improvements
- Add prod infra and versions.env by Dafnik ([13f7bcc](https://github.com/poweruptime/poweruptime/commit/13f7bccfdbcd514cedbba98f0fb9a56a73570158))
- Simplify infra and release process by Dafnik ([7cdbe59](https://github.com/poweruptime/poweruptime/commit/7cdbe59e9b1e231146a14af57bc3e9d914e9359a))

### <!-- 1 -->🐛 Bug Fixes

- Update angular monorepo to v19.1.5 by renovate[bot] ([ba755f1](https://github.com/poweruptime/poweruptime/commit/ba755f137946d8f6ca2780961628a1f67a8f68ce))
- Update angular-cli monorepo to v19.1.6 by renovate[bot] ([69133fc](https://github.com/poweruptime/poweruptime/commit/69133fc67b730d19b5ba2e1fa2f09e57e31688ca))
- Update angularmaterial monorepo to v19.1.3 by renovate[bot] ([a913cee](https://github.com/poweruptime/poweruptime/commit/a913ceecc0c816265f5c9181af96a978aa39cf35))
- Update angularmaterial monorepo to v19.1.4 by renovate[bot] ([e5a4b6c](https://github.com/poweruptime/poweruptime/commit/e5a4b6c7dffe2efda7129ec7635ce3d794c00dc3))
- Update dependency org.apache.httpcomponents.client5:httpclient5 to v5.4.2 by renovate[bot] ([16fa6e2](https://github.com/poweruptime/poweruptime/commit/16fa6e217b2a05e43f05eae3a58a957957767bbc))
- Update react email by renovate[bot] ([0bc0706](https://github.com/poweruptime/poweruptime/commit/0bc07067665966d720f4d9346a1aafcab419ef59))
- Update postgres by renovate[bot] ([6f657a8](https://github.com/poweruptime/poweruptime/commit/6f657a84d8a3d4c49f727b7869dbd7b5b46f4521))
- Update dependency org.springdoc:springdoc-openapi-starter-webmvc-ui to v2.8.5 by renovate[bot] ([48b2e30](https://github.com/poweruptime/poweruptime/commit/48b2e30bdb4ad1e08d19855d6ffbf57feb1e8cea))
- Update dependency ngx-mat-select-search to v8 by renovate[bot] ([63f1706](https://github.com/poweruptime/poweruptime/commit/63f170651c8d3bfb77c9a62801ebba39f57a0cfc))
- Update kotlin dependencies by renovate[bot] ([542e376](https://github.com/poweruptime/poweruptime/commit/542e37657b3db6b2b9e0d6770111928d96190227))
- Update jackson dependencies to v2.18.2 by renovate[bot] ([a4bcd0b](https://github.com/poweruptime/poweruptime/commit/a4bcd0b27d6507be784ec08cf93057e7d808776b))
- Flanky team test by Dafnik ([61a1b58](https://github.com/poweruptime/poweruptime/commit/61a1b580afa3aa9a92034fc4f91017c88e2782f4))
- Update angular monorepo to v19.1.6 by renovate[bot] ([b333cac](https://github.com/poweruptime/poweruptime/commit/b333cac1b28e75cc5903d0086fc6e49bc217314d))
- Update dependency org.liquibase:liquibase-core to v4.31.1 by renovate[bot] ([98e1fd5](https://github.com/poweruptime/poweruptime/commit/98e1fd5db53e5c7ea6636b65f6c75227086d818b))
- Update testcontainers to v1.20.5 by renovate[bot] ([3f12d2c](https://github.com/poweruptime/poweruptime/commit/3f12d2c43e760088e5b4615012b58dee400eb610))
- Update angular-cli monorepo to v19.1.7 by renovate[bot] ([3a7ab6e](https://github.com/poweruptime/poweruptime/commit/3a7ab6e63ac2b3f9d9d0da7f5e2e8bdd3f292e0b))
- Update dependency @ng-matero/extensions to v19.2.0 by renovate[bot] ([2868335](https://github.com/poweruptime/poweruptime/commit/28683359ddaa04bb0061b668a0760061fce6cc40))
- Update angularmaterial monorepo to v19.1.5 by renovate[bot] ([fa5b10c](https://github.com/poweruptime/poweruptime/commit/fa5b10cbbe00273f566694fdfd777f549b6cae79))
- Update angular monorepo to v19.1.7 by renovate[bot] ([f041315](https://github.com/poweruptime/poweruptime/commit/f0413156782fb25a8c9fcc33ec8d68eda38b673f))
- Update angular-cli monorepo to v19.1.8 by renovate[bot] ([d1702c3](https://github.com/poweruptime/poweruptime/commit/d1702c35ba259a2075b0d223428e77b038220ff8))
- Update jackson dependencies to v2.18.3 by renovate[bot] ([6e13962](https://github.com/poweruptime/poweruptime/commit/6e13962ffffe0cdabbb337b4f93881fb54d6324a))
- Update dependency io.gitlab.arturbosch.detekt:detekt-formatting to v1.23.8 by renovate[bot] ([06ad345](https://github.com/poweruptime/poweruptime/commit/06ad345427d16be58fa40afd093e3058dda4c18d))
- Update angular monorepo to v19.2.0 by renovate[bot] ([8432722](https://github.com/poweruptime/poweruptime/commit/8432722f7eed9e80645f9731db38d5e76ee5ce9a))
- Update dependency rxjs to v7.8.2 by renovate[bot] ([ddf7d8d](https://github.com/poweruptime/poweruptime/commit/ddf7d8d2ebf8647592f6b91fe0b4078a14fb8e94))
- Rxjs type issues after update by Dafnik ([3e96a4a](https://github.com/poweruptime/poweruptime/commit/3e96a4a25a63936de2a13c0261659b7a7c948af4))
- Historical uptime calculation by Dafnik ([3a9c704](https://github.com/poweruptime/poweruptime/commit/3a9c7049cc83032e0494ceb5f786517b1165ac93))
- Instance general form submit button by Dafnik ([375fc62](https://github.com/poweruptime/poweruptime/commit/375fc627179a12067ebba5a5982e7e4482acc225))
- File cleanup by Dafnik ([35bf7cb](https://github.com/poweruptime/poweruptime/commit/35bf7cb337c86deec1240c4f0488e62261701004)), fix:monitor search for types
- Update angular monorepo to v19.2.1 by renovate[bot] ([357920b](https://github.com/poweruptime/poweruptime/commit/357920b839e7f52317bbad7a664d515be66c7542))
- Update angular-cli monorepo to v19.2.1 by renovate[bot] ([afc7dfa](https://github.com/poweruptime/poweruptime/commit/afc7dfa9c93cc8a2c3038be78faaf7694b3ea80c))
- Update angularmaterial monorepo to v19.2.2 by renovate[bot] ([64756c4](https://github.com/poweruptime/poweruptime/commit/64756c4b175205a475537a6e10ea64f5fbc1708c))
- Update dependency @std/fmt to v1.0.6 by renovate[bot] ([a091c1a](https://github.com/poweruptime/poweruptime/commit/a091c1afe754a4e6a4d39f003b5050609b51e5c7))
- Update dependency io.hypersistence:hypersistence-utils-hibernate-63 to v3.9.5 by renovate[bot] ([e1496d3](https://github.com/poweruptime/poweruptime/commit/e1496d34a8a47ab86d54248a3253f6e22d9c4cec))
- Update testcontainers to v1.20.6 by renovate[bot] ([ced0496](https://github.com/poweruptime/poweruptime/commit/ced049662a258b0bf3993704ed015423a158a7eb))
- Update dependency @ngx-dropzone/cdk to v19.2.1 by renovate[bot] ([1251ff0](https://github.com/poweruptime/poweruptime/commit/1251ff03c496e25fb606e16def6453eb443d127f))
- Update dependency ngxtension to v4.5.0 by renovate[bot] ([4784405](https://github.com/poweruptime/poweruptime/commit/4784405005b4ba0dd0fb59bc128957cb1f3a619b))
- Update angular-cli monorepo to v19.2.2 by renovate[bot] ([a4a0dde](https://github.com/poweruptime/poweruptime/commit/a4a0ddea929eb482068c18ef204c2bd5bb2e18dd))
- Update angularmaterial monorepo to v19.2.3 by renovate[bot] ([49ec06f](https://github.com/poweruptime/poweruptime/commit/49ec06f7c87642ab7a969e8734465749516c8172))
- Update dependency @ngx-dropzone/material to v19.2.1 by renovate[bot] ([79f9d7e](https://github.com/poweruptime/poweruptime/commit/79f9d7e39b31f07966a55854479935e787173f52))
- Update angular monorepo to v19.2.2 by renovate[bot] ([4e5756c](https://github.com/poweruptime/poweruptime/commit/4e5756cb76af889a11ae196731fd51c31151c515))
- Detekt kotlin version change by Dafnik ([4669d12](https://github.com/poweruptime/poweruptime/commit/4669d1265f60b2ba95684fe343b27c99043627b1))
- Cleanup renovate by Dafnik ([75d2b10](https://github.com/poweruptime/poweruptime/commit/75d2b1047ffbad430ec5868328bc76d56a2c2ef5))

### <!-- 2 -->🚜 Refactor

- Add translations by Dafnik ([498e44c](https://github.com/poweruptime/poweruptime/commit/498e44c55a8266aecb1e6721d3a4a90aa9b0f425))
- Schedule configuration by Dafnik ([59c0271](https://github.com/poweruptime/poweruptime/commit/59c02719775a85e48215d0b0990ca918dd94ea64))
- Web routes by Dafnik ([d60e483](https://github.com/poweruptime/poweruptime/commit/d60e4839326787fa44551115a7728b3e02aa126e))

### <!-- 5 -->🎨 Styling

- Remove unused imports by Dafnik ([064c849](https://github.com/poweruptime/poweruptime/commit/064c849c91bde5e42aae17f90b6c1fb92d5b6702))

### <!-- 6 -->🧪 Testing

- Truncate all by Dafnik ([39f6c1f](https://github.com/poweruptime/poweruptime/commit/39f6c1f793227e9da262f85f51bf31ca23ec5d86))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Do not run web ci for every branch by Dafnik ([cf2099b](https://github.com/poweruptime/poweruptime/commit/cf2099b1dd94523842de7731a9fc0217179fc4f5))
- Remove prNotPending by Dafnik ([db89667](https://github.com/poweruptime/poweruptime/commit/db896678069b01930dd757210530c97438592c27))
- Angular dependency update by Dafnik ([5caf2f2](https://github.com/poweruptime/poweruptime/commit/5caf2f28a5f9ae77d573a2e40c0394704bdaea6c))
- Dependency update by Dafnik ([fdb104a](https://github.com/poweruptime/poweruptime/commit/fdb104aa1c9fc990251d23926b1872b546fedba5))
- Change provideServerRoutes function by Dafnik ([2c822ff](https://github.com/poweruptime/poweruptime/commit/2c822ff8895550e8aee923360d037290f9ee9a2b))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.0.4...0.0.5)

## 0.0.4-beta-1726575462741 - 2025-03-24

### <!-- 0 -->🚀 Features

- Add backend by Dafnik ([fb5ea11](https://github.com/poweruptime/poweruptime/commit/fb5ea119ff19db8d045f19d8d2e185bad9dd24a9))
- Add web by Dafnik ([a846f16](https://github.com/poweruptime/poweruptime/commit/a846f16ace550a7ec5ba8bf1389d223e95fba578))
- Update renovate by Dafnik ([0c673cb](https://github.com/poweruptime/poweruptime/commit/0c673cbcdd01a5aad763ffdd6db5cf9981fbfabf))
- Pnpm workspace by Dafnik ([e7e2769](https://github.com/poweruptime/poweruptime/commit/e7e276936bb883c6d170e673db3d6dae36f36c83))
- Web docker container by Dafnik ([d1175d2](https://github.com/poweruptime/poweruptime/commit/d1175d2547b9b192d3d908eaa49e9d80e8b334f5))
- Add infrastructure by Dafnik ([accafa5](https://github.com/poweruptime/poweruptime/commit/accafa5e8088fdd44124b2dd9e58092098fd2ff1))
- Add version to web by Dafnik ([a36cd40](https://github.com/poweruptime/poweruptime/commit/a36cd40a94df6a58a1547458adf467bb80468b60))
- Infrastructure fixes by Dafnik ([4e69687](https://github.com/poweruptime/poweruptime/commit/4e6968705c800469abe5273c9e8e1e0323b93d67)), refactor:remove ngx-env
- Infrastructure fixes by Dafnik ([d28af30](https://github.com/poweruptime/poweruptime/commit/d28af305a431d237db61530b7da48e5524670370)), feat:load web version from backend, feat:make ntfy host configurable, feat:add web error logging
- Add icons loader by Dafnik ([f0df1f8](https://github.com/poweruptime/poweruptime/commit/f0df1f8f446cbf0273df7fe08d6535f15ac459fa))
- Add new icons loader url function by Dafnik ([3126193](https://github.com/poweruptime/poweruptime/commit/312619397962e1e7fc0f2439a3a7b9f8dc2516cf))
- Remove ntfy and add own push SSE implementation by Dafnik ([01476b8](https://github.com/poweruptime/poweruptime/commit/01476b85707e2721276e8d62db6aeeaf67dc904a))
- Add transloco and form validations by Dafnik ([871abfb](https://github.com/poweruptime/poweruptime/commit/871abfbcb64e9eacd6b0bda20c4b19662dbe9fd7)), feat:add team invites list
- Transloco keys manager by Dafnik ([b0815ed](https://github.com/poweruptime/poweruptime/commit/b0815ed4fea69153f48b731a1db11fbf629d1c9a))
- Add prettier json sort by Dafnik ([ca54f74](https://github.com/poweruptime/poweruptime/commit/ca54f74c99653dbc1cd0a4336bacc05c2b1a3f18))
- Transloco optimize and transloco validate by Dafnik ([8b63328](https://github.com/poweruptime/poweruptime/commit/8b633288b814b74783c7be202309ec74e474603c))
- Transloco, monitor form validation, json sorting by Dafnik ([e5081a6](https://github.com/poweruptime/poweruptime/commit/e5081a60559bfcfdcb92862cf85719db06c3d92a)), feat:file upload
- File upload by Dafnik ([989c5a6](https://github.com/poweruptime/poweruptime/commit/989c5a65f9dfe5dbb081f207a20f2ea9d856fc71))
- File upload by Dafnik ([fc13845](https://github.com/poweruptime/poweruptime/commit/fc13845f64b9a2790a87617ae07494e6f464db97)), revert:push changes
- Add file upload by Dafnik ([e553455](https://github.com/poweruptime/poweruptime/commit/e55345567c4f97d67ec0ec09385a6e357b454ec6))
- MFA by Dafnik ([fe2e413](https://github.com/poweruptime/poweruptime/commit/fe2e41353df8ee4224df1c1f90d6394981857c47))
- Password change login matcher by Dafnik ([f8ac93d](https://github.com/poweruptime/poweruptime/commit/f8ac93d7bf9c97578f3fb9b96cc3e3417cd0ddc1))
- Push improvements, list improvements, delete improvements by Dafnik ([f093758](https://github.com/poweruptime/poweruptime/commit/f093758ade1c36e2dc7cc60f37c83e8f26865223))
- Push improvements, list improvements, delete improvements by Dafnik ([35853af](https://github.com/poweruptime/poweruptime/commit/35853af714d2e9cae93b4f8109440b9e736f5607))
- Monitor form layout improvements by Dafnik ([c364e7f](https://github.com/poweruptime/poweruptime/commit/c364e7f928319559c06686360aeddf901dc60f60))
- Add email to, cc and bcc list, smtps and ignore tls error by Dafnik ([12498bf](https://github.com/poweruptime/poweruptime/commit/12498bf6292c96ea2a9a5c7335412484397c62dc)), refactor:split checker and sender data tables
- Add email to, cc and bcc list by Dafnik ([dbc41d2](https://github.com/poweruptime/poweruptime/commit/dbc41d2b07fae094303239ad01a0549a5931d794))
- Translations by Dafnik ([9824fa8](https://github.com/poweruptime/poweruptime/commit/9824fa8f0fb0d47c077d8135c48395ec40b24064)), feat:add alert, refactor:monitor search
- Translations by Dafnik ([68ec691](https://github.com/poweruptime/poweruptime/commit/68ec6918a86e6fa48b78634289d7265816b0c281)), refactor:monitor search, fix:heatmap colors, fix:home dashboard personal route
- Ping timeline infinite loading by Dafnik ([a51ddd5](https://github.com/poweruptime/poweruptime/commit/a51ddd538249380dd6f1f3a2e4ec60c0e9de2246)), feat:dashboard monitor filters
- Ping chart, uptime timeline pagination by Dafnik ([6ae683f](https://github.com/poweruptime/poweruptime/commit/6ae683f96e781ab50fae3afe67d974d004e23f16))
- Ping chart filters by Dafnik ([a78ef6c](https://github.com/poweruptime/poweruptime/commit/a78ef6c40b1cab565c7bc90e1e075b6bb09bccef))
- Query param changes by Dafnik ([d13b459](https://github.com/poweruptime/poweruptime/commit/d13b459c2afb055ae47f0fc962c59cb56ab998dc))
- Add link to ping list by Dafnik ([dad1e5f](https://github.com/poweruptime/poweruptime/commit/dad1e5f252f1eec6a35ebe681618120497c86e6f)), fix:backend file cleanup
- Add link to ping list by Dafnik ([a5a637b](https://github.com/poweruptime/poweruptime/commit/a5a637b032819c683e3a493b7f906785f902e638)), fix:backend file cleanup
- Domain names by Dafnik ([d3c7a0b](https://github.com/poweruptime/poweruptime/commit/d3c7a0b923ace1dfa273dcbf9fe979401291a6d7)), feat:slug improvements
- Add prod infra and versions.env by Dafnik ([13f7bcc](https://github.com/poweruptime/poweruptime/commit/13f7bccfdbcd514cedbba98f0fb9a56a73570158))
- Simplify infra and release process by Dafnik ([7cdbe59](https://github.com/poweruptime/poweruptime/commit/7cdbe59e9b1e231146a14af57bc3e9d914e9359a))

### <!-- 1 -->🐛 Bug Fixes

- Update react email by renovate[bot] ([d874858](https://github.com/poweruptime/poweruptime/commit/d8748581751bab595001a218ea086d581769ae4c))
- Remove gradle.property by Dafnik ([b9d744f](https://github.com/poweruptime/poweruptime/commit/b9d744f40dbbaa9d661f43d27f53838f4a2ac0ca))
- Web access to json endpoint error by Dafnik ([3fa1814](https://github.com/poweruptime/poweruptime/commit/3fa1814489d4ff460cc8d30cfbd953c2fa4d3ca4))
- Try to fix ssr api endpoint by Dafnik ([052b7bb](https://github.com/poweruptime/poweruptime/commit/052b7bbb6ce38b3f6a518d03ec12179596e33449))
- Try to fix ssr api endpoint by Dafnik ([d1d18f3](https://github.com/poweruptime/poweruptime/commit/d1d18f34447336b7d73a43f10dd4cdd82e2aad5c))
- Update angular monorepo to v19.1.5 by renovate[bot] ([ba755f1](https://github.com/poweruptime/poweruptime/commit/ba755f137946d8f6ca2780961628a1f67a8f68ce))
- Update angular-cli monorepo to v19.1.6 by renovate[bot] ([69133fc](https://github.com/poweruptime/poweruptime/commit/69133fc67b730d19b5ba2e1fa2f09e57e31688ca))
- Update angularmaterial monorepo to v19.1.3 by renovate[bot] ([a913cee](https://github.com/poweruptime/poweruptime/commit/a913ceecc0c816265f5c9181af96a978aa39cf35))
- Update angularmaterial monorepo to v19.1.4 by renovate[bot] ([e5a4b6c](https://github.com/poweruptime/poweruptime/commit/e5a4b6c7dffe2efda7129ec7635ce3d794c00dc3))
- Update dependency org.apache.httpcomponents.client5:httpclient5 to v5.4.2 by renovate[bot] ([16fa6e2](https://github.com/poweruptime/poweruptime/commit/16fa6e217b2a05e43f05eae3a58a957957767bbc))
- Update react email by renovate[bot] ([0bc0706](https://github.com/poweruptime/poweruptime/commit/0bc07067665966d720f4d9346a1aafcab419ef59))
- Update postgres by renovate[bot] ([6f657a8](https://github.com/poweruptime/poweruptime/commit/6f657a84d8a3d4c49f727b7869dbd7b5b46f4521))
- Update dependency org.springdoc:springdoc-openapi-starter-webmvc-ui to v2.8.5 by renovate[bot] ([48b2e30](https://github.com/poweruptime/poweruptime/commit/48b2e30bdb4ad1e08d19855d6ffbf57feb1e8cea))
- Update dependency ngx-mat-select-search to v8 by renovate[bot] ([63f1706](https://github.com/poweruptime/poweruptime/commit/63f170651c8d3bfb77c9a62801ebba39f57a0cfc))
- Update kotlin dependencies by renovate[bot] ([542e376](https://github.com/poweruptime/poweruptime/commit/542e37657b3db6b2b9e0d6770111928d96190227))
- Update jackson dependencies to v2.18.2 by renovate[bot] ([a4bcd0b](https://github.com/poweruptime/poweruptime/commit/a4bcd0b27d6507be784ec08cf93057e7d808776b))
- Flanky team test by Dafnik ([61a1b58](https://github.com/poweruptime/poweruptime/commit/61a1b580afa3aa9a92034fc4f91017c88e2782f4))
- Update angular monorepo to v19.1.6 by renovate[bot] ([b333cac](https://github.com/poweruptime/poweruptime/commit/b333cac1b28e75cc5903d0086fc6e49bc217314d))
- Update dependency org.liquibase:liquibase-core to v4.31.1 by renovate[bot] ([98e1fd5](https://github.com/poweruptime/poweruptime/commit/98e1fd5db53e5c7ea6636b65f6c75227086d818b))
- Update testcontainers to v1.20.5 by renovate[bot] ([3f12d2c](https://github.com/poweruptime/poweruptime/commit/3f12d2c43e760088e5b4615012b58dee400eb610))
- Update angular-cli monorepo to v19.1.7 by renovate[bot] ([3a7ab6e](https://github.com/poweruptime/poweruptime/commit/3a7ab6e63ac2b3f9d9d0da7f5e2e8bdd3f292e0b))
- Update dependency @ng-matero/extensions to v19.2.0 by renovate[bot] ([2868335](https://github.com/poweruptime/poweruptime/commit/28683359ddaa04bb0061b668a0760061fce6cc40))
- Update angularmaterial monorepo to v19.1.5 by renovate[bot] ([fa5b10c](https://github.com/poweruptime/poweruptime/commit/fa5b10cbbe00273f566694fdfd777f549b6cae79))
- Update angular monorepo to v19.1.7 by renovate[bot] ([f041315](https://github.com/poweruptime/poweruptime/commit/f0413156782fb25a8c9fcc33ec8d68eda38b673f))
- Update angular-cli monorepo to v19.1.8 by renovate[bot] ([d1702c3](https://github.com/poweruptime/poweruptime/commit/d1702c35ba259a2075b0d223428e77b038220ff8))
- Update jackson dependencies to v2.18.3 by renovate[bot] ([6e13962](https://github.com/poweruptime/poweruptime/commit/6e13962ffffe0cdabbb337b4f93881fb54d6324a))
- Update dependency io.gitlab.arturbosch.detekt:detekt-formatting to v1.23.8 by renovate[bot] ([06ad345](https://github.com/poweruptime/poweruptime/commit/06ad345427d16be58fa40afd093e3058dda4c18d))
- Update angular monorepo to v19.2.0 by renovate[bot] ([8432722](https://github.com/poweruptime/poweruptime/commit/8432722f7eed9e80645f9731db38d5e76ee5ce9a))
- Update dependency rxjs to v7.8.2 by renovate[bot] ([ddf7d8d](https://github.com/poweruptime/poweruptime/commit/ddf7d8d2ebf8647592f6b91fe0b4078a14fb8e94))
- Rxjs type issues after update by Dafnik ([3e96a4a](https://github.com/poweruptime/poweruptime/commit/3e96a4a25a63936de2a13c0261659b7a7c948af4))
- Historical uptime calculation by Dafnik ([3a9c704](https://github.com/poweruptime/poweruptime/commit/3a9c7049cc83032e0494ceb5f786517b1165ac93))
- Instance general form submit button by Dafnik ([375fc62](https://github.com/poweruptime/poweruptime/commit/375fc627179a12067ebba5a5982e7e4482acc225))
- File cleanup by Dafnik ([35bf7cb](https://github.com/poweruptime/poweruptime/commit/35bf7cb337c86deec1240c4f0488e62261701004)), fix:monitor search for types
- Update angular monorepo to v19.2.1 by renovate[bot] ([357920b](https://github.com/poweruptime/poweruptime/commit/357920b839e7f52317bbad7a664d515be66c7542))
- Update angular-cli monorepo to v19.2.1 by renovate[bot] ([afc7dfa](https://github.com/poweruptime/poweruptime/commit/afc7dfa9c93cc8a2c3038be78faaf7694b3ea80c))
- Update angularmaterial monorepo to v19.2.2 by renovate[bot] ([64756c4](https://github.com/poweruptime/poweruptime/commit/64756c4b175205a475537a6e10ea64f5fbc1708c))
- Update dependency @std/fmt to v1.0.6 by renovate[bot] ([a091c1a](https://github.com/poweruptime/poweruptime/commit/a091c1afe754a4e6a4d39f003b5050609b51e5c7))
- Update dependency io.hypersistence:hypersistence-utils-hibernate-63 to v3.9.5 by renovate[bot] ([e1496d3](https://github.com/poweruptime/poweruptime/commit/e1496d34a8a47ab86d54248a3253f6e22d9c4cec))
- Update testcontainers to v1.20.6 by renovate[bot] ([ced0496](https://github.com/poweruptime/poweruptime/commit/ced049662a258b0bf3993704ed015423a158a7eb))
- Update dependency @ngx-dropzone/cdk to v19.2.1 by renovate[bot] ([1251ff0](https://github.com/poweruptime/poweruptime/commit/1251ff03c496e25fb606e16def6453eb443d127f))
- Update dependency ngxtension to v4.5.0 by renovate[bot] ([4784405](https://github.com/poweruptime/poweruptime/commit/4784405005b4ba0dd0fb59bc128957cb1f3a619b))
- Update angular-cli monorepo to v19.2.2 by renovate[bot] ([a4a0dde](https://github.com/poweruptime/poweruptime/commit/a4a0ddea929eb482068c18ef204c2bd5bb2e18dd))
- Update angularmaterial monorepo to v19.2.3 by renovate[bot] ([49ec06f](https://github.com/poweruptime/poweruptime/commit/49ec06f7c87642ab7a969e8734465749516c8172))
- Update dependency @ngx-dropzone/material to v19.2.1 by renovate[bot] ([79f9d7e](https://github.com/poweruptime/poweruptime/commit/79f9d7e39b31f07966a55854479935e787173f52))
- Update angular monorepo to v19.2.2 by renovate[bot] ([4e5756c](https://github.com/poweruptime/poweruptime/commit/4e5756cb76af889a11ae196731fd51c31151c515))
- Detekt kotlin version change by Dafnik ([4669d12](https://github.com/poweruptime/poweruptime/commit/4669d1265f60b2ba95684fe343b27c99043627b1))
- Cleanup renovate by Dafnik ([75d2b10](https://github.com/poweruptime/poweruptime/commit/75d2b1047ffbad430ec5868328bc76d56a2c2ef5))

### <!-- 2 -->🚜 Refactor

- Environment variables by Dafnik ([1c6f437](https://github.com/poweruptime/poweruptime/commit/1c6f437ae52966a57e2cbbce6ee8c6aff01dff46))
- Add translations by Dafnik ([498e44c](https://github.com/poweruptime/poweruptime/commit/498e44c55a8266aecb1e6721d3a4a90aa9b0f425))
- Schedule configuration by Dafnik ([59c0271](https://github.com/poweruptime/poweruptime/commit/59c02719775a85e48215d0b0990ca918dd94ea64))
- Web routes by Dafnik ([d60e483](https://github.com/poweruptime/poweruptime/commit/d60e4839326787fa44551115a7728b3e02aa126e))

### <!-- 5 -->🎨 Styling

- Format repository with prettier by Dafnik ([f9c4019](https://github.com/poweruptime/poweruptime/commit/f9c4019f9b8dd62df6a6530efc563aa6ff690b68))
- Format file by Dafnik ([289e8bc](https://github.com/poweruptime/poweruptime/commit/289e8bc06d171245f5f90520a682d54f091fd231))
- Remove unused imports by Dafnik ([064c849](https://github.com/poweruptime/poweruptime/commit/064c849c91bde5e42aae17f90b6c1fb92d5b6702))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Fix by Dafnik ([c860393](https://github.com/poweruptime/poweruptime/commit/c8603930110717bee9460dbc030cef1a1960e9cc))
- Fix pnpm workspace path by Dafnik ([9e45fd6](https://github.com/poweruptime/poweruptime/commit/9e45fd691dfb85560c098b5d84a420655b792577))
- Fix containter name by Dafnik ([c98ef72](https://github.com/poweruptime/poweruptime/commit/c98ef72afe73b5a451062d66f220bfb04f901ec4))
- Do not run web ci for every branch by Dafnik ([cf2099b](https://github.com/poweruptime/poweruptime/commit/cf2099b1dd94523842de7731a9fc0217179fc4f5))
- Remove prNotPending by Dafnik ([db89667](https://github.com/poweruptime/poweruptime/commit/db896678069b01930dd757210530c97438592c27))
- Angular dependency update by Dafnik ([5caf2f2](https://github.com/poweruptime/poweruptime/commit/5caf2f28a5f9ae77d573a2e40c0394704bdaea6c))
- Dependency update by Dafnik ([fdb104a](https://github.com/poweruptime/poweruptime/commit/fdb104aa1c9fc990251d23926b1872b546fedba5))
- Change provideServerRoutes function by Dafnik ([2c822ff](https://github.com/poweruptime/poweruptime/commit/2c822ff8895550e8aee923360d037290f9ee9a2b))

## 0.0.4 - 2025-02-04

### <!-- 1 -->🐛 Bug Fixes

- Try to fix ssr api endpoint by Dafnik ([d1d18f3](https://github.com/poweruptime/poweruptime/commit/d1d18f34447336b7d73a43f10dd4cdd82e2aad5c))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.0.3...0.0.4)

## 0.0.3 - 2025-02-04

### <!-- 1 -->🐛 Bug Fixes

- Try to fix ssr api endpoint by Dafnik ([052b7bb](https://github.com/poweruptime/poweruptime/commit/052b7bbb6ce38b3f6a518d03ec12179596e33449))

[**Full Changelog**](https://github.com/poweruptime/poweruptime/compare/0.0.2...0.0.3)

## 0.0.2 - 2025-02-04

### <!-- 0 -->🚀 Features

- Add backend by Dafnik ([fb5ea11](https://github.com/poweruptime/poweruptime/commit/fb5ea119ff19db8d045f19d8d2e185bad9dd24a9))
- Add web by Dafnik ([a846f16](https://github.com/poweruptime/poweruptime/commit/a846f16ace550a7ec5ba8bf1389d223e95fba578))
- Update renovate by Dafnik ([0c673cb](https://github.com/poweruptime/poweruptime/commit/0c673cbcdd01a5aad763ffdd6db5cf9981fbfabf))
- Pnpm workspace by Dafnik ([e7e2769](https://github.com/poweruptime/poweruptime/commit/e7e276936bb883c6d170e673db3d6dae36f36c83))
- Web docker container by Dafnik ([d1175d2](https://github.com/poweruptime/poweruptime/commit/d1175d2547b9b192d3d908eaa49e9d80e8b334f5))
- Add infrastructure by Dafnik ([accafa5](https://github.com/poweruptime/poweruptime/commit/accafa5e8088fdd44124b2dd9e58092098fd2ff1))
- Add version to web by Dafnik ([a36cd40](https://github.com/poweruptime/poweruptime/commit/a36cd40a94df6a58a1547458adf467bb80468b60))
- Infrastructure fixes by Dafnik ([4e69687](https://github.com/poweruptime/poweruptime/commit/4e6968705c800469abe5273c9e8e1e0323b93d67)), refactor:remove ngx-env
- Infrastructure fixes by Dafnik ([d28af30](https://github.com/poweruptime/poweruptime/commit/d28af305a431d237db61530b7da48e5524670370)), feat:load web version from backend, feat:make ntfy host configurable, feat:add web error logging

### <!-- 1 -->🐛 Bug Fixes

- Update react email by renovate[bot] ([d874858](https://github.com/poweruptime/poweruptime/commit/d8748581751bab595001a218ea086d581769ae4c))
- Remove gradle.property by Dafnik ([b9d744f](https://github.com/poweruptime/poweruptime/commit/b9d744f40dbbaa9d661f43d27f53838f4a2ac0ca))
- Web access to json endpoint error by Dafnik ([3fa1814](https://github.com/poweruptime/poweruptime/commit/3fa1814489d4ff460cc8d30cfbd953c2fa4d3ca4))

### <!-- 2 -->🚜 Refactor

- Environment variables by Dafnik ([1c6f437](https://github.com/poweruptime/poweruptime/commit/1c6f437ae52966a57e2cbbce6ee8c6aff01dff46))

### <!-- 5 -->🎨 Styling

- Format repository with prettier by Dafnik ([f9c4019](https://github.com/poweruptime/poweruptime/commit/f9c4019f9b8dd62df6a6530efc563aa6ff690b68))
- Format file by Dafnik ([289e8bc](https://github.com/poweruptime/poweruptime/commit/289e8bc06d171245f5f90520a682d54f091fd231))

### <!-- 7 -->⚙️ Miscellaneous Tasks

- Fix by Dafnik ([c860393](https://github.com/poweruptime/poweruptime/commit/c8603930110717bee9460dbc030cef1a1960e9cc))
- Fix pnpm workspace path by Dafnik ([9e45fd6](https://github.com/poweruptime/poweruptime/commit/9e45fd691dfb85560c098b5d84a420655b792577))
- Fix containter name by Dafnik ([c98ef72](https://github.com/poweruptime/poweruptime/commit/c98ef72afe73b5a451062d66f220bfb04f901ec4))
