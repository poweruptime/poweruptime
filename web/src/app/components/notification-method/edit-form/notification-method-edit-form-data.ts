import {ChangeDetectionStrategy, Component, input} from '@angular/core';

import {NotificationMethodDataType} from '@app/api';

import {NotificationMethodEditFormCustomWebhookData} from './notification-method-edit-form-custom-webhook-data';
import {NotificationMethodEditFormEmailData} from './notification-method-edit-form-email-data';
import {NotificationMethodEditFormNtfyData} from './notification-method-edit-form-ntfy-data';
import {NotificationMethodEditFormTelegramData} from './notification-method-edit-form-telegram-data';
import {NotificationMethodEditFormWebhookData} from './notification-method-edit-form-webhook-data';

/** Where the messages go */
@Component({
  template: `
    @let value = type();
    @switch (value) {
      @case ('EMAIL') {
        <pu-notification-method-edit-form-email-data />
      }
      @case ('NTFY') {
        <pu-notification-method-edit-form-ntfy-data />
      }
      @case ('TELEGRAM') {
        <pu-notification-method-edit-form-telegram-data />
      }
      @case ('WEBHOOK') {
        <pu-notification-method-edit-form-custom-webhook-data />
      }
      @default {
        <pu-notification-method-edit-form-webhook-data [type]="value" />
      }
    }
  `,
  selector: 'pu-notification-method-edit-form-data',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NotificationMethodEditFormCustomWebhookData,
    NotificationMethodEditFormEmailData,
    NotificationMethodEditFormNtfyData,
    NotificationMethodEditFormTelegramData,
    NotificationMethodEditFormWebhookData,
  ],
})
export class NotificationMethodEditFormData {
  readonly type = input.required<NotificationMethodDataType>();
}
