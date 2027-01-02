package org.poweruptime.backend.core.utils

object Database {
    const val NUMERIC_COLLATION = "numeric"

    const val MIN_NAME_LENGTH = 2
    const val MAX_NAME_LENGTH = 70
    const val MIN_MAIL_LENGTH = 5
    const val MAX_MAIL_LENGTH = 255

    const val MAX_QUEUE_LENGTH = 255
    const val MAX_EXCHANGE_LENGTH = 255

    const val MAX_PU_VERSION_LENGTH = 21

    const val MAX_MFA_SECRET_LENGTH = 10

    const val MAX_BCRYPT_LENGTH = 68

    const val MIN_FILE_NAME_LENGTH = 1
    const val MAX_FILE_NAME_LENGTH = 256

    const val MAX_SETTING_VALUE_LENGTH = 2048

    const val MIN_TEST_INTERVAL_SECONDS = 30L // 30 seconds
    const val MAX_TEST_INTERVAL_SECONDS = 94608000L // 3 years

    const val MAX_SESSION_DESCRIPTION_LENGTH = 60
    const val MAX_REFRESH_TOKEN_LENGTH = 1020
    const val MAX_TEAM_JOIN_TOKEN_LENGTH = 20
    const val SHA_256_HEX_LENGTH = 64

    const val MIN_PASSWORD_LENGTH = 6

    const val MAX_INSTANCE_SETTING_LENGTH = 2048

    const val MIN_SLUG_LENGTH = 1
    const val MAX_SLUG_LENGTH = 255

    const val SLUG_REGEX = """^[a-z0-9]+(?:-[a-z0-9]+)*$"""

    const val MIN_URL_LENGTH = 1
    const val MAX_URL_LENGTH = 2048

    const val MIN_VERSION_CHECK_ADMIN_MAILS = 1
    const val MAX_VERSION_CHECK_ADMIN_MAILS = 7

    const val MIN_SUPPORT_LOOKUP_LENGTH = 1
    const val MAX_SUPPORT_LOOKUP_LENGTH = 39

    const val MIN_PUSH_ID_LENGTH = NANO_ID_SMALL_LENGTH
    const val MAX_PUSH_ID_LENGTH = NANO_ID_SMALL_LENGTH

    const val MAX_BASIC_AUTH_LENGTH = 512

    const val MAX_BEARER_TOKEN_LENGTH = 4096

    const val MAX_HTTP_HEADERS = 30
    const val MAX_HTTP_HEADER_NAME_LENGTH = 256
    const val MAX_HTTP_HEADER_VALUE_LENGTH = 4096
    const val HTTP_HEADER_NAME_REGEX = """^[-!#$%&'*+.^_`|~0-9A-Za-z]+$"""
    const val HTTP_HEADER_VALUE_REGEX = """^[^\r\n\x00]*$"""

    const val MAX_JSON_ASSERTIONS = 30
    const val MAX_JSON_PATH_LENGTH = 512
    const val MAX_JSON_ASSERTION_VALUE_LENGTH = 2048

    const val MIN_RESPONSE_TIME_MS = 1L
    const val MAX_RESPONSE_TIME_MS = 4000L // The timeout of a check

    const val MIN_GRACE_PERIOD_SECONDS = 1L
    const val MAX_GRACE_PERIOD_SECONDS = 2592000L // 30 days
    const val MAX_CRON_LENGTH = 100

    const val MIN_VALID_DAYS_LEFT = 1L
    const val MAX_VALID_DAYS_LEFT = 3650L // 4 years

    const val MIN_REDIRECTS = 1L
    const val MAX_REDIRECTS = 20L

    const val MAX_TITLE_LENGTH = 2000
    const val MAX_MESSAGE_LENGTH = 4000

    const val MIN_DISCORD_DISPLAY_NAME_LENGTH = 1
    const val MAX_DISCORD_DISPLAY_NAME_LENGTH = 32

    const val URL_REGEX = """^(https?|ftp|file)://[-a-zA-Z0-9+&@#/%?=~_|!:,.;]*[-a-zA-Z0-9+&@#/%=~_|]"""

