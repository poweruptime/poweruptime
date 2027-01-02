package org.poweruptime.backend.features.notification.core

import org.poweruptime.backend.core.models.ADatabaseEnumConvertable

object NotificationMethodTypes {
    const val APPRISE = "APPRISE"
    const val DISCORD = "DISCORD"
    const val EMAIL = "EMAIL"
    const val NTFY = "NTFY"
    const val SLACK = "SLACK"
    const val TEAMS = "TEAMS"
    const val TELEGRAM = "TELEGRAM"
}

/** For chats, which show a message without a separate title */
private val CHAT_BODY_TEMPLATE = """
    |<p><strong>!status: !monitorName - !title</strong></p>
    |<p><strong>Service Name</strong></p>
    |<p>!monitorName</p>
    |<p><strong>Ping</strong></p>
    |<p>!pingMsms</p>
    |<p><strong>Check started at</strong></p>
    |<p>!checkStartedAt</p>
    |<p><i>!previousStatusLabel</i> for <i>!previousStatusDuration</i></p>
    |<p><a href="!checkResultLink">Link to detailed information</a>.</p>
""".trimMargin()

enum class NotificationMethodType :
    ADatabaseEnumConvertable,
    NotificationMethodTemplate {
    APPRISE {
        override val code = NotificationMethodTypes.APPRISE
        override val bodyType = NotificationMethodTemplateType.PLAIN
        override val features: List<NotificationMethodTemplateFeatures>? = listOf(
            NotificationMethodTemplateFeatures.TITLE,
        )
        override val titleTemplate = ""
        override val bodyTemplate = """
        |!status: !monitorName - !title
        |
        |Service Name
        |!monitorName
        |
        |Ping
        |!pingMsms
        |
        |Check started at
        |!checkStartedAt
        |
        |!previousStatusLabel for !previousStatusDuration
        |
        |Link to detailed information: !checkResultLink.
        """.trimMargin()
    },
    DISCORD {
        override val code = NotificationMethodTypes.DISCORD
        override val bodyType = NotificationMethodTemplateType.MARKDOWN
        override val features: List<NotificationMethodTemplateFeatures>? = null
        override val titleTemplate = ""
        override val bodyTemplate = CHAT_BODY_TEMPLATE
    },
    EMAIL {
        override val code = NotificationMethodTypes.EMAIL
        override val bodyType = NotificationMethodTemplateType.HTML
        override val features: List<NotificationMethodTemplateFeatures>? =
            listOf(NotificationMethodTemplateFeatures.TITLE)
        override val titleTemplate = "!status: !monitorName - !title"
        override val bodyTemplate = """
        |<p><strong>Service Name</strong></p>
        |<p>!monitorName</p>
        |<p><strong>Ping</strong></p>
        |<p>!pingMsms</p>
        |<p><strong>Check started at</strong></p>
        |<p>!checkStartedAt</p>
        |<p><i>!previousStatusLabel</i> for <i>!previousStatusDuration</i></p>
        |<p><a href="!checkResultLink">Link to detailed information</a>.</p>
        """.trimMargin()
    },
    NTFY {
        override val code = NotificationMethodTypes.NTFY
        override val bodyType = NotificationMethodTemplateType.PLAIN
        override val features: List<NotificationMethodTemplateFeatures>? = listOf(
            NotificationMethodTemplateFeatures.TITLE,
        )
        override val titleTemplate = "!status: !monitorName - !title"
        override val bodyTemplate = """
        |Ping: !pingMsms
        |Check started at: !checkStartedAt
        |!previousStatusLabel for !previousStatusDuration
        |
        |!checkResultLink
        """.trimMargin()
    },
    SLACK {
        override val code = NotificationMethodTypes.SLACK
        override val bodyType = NotificationMethodTemplateType.MRKDWN
        override val features: List<NotificationMethodTemplateFeatures>? = null
        override val titleTemplate = ""
        override val bodyTemplate = CHAT_BODY_TEMPLATE
    },
    TEAMS {
        override val code = NotificationMethodTypes.TEAMS
        override val bodyType = NotificationMethodTemplateType.MARKDOWN
        override val features: List<NotificationMethodTemplateFeatures>? = null
        override val titleTemplate = ""
        override val bodyTemplate = CHAT_BODY_TEMPLATE
    },
    TELEGRAM {
        override val code = NotificationMethodTypes.TELEGRAM
        override val bodyType = NotificationMethodTemplateType.HTML
        override val features: List<NotificationMethodTemplateFeatures>? = null
        override val titleTemplate = ""
        override val bodyTemplate = CHAT_BODY_TEMPLATE
    },
}

interface NotificationMethodTemplate {
    val titleTemplate: String
    val bodyTemplate: String
    val bodyType: NotificationMethodTemplateType
    val features: List<NotificationMethodTemplateFeatures>?
}

enum class NotificationMethodTemplateFeatures {
    TITLE,
}

enum class NotificationMethodTemplateType {
    PLAIN,
    HTML,
    MARKDOWN,
    MRKDWN,
}
