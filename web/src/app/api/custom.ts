import type {components, operations} from './api-types';

export type BackendType = components['schemas'];
export type BackendOperation = operations;

export type NotificationMethodDataType = BackendType['NotificationMethodData']['_type'];
export type MonitorDataType = BackendType['MonitorData']['_type'];

/**
 * t(monitor.checker.DNS)
 * t(monitor.checker.HTTP)
 * t(monitor.checker.TCP)
 * t(monitor.checker.PUSH)
 * t(monitor.checker.SSL_CERTIFICATE)
 * t(monitor.checker.ICMP)
 * t(monitor.checker.DOMAIN_EXPIRY)
 * t(monitor.checker.SMTP)
 * t(monitor.checker.WEBSOCKET)
 * t(monitor.checker.GRPC)
 * t(monitor.checker.POSTGRESQL)
 * t(monitor.checker.MYSQL)
 * t(monitor.checker.REDIS)
 * t(monitor.checker.RABBITMQ)
 * t(monitor.checker.MQTT)
 */
export const MONITOR_CHECKER_DATA_TYPES = [
  {
    label: 'monitor.checker.DNS',
    value: 'DNS',
  },
  {
    label: 'monitor.checker.HTTP',
    value: 'HTTP',
  },
  {
    label: 'monitor.checker.TCP',
    value: 'TCP',
  },
  {
    label: 'monitor.checker.PUSH',
    value: 'PUSH',
  },
  {
    label: 'monitor.checker.SSL_CERTIFICATE',
    value: 'SSL_CERTIFICATE',
  },
  {
    label: 'monitor.checker.ICMP',
    value: 'ICMP',
  },
  {
    label: 'monitor.checker.DOMAIN_EXPIRY',
    value: 'DOMAIN_EXPIRY',
  },
  {
    label: 'monitor.checker.SMTP',
    value: 'SMTP',
  },
  {
    label: 'monitor.checker.WEBSOCKET',
    value: 'WEBSOCKET',
  },
  {
    label: 'monitor.checker.GRPC',
    value: 'GRPC',
  },
  {
    label: 'monitor.checker.POSTGRESQL',
    value: 'POSTGRESQL',
  },
  {
    label: 'monitor.checker.MYSQL',
    value: 'MYSQL',
  },
  {
    label: 'monitor.checker.REDIS',
    value: 'REDIS',
  },
  {
    label: 'monitor.checker.RABBITMQ',
    value: 'RABBITMQ',
  },
  {
    label: 'monitor.checker.MQTT',
    value: 'MQTT',
  },
] satisfies {value: MonitorDataType; label: string}[];

/**
 * t(notificationMethod.sender.APPRISE)
 * t(notificationMethod.sender.DISCORD)
 * t(notificationMethod.sender.EMAIL)
 * t(notificationMethod.sender.NTFY)
 * t(notificationMethod.sender.SLACK)
 * t(notificationMethod.sender.TEAMS)
 * t(notificationMethod.sender.TELEGRAM)
 * t(notificationMethod.sender.WEBHOOK)
 */
export const NOTIFICATION_METHOD_SENDER_DATA_TYPES = [
  {
    label: 'notificationMethod.sender.APPRISE',
    value: 'APPRISE',
  },
  {
    label: 'notificationMethod.sender.DISCORD',
    value: 'DISCORD',
  },
  {
    label: 'notificationMethod.sender.EMAIL',
    value: 'EMAIL',
  },
  {
    label: 'notificationMethod.sender.NTFY',
    value: 'NTFY',
  },
  {
    label: 'notificationMethod.sender.SLACK',
    value: 'SLACK',
  },
  {
    label: 'notificationMethod.sender.TEAMS',
    value: 'TEAMS',
  },
  {
    label: 'notificationMethod.sender.TELEGRAM',
    value: 'TELEGRAM',
  },
  {
    label: 'notificationMethod.sender.WEBHOOK',
    value: 'WEBHOOK',
  },
] satisfies {value: BackendType['NotificationMethodData']['_type']; label: string}[];