    /** Also allows characters that browsers and servers accept unescaped, such as `$`, `(` or `'` */
    const val LENIENT_URL_REGEX = "$URL_REGEX.*"

    /** Apprise has its own scheme for every service, such as tgram:// or ntfys:// */
    const val APPRISE_URL_REGEX = """^[a-zA-Z0-9][a-zA-Z0-9+.-]*://\S*$"""

    const val MAX_TELEGRAM_BOT_TOKEN_LENGTH = 128
    const val TELEGRAM_BOT_TOKEN_REGEX = """^\d+:[A-Za-z0-9_-]+$"""
    const val MAX_TELEGRAM_CHAT_ID_LENGTH = 64

    /** The id or @name of a chat, optionally followed by the id of a topic in it */
    const val TELEGRAM_CHAT_ID_REGEX = """^(-?\d+|@[A-Za-z0-9_]+)(:\d+)?$"""

    /** Only webhooks of a workflow, Microsoft has shut down the older connectors */
    const val TEAMS_URL_REGEX = """^https://\S+/workflows/\S+[?&]sig=\S+$"""

    const val NTFY_SERVER_URL_REGEX = """^https?://[^\s/?#]+/?$"""
    const val MAX_NTFY_TOPIC_LENGTH = 64
    const val NTFY_TOPIC_REGEX = """^[A-Za-z0-9_-]+$"""
    const val MAX_NTFY_ACCESS_TOKEN_LENGTH = 128

    const val WEBHOOK_URL_REGEX = """^https?://\S+$"""
    const val MAX_WEBHOOK_SECRET_LENGTH = 512
    const val HEADER_NAME_REGEX = """^[\w!#${'$'}%&'*+.^`|~-]+${'$'}"""

    const val MIN_STATUS_CODES = 1
    const val STATUS_CODE_REGEX = """^\d{3}\s*-\s*\d{3}${'$'}"""

    @Suppress("MaxLineLength")
    const val DOMAIN_REGEX = """(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]"""
    const val MIN_DOMAIN_LENGTH = 1
    const val MAX_DOMAIN_LENGTH = 253

    @Suppress("MaxLineLength")
    const val IPV4_REGEX = """^((25[0-5]|(2[0-4]|1\d|[1-9]|)\d)\.?\b){4}$"""
    const val MIN_IPV4_LENGTH = 1
    const val MAX_IPV4_LENGTH = 15

    /** A host name, which may be a single label such as the name of a container, an IPv4 or an IPv6 address */
    const val HOST_REGEX =
        """^(?:(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?!$)|$)){4}""" +
            """|(?=.*:.*:)[0-9a-fA-F:]+(?:(?:\d{1,3}\.){3}\d{1,3})?""" +
            """|(?!(?:.*\.)?\d+\.?$)[a-zA-Z0-9_](?:[a-zA-Z0-9_-]{0,61}[a-zA-Z0-9_])?""" +
            """(?:\.[a-zA-Z0-9_](?:[a-zA-Z0-9_-]{0,61}[a-zA-Z0-9_])?)*\.?)$"""
    const val MIN_HOST_LENGTH = 1
    const val MAX_HOST_LENGTH = 253

    /** With at least two labels. Names with other characters have to be written in their ASCII form, e.g. `xn--...` */
    const val REGISTERED_DOMAIN_REGEX =
        """^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])$"""

    const val WEBSOCKET_URL_REGEX = """^wss?://\S+$"""

    const val MAX_GRPC_SERVICE_LENGTH = 255
    const val MAX_VIRTUAL_HOST_LENGTH = 255

    const val MAX_DATABASE_NAME_LENGTH = 128

    /** The name becomes a part of the connection URL, which must not get other options that way */
    const val DATABASE_NAME_REGEX = """^[a-zA-Z0-9_$.-]+$"""
    const val MAX_SQL_QUERY_LENGTH = 4096

    const val MIN_PORT = 1L
    const val MAX_PORT = 65535L

    const val HEX_COLOR_LENGTH = 7
    const val HEX_COLOR_REGEX = """#([0-9A-Fa-f]{6})$"""
}
