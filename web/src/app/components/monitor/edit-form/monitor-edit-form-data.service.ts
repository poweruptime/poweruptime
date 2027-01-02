import {inject} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  NonNullableFormBuilder,
  ValidatorFn,
  Validators,
} from '@angular/forms';

import {createInjectable} from 'ngxtension/create-injectable';

import {
  BackendType,
  Database,
  DnsMonitorDataType,
  HttpMonitorDataAuthType,
  HttpMonitorDataContentType,
  HttpMonitorDataMethod,
} from '@app/api';

import {arrayItemMinLength, arrayItemPattern, notBlank} from '../../../form';
import {cron} from './cron.validator';

const baseCheckerProperties = {
  _type: [''],
};

const server = (port: number) => ({
  host: [
    '',
    [
      Validators.required,
      Validators.minLength(Database.MIN_HOST_LENGTH),
      Validators.maxLength(Database.MAX_HOST_LENGTH),
      Validators.pattern(Database.HOST_REGEX),
    ],
  ] as [string, ValidatorFn[]],
  port: [
    port,
    [
      Validators.required,
      Validators.min(Database.MIN_PORT),
      Validators.max(Database.MAX_PORT),
      Validators.pattern(Database.INTEGER_REGEX),
    ],
  ] as [number | undefined, ValidatorFn[]],
});

const optionalText = (maxLength: number) =>
  [undefined, [Validators.maxLength(maxLength)]] as [string | undefined, ValidatorFn[]];

const daysLeft = () =>
  [
    undefined,
    [
      Validators.min(Database.MIN_VALID_DAYS_LEFT),
      Validators.max(Database.MAX_VALID_DAYS_LEFT),
      Validators.pattern(Database.INTEGER_REGEX),
    ],
  ] as [number | undefined, ValidatorFn[]];

/** The password may be missing, because not every server wants one */
const requiredCredentials = () => ({
  username: ['', [notBlank, Validators.maxLength(Database.MAX_BASIC_AUTH_LENGTH)]] as [
    string,
    ValidatorFn[],
  ],
  password: optionalText(Database.MAX_BASIC_AUTH_LENGTH),
});

const setRequired = (control: AbstractControl, isRequired: boolean) => {
  if (isRequired) control.addValidators(Validators.required);
  else control.removeValidators(Validators.required);
  control.updateValueAndValidity();
};

/** Fields that nobody sees must not keep the form from being saved, and are of no use to the server */
const clearUnless = (control: AbstractControl, isVisible: boolean) => {
  if (!isVisible) control.reset(undefined);
};

/** One of them is only missing if there is something in the other one */
const requireWith = (control: AbstractControl, other: AbstractControl) =>
  other.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => setRequired(control, !!value));