export type HttpMonitorDataMethod =
  'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';
export type HttpMonitorDataContentType = 'JSON' | 'XML';
export type HttpMonitorDataAuthType = 'BASIC' | 'BEARER';

export type DnsMonitorDataType =
  'A' | 'AAAA' | 'CAA' | 'CNAME' | 'MX' | 'NS' | 'PTR' | 'SOA' | 'SRV' | 'TXT';

export interface PushDto {
  type: 'CHECK_RESULT' | 'MONITOR' | 'NOTIFICATION';
}

export class Database {
  static readonly MIN_NAME_LENGTH: number = 2;
  static readonly MAX_NAME_LENGTH: number = 70;
  static readonly MIN_MAIL_LENGTH: number = 5;
  static readonly MAX_MAIL_LENGTH: number = 255;

  static readonly MIN_TEST_INTERVAL_SECONDS: number = 30; // 30 seconds
  static readonly MAX_TEST_INTERVAL_SECONDS: number = 94608000; // 3 years

  static readonly MAX_SESSION_DESCRIPTION_LENGTH: number = 60;
  static readonly MAX_REFRESH_TOKEN_LENGTH: number = 1020;
  static readonly MAX_PASSWORD_RESET_TOKEN_LENGTH: number = 20;
  static readonly MAX_TEAM_JOIN_TOKEN_LENGTH: number = 20;

  static readonly MIN_PASSWORD_LENGTH = 6;

  static readonly MIN_SLUG_LENGTH: number = 1;
  static readonly MAX_SLUG_LENGTH: number = 255;

  static readonly SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  static readonly MIN_URL_LENGTH: number = 1;
  static readonly MAX_URL_LENGTH: number = 2048;

  static readonly MIN_VERSION_CHECK_ADMIN_MAILS = 1;
  static readonly MAX_VERSION_CHECK_ADMIN_MAILS = 7;

  static readonly MIN_SUPPORT_LOOKUP_LENGTH: number = 1;
  static readonly MAX_SUPPORT_LOOKUP_LENGTH: number = 39;

  static readonly MAX_BASIC_AUTH_LENGTH: number = 512;
  static readonly MAX_BEARER_TOKEN_LENGTH: number = 4096;

