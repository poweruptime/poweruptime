import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';
import {ReactiveFormsModule} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {TranslocoMarkupComponent} from 'dfx-transloco-markup';

import {FieldErrors} from '@app/form';

import {NotificationMethodEditFormDataService} from './notification-method-edit-form-data.service';

/**
 * t(notificationMethod.edit.apprise.url, notificationMethod.edit.apprise.urlHelp,
 * notificationMethod.edit.discord.url, notificationMethod.edit.discord.urlHelp,
 * notificationMethod.edit.discord.displayName, notificationMethod.edit.slack.url,
 * notificationMethod.edit.slack.urlHelp, notificationMethod.edit.slack.displayName,
 * notificationMethod.edit.teams.url, notificationMethod.edit.teams.urlHelp, notificationMethod.edit.teams.urlInvalid)
 */
const senders = {
  APPRISE: {
    key: 'notificationMethod.edit.apprise',
    help: 'https://appriseit.com/services/',
    pattern: 'form.validation.url',
    hasDisplayName: false,
  },
  DISCORD: {
    key: 'notificationMethod.edit.discord',
    help: 'https://support.discord.com/hc/en-us/articles/228383668-Intro-to-Webhooks',
    pattern: 'form.validation.url',
    hasDisplayName: true,
  },
  SLACK: {
    key: 'notificationMethod.edit.slack',
    help: 'https://api.slack.com/messaging/webhooks',
    pattern: 'form.validation.url',
    hasDisplayName: true,
  },
  TEAMS: {
    key: 'notificationMethod.edit.teams',
    help: 'https://support.microsoft.com/en-us/workflows/send-messages-in-teams-using-incoming-webhooks',
    pattern: 'notificationMethod.edit.teams.urlInvalid',
    hasDisplayName: false,
  },
} as const;

/** All senders that only need an address */
@Component({
  template: `
    @let it = sender();
    <div [formGroup]="form()" hlmFieldGroup>
      <hlm-field>
        <label for="url" hlmFieldLabel>{{ it.key + '.url' | transloco }}</label>
        <input id="url" autocomplete="off" formControlName="url" hlmInput type="url" />
        <p hlmFieldDescription>
          <transloco [key]="it.key + '.urlHelp'" [params]="{webhookHelpUrl: it.help}" />
        </p>
        <pu-field-errors [pattern]="it.pattern" />
      </hlm-field>
      @if (it.hasDisplayName) {
        <hlm-field class="max-w-md">
          <label for="displayName" hlmFieldLabel>{{ it.key + '.displayName' | transloco }}</label>
          <input
            id="displayName"
            autocomplete="off"
            formControlName="displayName"
            hlmInput
            placeholder="poweruptime"
            type="text" />
          <p hlmFieldDescription>
            {{ 'notificationMethod.edit.displayNameHint' | transloco }}
          </p>
          <pu-field-errors />
        </hlm-field>
      }
    </div>
  `,
  selector: 'pu-notification-method-edit-form-webhook-data',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    TranslocoMarkupComponent,
    FieldErrors,
    HlmInputImports,
    HlmFieldImports,
  ],
})
export class NotificationMethodEditFormWebhookData {
  private readonly dataService = inject(NotificationMethodEditFormDataService);

  readonly type = input.required<keyof typeof senders>();

  protected readonly sender = computed(() => senders[this.type()]);
  protected readonly form = computed(() => this.dataService.formSenderDataFactory(this.type()));
}
