# poweruptime/docker-compose

Docker Compose configuration for running [poweruptime](https://github.com/poweruptime/poweruptime).

## Table of contents

1. [How to Install](#how-to-install)
2. [Commands](#commands)
3. [Upgrading PostgreSQL](#upgrading-postgresql)
4. [OAuth2 Guide](#oauth2-guide)
5. [Environment variables](#environment-variables)
6. [API tokens](#api-tokens)
7. [Other stuff](#good-to-know)

## How to install

1. Clone the [docker-compose repository](https://github.com/poweruptime/docker-compose).
   ```shell
   git clone https://github.com/poweruptime/docker-compose.git poweruptime && cd ./poweruptime && chmod +x ./pu
   ```
2. **(Optional)** Checkout specific version (or just stay on main, which is the latest release)
   ```shell
   git checkout X.X.X
   ```
   ```shell
   git checkout beta
   ```

For production, make sure TCP ports 80 and 443 and UDP port 443 are free on the host. Allow inbound traffic on these ports and forward them to Traefik if you use NAT. HTTP/3 requires UDP port 443.

### Automatic

3. Setup
   ```shell
   ./pu setup
   ```
   You can also start the stack

### Manual

3. Copy `.env.example` to `.env`
   ```shell
   cp .env.example .env
   ```
4. Fill out the necessary .env variables.

   ```shell
   nano .env
   ```

   ```shell
   vim .env
   ```

   Generate secrets for `DATABASE_PASSWORD` and `POSTGRES_PASSWORD` with the `openssl` command:

   ```shell
   openssl rand -base64 64 | tr -dc A-Za-z0-9 | head -c 60 ; echo
   ```

   > [!NOTE]  
   > The `DATABASE_PASSWORD` is also used for encrypting your database backups.

5. Start the stack
   ```shell
   ./pu start
   ```

### Commands

#### Start the stack

```shell
./pu start
```

#### Stop the stack

```shell
./pu stop
```

#### Update the stack

```shell
./pu update
```

> [!IMPORTANT]
> If an update requires a new PostgreSQL major version, `./pu update` aborts without changing anything.
> `./pu start` also refuses to start while the old database volume exists and the new one has not been created yet.
> It only checks that the new volume exists, not that the restore succeeded.
> Follow [Upgrading PostgreSQL](#upgrading-postgresql) instead.

## Upgrading PostgreSQL

The data of a PostgreSQL database can't be reused by a newer major version (e.g. 17 -> 18).
The database has to be backed up with the old version and restored into a new, empty database with the new version.
The new version uses a new Docker volume, so the old data stays untouched and you can roll back at any time.

| PostgreSQL | Docker volume                             |
| ---------- | ----------------------------------------- |
| 17         | `poweruptime-prod_poweruptime-db-data`    |
| 18         | `poweruptime-prod_poweruptime-db-data-18` |

Run all commands in your poweruptime directory. The stack must still be running the old version.

1. Stop the backend and web (keeps the database running), so no data changes after the backup.
   ```shell
   docker stop poweruptime-web poweruptime-backend
   ```
2. Back up the database and verify the backup. Note the file name printed by `./pu backup`.
   ```shell
   ./pu backup
   ./pu backup-verify backup/poweruptime-db/<timestamp>.sql.gpg
   ```
   > [!TIP]
   > Copy the backup file somewhere off the server as well.
3. Stop the stack.
   ```shell
   ./pu stop
   ```
4. Check out the new version.
   ```shell
   git pull
   ```
   ```shell
   git fetch --tags && git checkout X.X.X
   ```
5. Start **only** the database. This creates a new, empty database with the new PostgreSQL version.
   ```shell
   docker compose -f _base.yml -f prod.yml --env-file versions.env --env-file .env up -d --wait poweruptime-db
   ```
   > [!WARNING]
   > Don't start the whole stack yet. The backend would create an empty schema and the restore would fail.
6. Check that the new version is running.
   ```shell
   docker exec poweruptime-db postgres --version
   ```
7. Restore the backup into the new database.
   ```shell
   ./pu backup-import backup/poweruptime-db/<timestamp>.sql.gpg
   ```
   > [!CAUTION]
   > Only continue once the import prints `Import finished`. If it fails, it rolls back completely and the new database stays empty. Fix the cause (or [roll back](#rollback)) before starting the stack.
8. Start the stack.
   ```shell
   ./pu start
   ```
9. Check that everything works and your data is there. Once you are sure, you can remove the old volume:
   ```shell
   docker volume rm poweruptime-prod_poweruptime-db-data
   ```

### Rollback

As long as the old volume exists, you can go back to the previous version. Data written after the upgrade is lost.

```shell
./pu stop
git checkout <previous version>
./pu start
```

## OAuth2 Guide

Enabling OAuth2 lets any user registered with your Identity Provider (IdP) log in (or create an account) on your poweruptime instance.

Accounts are matched by E-Mail address: if an OAuth2 user’s E-Mail matches an existing account, they simply log into that account.

1. User Uniqueness
   - Identification is by E-Mail address only.
   - No duplicate accounts: the same E-Mail always maps to one user.

2. Feature Parity

   Users who sign up or log in via OAuth2 have exactly the same capabilities as those who register via the dashboard:
   - Deactivate/reactivate accounts
   - Set up MFA
     - OAuth2 login skips MFA,
     - but MFA still applies when logging in with E-Mail & password
   - Reset password
   - Change password (the initial password for an user registered/created via OAuth2 user is randomly generated behind the scenes)
   - Join teams
   - Be granted admin rights

3. Limitations
   - With OAuth2 is enabled, users cannot change their E-Mail address (this restriction applies instance-wide to all users).

All other user-management operations work exactly the same, regardless of how the account was created.

### Google

Take a look at what [environment variables need to be set](#google-1) and checkout [Google's OAuth2 docs](https://developers.google.com/identity/protocols/oauth2).

Authorization callback URL: `https://<POWERUPTIME_HOST>/api/login/oauth2/code/google`

### GitHub

Take a look at what [environment variables need to be set](#github-1) and checkout [GitHub's OAuth2 docs](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps).

Authorization callback URL: `https://<POWERUPTIME_HOST>/api/login/oauth2/code/github`

### Keycloak (or any other OAuth2 Provider)

Take a look at what [environment variables need to be set](#keycloak-or-any-other-oauth2-provider-1) and checkout [Keycloak's OAuth2 docs](https://www.keycloak.org/docs/latest/server_admin/index.html).

Authorization callback URL: `https://<POWERUPTIME_HOST>/api/login/oauth2/code/keycloak`

**Please note that you have to fill in all variables without a default value.**

## Environment variables

### General

| Name               | Description                                                                                                                                                                       | Default value | Required |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | -------- |
| `POWERUPTIME_HOST` | Host / Domain of the poweruptime instance.                                                                                                                                        |               | x        |
| `DOMAIN_NAMES`     | A list of domain names allowed for the status pages. Examples: ``DOMAIN_NAMES="Host(`status.abc.xyz`)"``, ``DOMAIN_NAMES="Host(`status1.abc.xyz`) \|\| Host(`status2.abc.xzy`)"`` |               |          |

### Database

| Name                | Description                                           | Default value    | Required |
| ------------------- | ----------------------------------------------------- | ---------------- | -------- |
| `DATABASE_HOST`     | Hostname or IP address of the database server.        | `poweruptime-db` | x        |
| `DATABASE_PORT`     | Port number used to connect to the database server.   | `5432`           | x        |
| `DATABASE_NAME`     | Name of the database to be used by the poweruptime.   | `poweruptime`    | x        |
| `DATABASE_USERNAME` | Username for authenticating with the database server. | `poweruptime`    | x        |
| `DATABASE_PASSWORD` | Password for authenticating with the database server. |                  | x        |

### RabbitMQ

Compose sets the broker hostname to `poweruptime-rabbitmq` so RabbitMQ reuses the same
node name and data directory when the container is recreated. Set `RABBIT_NODE_HOSTNAME`
in `.env` to override it. The backend still connects through `RABBIT_HOST`.

**Before upgrading an existing broker**, run `docker exec poweruptime-rabbitmq hostname`
and set `RABBIT_NODE_HOSTNAME` to that output in `.env` before recreating the container.
Keep this value for future upgrades. Changing the hostname makes RabbitMQ use a different
directory in the same volume, leaving existing queues and messages unavailable.

| Name              | Description                                           | Default value          | Required |
| ----------------- | ----------------------------------------------------- | ---------------------- | -------- |
| `RABBIT_HOST`     | Hostname or IP address of the RabbitMQ server.        | `poweruptime-rabbitmq` | x        |
| `RABBIT_PORT`     | Port number used to connect to the RabbitMQ server.   | `5672`                 | x        |
| `RABBIT_USERNAME` | Username for authenticating with the RabbitMQ server. | `poweruptime`          | x        |
| `RABBIT_PASSWORD` | Password for authenticating with the RabbitMQ server. |                        | x        |

### Mailing

These configuration values only effect the System E-Mail service.

| Name                     | Description                                                                   | Default value   | Required |
| ------------------------ | ----------------------------------------------------------------------------- | --------------- | -------- |
| `MAIL_ENABLED`           | Whether email functionality is enabled.                                       | `true`          | x        |
| `MAIL_HOST`              | Hostname or IP address of the mail server.                                    |                 | x        |
| `MAIL_PORT`              | Port number used to connect to the mail server.                               | `587`           | x        |
| `MAIL_USERNAME`          | Username for authenticating with the mail server.                             |                 | x        |
| `MAIL_PASSWORD`          | Password for authenticating with the mail server.                             |                 | x        |
| `MAIL_SECURITY`          | The type of security to use for email communication. (`NONE_STARTTLS`, `TLS`) | `NONE_STARTTLS` | x        |
| `MAIL_IGNORE_TLS_ERRORS` | Whether to ignore TLS errors when connecting to the mail server.              | `false`         | x        |

### OAuth2

#### Google

| Name                          | Description                                                    | Default value                                     | Required |
| ----------------------------- | -------------------------------------------------------------- | ------------------------------------------------- | -------- |
| `OAUTH2_GOOGLE_CLIENT_ID`     | Your Google OAuth2 Client ID from the Google Cloud Console     |                                                   |          |
| `OAUTH2_GOOGLE_CLIENT_SECRET` | Your Google OAuth2 Client Secret                               |                                                   |          |
| `OAUTH2_GOOGLE_REDIRECT_URI`  | Callback URI registered in Google (where Google will redirect) | `{POWERUPTIME_HOST}/api/login/oauth2/code/google` |          |

#### GitHub

| Name                          | Description                                                                                           | Default value                                     | Required |
| ----------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------- | -------- |
| `OAUTH2_GITHUB_CLIENT_ID`     | Your GitHub OAuth2 Client ID from [GitHub Developer Settings](https://github.com/settings/developers) |                                                   |          |
| `OAUTH2_GITHUB_CLIENT_SECRET` | Your GitHub OAuth2 Client Secret                                                                      |                                                   |          |
| `OAUTH2_GITHUB_REDIRECT_URI`  | Callback URI registered in GitHub (where GitHub will redirect)                                        | `{POWERUPTIME_HOST}/api/login/oauth2/code/github` |          |

#### Keycloak (or any other OAuth2 Provider)

| Name                                      | Description                                                                                                                                                   | Default value                                       | Required |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------- |
| `OAUTH2_KEYCLOAK_CLIENT_ID`               | Your Keycloak Client ID (as configured in the realm’s Clients)                                                                                                |                                                     |          |
| `OAUTH2_KEYCLOAK_CLIENT_SECRET`           | Your Keycloak Client secret                                                                                                                                   |                                                     |          |
| `OAUTH2_KEYCLOAK_REDIRECT_URI`            | The callback URI you registered in Keycloak for this application                                                                                              | `{POWERUPTIME_HOST}/api/login/oauth2/code/keycloak` |          |
| `OAUTH2_KEYCLOAK_AUTHORIZATION_URI`       | Used by your application to initiate the OAuth 2.0/OpenID Connect authorization code flow (e.g. `https://<host>/realms/<realm>/protocol/openid-connect/auth`) |                                                     |          |
| `OAUTH2_KEYCLOAK_ISSUER_URI`              | The issuer URI of your Keycloak realm (e.g. `https://<host>/realms/<realm>`)                                                                                  |                                                     |          |
| `OAUTH2_KEYCLOAK_JWK_SET_URI`             | The URL where Keycloak publishes its JSON Web Key Set (e.g. `https://<host>/realms/<realms>/protocol/openid-connect/certs`)                                   |                                                     |          |
| `OAUTH2_KEYCLOAK_TOKEN_URI`               | The endpoint in Keycloak’s OAuth 2.0 token service (e.g. `https://<host>/realms/<realm>/protocol/openid-connect/token`)                                       |                                                     |          |
| `OAUTH2_KEYCLOAK_USER_INFO_URI`           | The OpenID Connect UserInfo endpoint URL (e.g. `https://<host>/realms/<realm>/protocol/openid-connect/userinfo`)                                              |                                                     |          |
| `OAUTH2_KEYCLOAK_USER_NAME_ATTRIBUTE_URI` | The JWT claim or UserInfo field to treat as the principal’s username in your application                                                                      | `sub`                                               |          |

### Rate Limiting

| Name                             | Description                                                         | Default value | Required |
| -------------------------------- | ------------------------------------------------------------------- | ------------- | -------- |
| `RATE_LIMIT_ENABLED`             | Whether rate limiting is enabled.                                   | `true`        | x        |
| `RATE_LIMIT_DURATION_IN_SECONDS` | Duration, in seconds, of the rate limiting window.                  | `240`         | x        |
| `RATE_LIMIT_TRIES`               | Maximum number of requests allowed within the rate limiting window. | `40`          | x        |

### Performance

| Name                              | Description                                                                                   | Default value | Required |
| --------------------------------- | --------------------------------------------------------------------------------------------- | ------------- | -------- |
| `APPRISE_WORKER_COUNT`            | Number of parallel worker processes Apprise will spawn to deliver notifications concurrently. | `-2`          | x        |
| `RABBIT_LISTENER_CONCURRENCY`     | Number of concurrent RabbitMQ listener instances.                                             | `16`          | x        |
| `RABBIT_LISTENER_MAX_CONCURRENCY` | Upper limit of the concurrent RabbitMQ listener instances.                                    | `16`          | x        |

### Development

| Name                         | Description                                                       | Default value | Required |
| ---------------------------- | ----------------------------------------------------------------- | ------------- | -------- |
| `PUSH_ENABLED`               | Whether push notifications are enabled.                           | `true`        | x        |
| `TEMP_NOTIFICATIONS_ENABLED` | Whether temporary notifications are enabled for testing purposes. | `false`       | x        |
| `SWAGGER_ENABLED`            | Whether the Swagger/OpenAPI documentation interface is enabled.   | `false`       | x        |
| `LOG_LEVEL`                  | Log Level of application                                          | `ERROR`       | x        |

## API tokens

Scripts and pipelines can use the API with a token from your profile or from the team settings. Only team admins can create tokens. A token works for one team and only for the permissions you select. It stops working when its owner is deactivated or is no longer an admin of the team.

By default, only system admins can create tokens. To allow it for all users, turn on "Allow users to create API tokens" in the instance settings. Turning it off again keeps existing tokens working.

> [!NOTE]
> A token with `monitor:write` can also create tags and change the color of existing ones, because tags are saved together with a monitor. A new color applies to all monitors of the team that use the tag.

### Call the API with purl

`purl` is a small script for servers and CI. It only needs `curl` and a POSIX shell, so it also runs on Alpine.

1. Install it. Replace `main` with a release tag to stay on that version.
   ```shell
   sudo curl -fsSL https://raw.githubusercontent.com/poweruptime/poweruptime/main/purl -o /usr/local/bin/purl
   sudo chmod +x /usr/local/bin/purl
   ```
2. Set the address of your instance and the token. In CI, store the token as a secret.
   ```shell
   export POWERUPTIME_URL=https://<POWERUPTIME_HOST>
   export POWERUPTIME_TOKEN=pu_...
   ```
3. Call an endpoint. `purl` adds `/api/v1` to the path.
   ```shell
   purl GET /monitor
   ```

`purl` prints the JSON response to stdout and errors to stderr. It exits with `1` if the API answers with an error, `2` for wrong usage and `3` if the server can't be reached. Run `purl --help` for all options.

`purl` ignores `~/.curlrc`. Use the environment variables of curl instead, for example `https_proxy` for a proxy or `CURL_CA_BUNDLE` for your own certificate authority.

This example puts a monitor into maintenance while a deployment runs. The token needs `maintenance:write`. The example uses `jq` to read the ID:

```shell
ID=$(purl POST /maintenance -d '{
  "title": "Deployment",
  "monitorIds": ["<MONITOR_ID>"],
  "startNow": true,
  "timeZone": "UTC",
  "visibility": "INTERNAL",
  "alertBehavior": "SUPPRESS"
}' | jq -er .id)

# deploy

purl POST "/maintenance/$ID/finish"
```

You don't have to send a `teamId`, because a token always uses its own team.

#### GitHub Actions

This workflow does the same for a deployment with GitHub Actions. Add the address of your instance as the repository variable `POWERUPTIME_URL` and the token as the repository secret `POWERUPTIME_TOKEN`. `jq` is already installed on the runners of GitHub.

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    env:
      POWERUPTIME_URL: ${{ vars.POWERUPTIME_URL }}
    steps:
      - name: Install purl
        run: |
          sudo curl -fsSL https://raw.githubusercontent.com/poweruptime/poweruptime/main/purl -o /usr/local/bin/purl
          sudo chmod +x /usr/local/bin/purl

      - name: Start maintenance
        id: maintenance
        env:
          POWERUPTIME_TOKEN: ${{ secrets.POWERUPTIME_TOKEN }}
        run: |
          ID=$(purl POST /maintenance -d '{
            "title": "Deployment",
            "monitorIds": ["<MONITOR_ID>"],
            "startNow": true,
            "timeZone": "UTC",
            "visibility": "INTERNAL",
            "alertBehavior": "SUPPRESS"
          }' | jq -er .id)
          echo "id=$ID" >> "$GITHUB_OUTPUT"

      - name: Deploy
        run: echo "Replace this with your deployment"

      - name: Finish maintenance
        if: always() && steps.maintenance.outputs.id
        env:
          POWERUPTIME_TOKEN: ${{ secrets.POWERUPTIME_TOKEN }}
          MAINTENANCE_ID: ${{ steps.maintenance.outputs.id }}
        run: purl POST "/maintenance/$MAINTENANCE_ID/finish"
```

`always()` also finishes the maintenance if the deployment fails. If the maintenance can't be started, the workflow stops before it deploys.

### Other endpoints

Set `SWAGGER_ENABLED` to `true` to browse all endpoints at `/api/swagger/docs`.

## Good to know

## Container Registries

|                               GitHub Registry                                |                           Docker Hub                           |
| :--------------------------------------------------------------------------: | :------------------------------------------------------------: |
|     [Web](https://github.com/poweruptime/poweruptime/pkgs/container/web)     |     [Web](https://hub.docker.com/r/dafnik/poweruptime-web)     |
| [Backend](https://github.com/poweruptime/poweruptime/pkgs/container/backend) | [Backend](https://hub.docker.com/r/dafnik/poweruptime-backend) |

### Ping monitors

Ping (ICMP) monitors work without extra permissions, because Docker lets every user in a container send pings.
If all of them fail with "The system does not allow pings", your host or container runtime does not. Allow it for the backend:

```yaml
services:
  poweruptime-backend:
    sysctls:
      - net.ipv4.ping_group_range=0 2147483647
```

### Get merged docker compose config

```shell
docker compose -f _base.yml -f local.yml --env-file .env config
```

```shell
./pu config
```

Will print the merged config of [\_base.yml](_base.yml) and [local.yml](local.yml) file to
standard out.

### Use a specific version for local testing

Go to the [versions.env](versions.env) file, and change the version you need.

### Running locally

Simply use the IntelliJ `Local` run configuration or run the following command to start the whole stack locally:

```shell
./pu up --local
```

- Web interface: [http://localhost/](http://localhost/)
- API: [http://localhost/api](http://localhost/api)
- Traefik dashboard: [http://localhost/traefik](http://localhost/traefik)
- RabbitMQ Management: [http://localhost/rabbit/](http://localhost/rabbit/)
  - Username: `poweruptime`
  - Password: `poweruptime`