  static readonly MAX_HTTP_HEADERS: number = 30;
  static readonly MAX_HTTP_HEADER_NAME_LENGTH: number = 256;
  static readonly MAX_HTTP_HEADER_VALUE_LENGTH: number = 4096;
  static readonly HTTP_HEADER_NAME_REGEX = /^[-!#$%&'*+.^_`|~0-9A-Za-z]+$/;

  static readonly MAX_JSON_ASSERTIONS: number = 30;
  static readonly MAX_JSON_PATH_LENGTH: number = 512;
  static readonly MAX_JSON_ASSERTION_VALUE_LENGTH: number = 2048;

  static readonly MIN_RESPONSE_TIME_MS: number = 1;
  static readonly MAX_RESPONSE_TIME_MS: number = 4000; // The timeout of a check

  static readonly MIN_GRACE_PERIOD_SECONDS: number = 1;
  static readonly MAX_GRACE_PERIOD_SECONDS: number = 2592000; // 30 days
  static readonly MAX_CRON_LENGTH: number = 100;

  static readonly MIN_VALID_DAYS_LEFT: number = 1;
  static readonly MAX_VALID_DAYS_LEFT: number = 3650; // 4 years

  static readonly MIN_REDIRECTS = 1;
  static readonly MAX_REDIRECTS = 20;

  static readonly MAX_TITLE_LENGTH: number = 2000;
  static readonly MAX_MESSAGE_LENGTH: number = 4000;

  static readonly MIN_DISPLAY_NAME_LENGTH: number = 1;
  static readonly MAX_DISPLAY_NAME_LENGTH: number = 32;

  static readonly URL_REGEX =
    /^(https?|ftp|file):\/\/[-a-zA-Z0-9+&@#/%?=~_|!:,.;]*[-a-zA-Z0-9+&@#/%=~_|]/;

  /** Apprise has its own scheme for every service, such as tgram:// or ntfys:// */
  static readonly APPRISE_URL_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9+.-]*:\/\/\S*$/;

  static readonly MAX_TELEGRAM_BOT_TOKEN_LENGTH = 128;
  static readonly TELEGRAM_BOT_TOKEN_REGEX = /^\d+:[A-Za-z0-9_-]+$/;
  static readonly MAX_TELEGRAM_CHAT_ID_LENGTH = 64;
  /** The id or @name of a chat, optionally followed by the id of a topic in it */
  static readonly TELEGRAM_CHAT_ID_REGEX = /^(-?\d+|@[A-Za-z0-9_]+)(:\d+)?$/;

  /** Only webhooks of a workflow, Microsoft has shut down the older connectors */
  static readonly TEAMS_URL_REGEX = /^https:\/\/\S+\/workflows\/\S+[?&]sig=\S+$/;

  static readonly NTFY_SERVER_URL_REGEX = /^https?:\/\/[^\s/?#]+\/?$/;
  static readonly MAX_NTFY_TOPIC_LENGTH = 64;
  static readonly NTFY_TOPIC_REGEX = /^[A-Za-z0-9_-]+$/;
  static readonly MAX_NTFY_ACCESS_TOKEN_LENGTH = 128;

  static readonly WEBHOOK_URL_REGEX = /^https?:\/\/\S+$/;
  static readonly MAX_WEBHOOK_SECRET_LENGTH = 512;
  static readonly WEBHOOK_HEADER_REGEX = /^[\w!#$%&'*+.^`|~-]+:\s*\S.*$/;

  static readonly MIN_STATUS_CODES = 1;
  static readonly STATUS_CODE_REGEX = /^\d{3}\s*-\s*\d{3}$/;

  static readonly DOMAIN_REGEX =
    /(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]/;
  static readonly MIN_DOMAIN_LENGTH: number = 1;
  static readonly MAX_DOMAIN_LENGTH: number = 253;

  static readonly MIN_IPV4_LENGTH: number = 1;
  static readonly MAX_IPV4_LENGTH: number = 15;
  static readonly IPV4_REGEX = /^((25[0-5]|(2[0-4]|1\d|[1-9]|)\d)\.?\b){4}$/;

  /** A host name, which may be a single label such as the name of a container, an IPv4 or an IPv6 address */
  static readonly HOST_REGEX =
    /^(?:(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?!$)|$)){4}|(?=.*:.*:)[0-9a-fA-F:]+(?:(?:\d{1,3}\.){3}\d{1,3})?|(?!(?:.*\.)?\d+\.?$)[a-zA-Z0-9_](?:[a-zA-Z0-9_-]{0,61}[a-zA-Z0-9_])?(?:\.[a-zA-Z0-9_](?:[a-zA-Z0-9_-]{0,61}[a-zA-Z0-9_])?)*\.?)$/;
  static readonly MIN_HOST_LENGTH: number = 1;
  static readonly MAX_HOST_LENGTH: number = 253;

  /** With at least two labels. Names with other characters have to be written in their ASCII form, e.g. `xn--...` */
  static readonly REGISTERED_DOMAIN_REGEX =
    /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])$/;

  static readonly WEBSOCKET_URL_REGEX = /^wss?:\/\/\S+$/;

  static readonly MAX_GRPC_SERVICE_LENGTH: number = 255;
  static readonly MAX_VIRTUAL_HOST_LENGTH: number = 255;
  static readonly MAX_DATABASE_NAME_LENGTH: number = 128;
  static readonly DATABASE_NAME_REGEX = /^[a-zA-Z0-9_$.-]+$/;
  static readonly MAX_SQL_QUERY_LENGTH: number = 4096;

  static readonly MIN_PORT: number = 1;
  static readonly MAX_PORT: number = 65535;

  static readonly INTEGER_REGEX = /^[0-9]*$/;
}