export const MonitorEditFormDataService = createInjectable(
  () => {
    const fb = inject(NonNullableFormBuilder);

    const dnsDataFormGroup = fb.group({
      ...baseCheckerProperties,
      host: [
        '',
        [
          Validators.required,
          Validators.minLength(Database.MIN_DOMAIN_LENGTH),
          Validators.maxLength(Database.MAX_DOMAIN_LENGTH),
          Validators.pattern(Database.HOST_REGEX),
        ],
      ],
      server: [
        '',
        [
          Validators.required,
          Validators.minLength(Database.MIN_IPV4_LENGTH),
          Validators.maxLength(Database.MAX_IPV4_LENGTH),
          Validators.pattern(Database.IPV4_REGEX),
        ],
      ],
      port: [
        53,
        [
          Validators.required,
          Validators.min(Database.MIN_PORT),
          Validators.max(Database.MAX_PORT),
          Validators.pattern(Database.INTEGER_REGEX),
        ],
      ],
      type: ['CNAME' as DnsMonitorDataType, [Validators.required]],
      matches: new FormControl<string[] | null>(null),
    });

    const httpDataFormGroup = fb.group({
      ...baseCheckerProperties,
      url: [
        '',
        [
          Validators.required,
          Validators.minLength(Database.MIN_URL_LENGTH),
          Validators.maxLength(Database.MAX_URL_LENGTH),
          Validators.pattern(Database.URL_REGEX),
        ],
      ],
      method: ['GET' as HttpMonitorDataMethod, [Validators.required]],
      contentType: ['JSON' as HttpMonitorDataContentType, [Validators.required]],
      allowedStatusCodeRanges: new FormControl<string[]>(
        ['200 - 299'],
        [
          Validators.required,
          arrayItemMinLength(Database.MIN_STATUS_CODES),
          arrayItemPattern(Database.STATUS_CODE_REGEX),
        ],
      ),
      maxRedirects: [
        10 as number | undefined,
        [
          Validators.min(Database.MIN_REDIRECTS),
          Validators.max(Database.MAX_REDIRECTS),
          Validators.pattern(Database.INTEGER_REGEX),
        ],
      ],
      ignoreTLS: [false, [Validators.required]],
      certificateExpiry: [false, [Validators.required]],
      certificateValidDaysLeft: daysLeft(),
      domainExpiry: [false, [Validators.required]],
      domainValidDaysLeft: daysLeft(),
      body: [undefined as string | undefined],
      searchTerm: [undefined as string | undefined],
      searchTermInverted: [false],
      headers: [[] as BackendType['HttpHeader'][]],
      jsonAssertions: [[] as BackendType['HttpJsonAssertion'][]],
      maxResponseTimeMs: [
        undefined as number | undefined,
        [
          Validators.min(Database.MIN_RESPONSE_TIME_MS),
          Validators.max(Database.MAX_RESPONSE_TIME_MS),
          Validators.pattern(Database.INTEGER_REGEX),
        ],
      ],
      authType: [undefined as HttpMonitorDataAuthType | undefined],
      basicAuthDataUsername: optionalText(Database.MAX_BASIC_AUTH_LENGTH),
      basicAuthDataPassword: optionalText(Database.MAX_BASIC_AUTH_LENGTH),
      bearerToken: optionalText(Database.MAX_BEARER_TOKEN_LENGTH),
    });

    // The server can't sign in with a part of them only
    const {authType, basicAuthDataUsername, basicAuthDataPassword, bearerToken} =
      httpDataFormGroup.controls;
    authType.valueChanges.pipe(takeUntilDestroyed()).subscribe((type) => {
      setRequired(basicAuthDataUsername, type === 'BASIC');
      setRequired(basicAuthDataPassword, type === 'BASIC');
      setRequired(bearerToken, type === 'BEARER');
      clearUnless(basicAuthDataUsername, type === 'BASIC');
      clearUnless(basicAuthDataPassword, type === 'BASIC');
      clearUnless(bearerToken, type === 'BEARER');
    });

    httpDataFormGroup.controls.certificateExpiry.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((isOn) => clearUnless(httpDataFormGroup.controls.certificateValidDaysLeft, isOn));
    httpDataFormGroup.controls.domainExpiry.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((isOn) => clearUnless(httpDataFormGroup.controls.domainValidDaysLeft, isOn));

    const tcpDataFormGroup = fb.group({...baseCheckerProperties, ...server(80)});
    const icmpDataFormGroup = fb.group({...baseCheckerProperties, host: server(0).host});
    const smtpDataFormGroup = fb.group({
      ...baseCheckerProperties,
      ...server(587),
      security: ['STARTTLS' as BackendType['SmtpMonitorDataRecord']['security']],
      ignoreTLS: [false],
      certificateValidDaysLeft: daysLeft(),
    });
    smtpDataFormGroup.controls.security.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((security) =>
        clearUnless(smtpDataFormGroup.controls.certificateValidDaysLeft, security !== 'NONE'),
      );
    const grpcDataFormGroup = fb.group({
      ...baseCheckerProperties,
      ...server(443),
      service: optionalText(Database.MAX_GRPC_SERVICE_LENGTH),
      tls: [true],
      ignoreTLS: [false],
    });
    const sqlDataFormGroup = (port: number) =>
      fb.group({
        ...baseCheckerProperties,
        ...server(port),
        database: [
          undefined as string | undefined,
          [
            Validators.maxLength(Database.MAX_DATABASE_NAME_LENGTH),
            Validators.pattern(Database.DATABASE_NAME_REGEX),
          ],
        ],
        ...requiredCredentials(),
        query: optionalText(Database.MAX_SQL_QUERY_LENGTH),
        tls: [false],
        ignoreTLS: [false],
      });
    const postgresqlDataFormGroup = sqlDataFormGroup(5432);
    const mysqlDataFormGroup = sqlDataFormGroup(3306);
    const brokerDataFormGroup = (port: number) =>
      fb.group({
        ...baseCheckerProperties,
        ...server(port),
        username: optionalText(Database.MAX_BASIC_AUTH_LENGTH),
        password: optionalText(Database.MAX_BASIC_AUTH_LENGTH),
        tls: [false],
        ignoreTLS: [false],
      });
    const redisDataFormGroup = brokerDataFormGroup(6379);
    const mqttDataFormGroup = brokerDataFormGroup(1883);
    // Redis doesn't sign in without a password, and MQTT has no passwords without a username
    requireWith(redisDataFormGroup.controls.password, redisDataFormGroup.controls.username);
    requireWith(mqttDataFormGroup.controls.username, mqttDataFormGroup.controls.password);
    const rabbitMQDataFormGroup = fb.group({
      ...baseCheckerProperties,
      ...server(5672),
      virtualHost: ['/', [notBlank, Validators.maxLength(Database.MAX_VIRTUAL_HOST_LENGTH)]],
      ...requiredCredentials(),
      tls: [false],
      ignoreTLS: [false],
    });

    const webSocketDataFormGroup = fb.group({
      ...baseCheckerProperties,
      url: [
        '',
        [
          Validators.required,
          Validators.maxLength(Database.MAX_URL_LENGTH),
          Validators.pattern(Database.WEBSOCKET_URL_REGEX),
        ],
      ],
      headers: [[] as BackendType['HttpHeader'][]],
      ignoreTLS: [false],
    });

    const domainExpiryDataFormGroup = fb.group({
      ...baseCheckerProperties,
      domain: [
        '',
        [
          Validators.required,
          Validators.maxLength(Database.MAX_DOMAIN_LENGTH),
          Validators.pattern(Database.REGISTERED_DOMAIN_REGEX),
        ],
      ],
      validDaysLeft: daysLeft(),
    });

    const pushDataFormGroup = fb.group({
      ...baseCheckerProperties,
      pushId: ['', [Validators.required]],
      gracePeriodSeconds: [
        undefined as number | undefined,
        [
          Validators.min(Database.MIN_GRACE_PERIOD_SECONDS),
          Validators.max(Database.MAX_GRACE_PERIOD_SECONDS),
          Validators.pattern(Database.INTEGER_REGEX),
        ],
      ],
      cron: [
        undefined as string | undefined,
        [Validators.maxLength(Database.MAX_CRON_LENGTH), cron],
      ],
    });

    const sslCertificateDataFormGroup = fb.group({
      ...baseCheckerProperties,
      url: [
        '',
        [
          Validators.required,
          Validators.minLength(Database.MIN_URL_LENGTH),
          Validators.maxLength(Database.MAX_URL_LENGTH),
          Validators.pattern(Database.URL_REGEX),
        ],
      ],
      validDaysLeft: daysLeft(),
    });

    return {
      dnsDataFormGroup,
      httpDataFormGroup,
      pushDataFormGroup,
      webSocketDataFormGroup,
      domainExpiryDataFormGroup,
      sslCertificateDataFormGroup,
      formCheckerFactory: (type: BackendType['MonitorData']['_type']) => {
        switch (type) {
          case 'DNS':
            return dnsDataFormGroup;
          case 'HTTP':
            return httpDataFormGroup;
          case 'TCP':
            return tcpDataFormGroup;
          case 'PUSH':
            return pushDataFormGroup;
          case 'SSL_CERTIFICATE':
            return sslCertificateDataFormGroup;
          case 'ICMP':
            return icmpDataFormGroup;
          case 'DOMAIN_EXPIRY':
            return domainExpiryDataFormGroup;
          case 'SMTP':
            return smtpDataFormGroup;
          case 'WEBSOCKET':
            return webSocketDataFormGroup;
          case 'GRPC':
            return grpcDataFormGroup;
          case 'POSTGRESQL':
            return postgresqlDataFormGroup;
          case 'MYSQL':
            return mysqlDataFormGroup;
          case 'REDIS':
            return redisDataFormGroup;
          case 'RABBITMQ':
            return rabbitMQDataFormGroup;
          case 'MQTT':
            return mqttDataFormGroup;
          default:
            throw `Unsupported type "${type}"`;
        }
      },
    };
  },
  {providedIn: 'scoped'},
);
