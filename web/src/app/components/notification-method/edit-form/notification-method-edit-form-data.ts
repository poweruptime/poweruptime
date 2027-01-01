import {ChangeDetectionStrategy, Component, input} from '@angular/core';

import {NotificationMethodDataType} from '@app/api';

import {NotificationMethodEditFormEmailData} from './notification-method-edit-form-email-data';
import {NotificationMethodEditFormWebhookData} from './notification-method-edit-form-webhook-data';

/** Where the messages go */
@Component({
  template: `
    @let value = type();
    @if (value === 'EMAIL') {
      <pu-notification-method-edit-form-email-data />
    } @else {
      <pu-notification-method-edit-form-webhook-data [type]="value" />
    }
  `,
  selector: 'pu-notification-method-edit-form-data',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NotificationMethodEditFormEmailData, NotificationMethodEditFormWebhookData],
})
export class NotificationMethodEditFormData {
  readonly type = input.required<NotificationMethodDataType>();
}
