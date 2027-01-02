import {inject} from '@angular/core';
import {FormControl, NonNullableFormBuilder, Validators} from '@angular/forms';

import {createInjectable} from 'ngxtension/create-injectable';

import {BackendType, Database} from '@app/api';
import {arrayItemMaxLength, arrayItemMinLength} from '@app/form';

const baseCheckerProperties = {
  id: [undefined as string | undefined],
  _type: [''],
};

export const NotificationMethodEditFormDataService = createInjectable(
  () => {
    const fb = inject(NonNullableFormBuilder);

    const appriseDataFormGroup = fb.group({
      ...baseCheckerProperties,
      url: [
        '',
        [
          Validators.required,
          Validators.pattern(Database.APPRISE_URL_REGEX),
          Validators.minLength(Database.MIN_URL_LENGTH),
          Validators.maxLength(Database.MAX_URL_LENGTH),
        ],
      ],
    });

    const discordDataFormGroup = fb.group({
      ...baseCheckerProperties,
      url: [
        '',
        [
          Validators.required,
          Validators.pattern(Database.URL_REGEX),
          Validators.minLength(Database.MIN_URL_LENGTH),
          Validators.maxLength(Database.MAX_URL_LENGTH),
        ],
      ],
      displayName: [
        undefined as string | undefined,
        [
          Validators.minLength(Database.MIN_DISPLAY_NAME_LENGTH),
          Validators.maxLength(Database.MAX_DISPLAY_NAME_LENGTH),
        ],
      ],
    });

    const emailDataFormGroup = fb.group({
      ...baseCheckerProperties,
      to: new FormControl<string[] | null>(null, [
        Validators.required,
        arrayItemMinLength(Database.MIN_MAIL_LENGTH),
        arrayItemMaxLength(Database.MAX_MAIL_LENGTH),
      ]),
      host: [
        '',
        [
          Validators.required,
          Validators.pattern(Database.DOMAIN_REGEX),
          Validators.minLength(Database.MIN_DOMAIN_LENGTH),
          Validators.maxLength(Database.MAX_DOMAIN_LENGTH),
        ],
      ],
      port: [
        587,
        [
          Validators.required,
          Validators.min(Database.MIN_PORT),
          Validators.max(Database.MAX_PORT),
          Validators.pattern(Database.INTEGER_REGEX),
        ],
      ],
      username: [
        undefined as string | undefined,
        [Validators.maxLength(Database.MAX_BASIC_AUTH_LENGTH)],
      ],
      password: [
        undefined as string | undefined,
        [Validators.maxLength(Database.MAX_BASIC_AUTH_LENGTH)],
      ],
      security: ['NONE_STARTTLS' as 'NONE_STARTTLS' | 'TLS', [Validators.required]],
      ignoreTLSErrors: [false],
      cc: new FormControl<string[] | null>(null, [
        arrayItemMinLength(Database.MIN_MAIL_LENGTH),
        arrayItemMaxLength(Database.MAX_MAIL_LENGTH),
      ]),
      bcc: new FormControl<string[] | null>(null, [
        arrayItemMinLength(Database.MIN_MAIL_LENGTH),
        arrayItemMaxLength(Database.MAX_MAIL_LENGTH),
      ]),
    });

    const ntfyDataFormGroup = fb.group({
      ...baseCheckerProperties,
      serverUrl: [
        'https://ntfy.sh',
        [
          Validators.required,
          Validators.pattern(Database.NTFY_SERVER_URL_REGEX),
          Validators.maxLength(Database.MAX_URL_LENGTH),
        ],
      ],
      topic: [
        '',
        [
          Validators.required,
          Validators.pattern(Database.NTFY_TOPIC_REGEX),
          Validators.maxLength(Database.MAX_NTFY_TOPIC_LENGTH),
        ],
      ],
      accessToken: [
        undefined as string | undefined,
        [Validators.maxLength(Database.MAX_NTFY_ACCESS_TOKEN_LENGTH)],
      ],
    });

    const teamsDataFormGroup = fb.group({
      ...baseCheckerProperties,
      url: [
        '',
        [
          Validators.required,
          Validators.pattern(Database.TEAMS_URL_REGEX),
          Validators.maxLength(Database.MAX_URL_LENGTH),
        ],
      ],
    });

    const telegramDataFormGroup = fb.group({
      ...baseCheckerProperties,
      botToken: [
        '',
        [
          Validators.required,
          Validators.pattern(Database.TELEGRAM_BOT_TOKEN_REGEX),
          Validators.maxLength(Database.MAX_TELEGRAM_BOT_TOKEN_LENGTH),
        ],
      ],
      chatId: [
        '',
        [
          Validators.required,
          Validators.pattern(Database.TELEGRAM_CHAT_ID_REGEX),
          Validators.maxLength(Database.MAX_TELEGRAM_CHAT_ID_LENGTH),
        ],
      ],
    });

    const webhookDataFormGroup = fb.group({
      ...baseCheckerProperties,
      url: [
        '',
        [
          Validators.required,
          Validators.pattern(Database.WEBHOOK_URL_REGEX),
          Validators.maxLength(Database.MAX_URL_LENGTH),
        ],
      ],
      secret: [
        undefined as string | undefined,
        [Validators.maxLength(Database.MAX_WEBHOOK_SECRET_LENGTH)],
      ],
      headers: new FormControl<string[] | null>(null),
    });

    const slackDataFormGroup = fb.group({
      ...baseCheckerProperties,
      url: [
        '',
        [
          Validators.required,
          Validators.pattern(Database.URL_REGEX),
          Validators.minLength(Database.MIN_URL_LENGTH),
          Validators.maxLength(Database.MAX_URL_LENGTH),
        ],
      ],
      displayName: [
        undefined as string | undefined,
        [
          Validators.minLength(Database.MIN_DISPLAY_NAME_LENGTH),
          Validators.maxLength(Database.MAX_DISPLAY_NAME_LENGTH),
        ],
      ],
    });

    return {
      appriseDataFormGroup,
      discordDataFormGroup,
      emailDataFormGroup,
      ntfyDataFormGroup,
      slackDataFormGroup,
      teamsDataFormGroup,
      telegramDataFormGroup,
      webhookDataFormGroup,
      formSenderDataFactory: (type: BackendType['NotificationMethodData']['_type']) => {
        switch (type) {
          case 'APPRISE':
            return appriseDataFormGroup;
          case 'DISCORD':
            return discordDataFormGroup;
          case 'EMAIL':
            return emailDataFormGroup;
          case 'NTFY':
            return ntfyDataFormGroup;
          case 'SLACK':
            return slackDataFormGroup;
          case 'TEAMS':
            return teamsDataFormGroup;
          case 'TELEGRAM':
            return telegramDataFormGroup;
          case 'WEBHOOK':
            return webhookDataFormGroup;
          default:
            throw `Unsupported type "${type}"`;
        }
      },
    };
  },
  {providedIn: 'scoped'},
);
