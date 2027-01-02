import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';
import {toObservable, toSignal} from '@angular/core/rxjs-interop';
import {FormGroup, ReactiveFormsModule} from '@angular/forms';

import {CdkTextareaAutosize} from '@angular/cdk/text-field';

import {map, startWith, switchMap} from 'rxjs';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';
import {HlmTextareaImports} from '@spartan-ng/helm/textarea';

import {BackendType, MonitorDataType} from '@app/api';
import {SettingRow} from '@app/components/settings';
import {FieldErrors, PasswordShowButton} from '@app/form';
import {injectLabel} from '@app/util';

import {DaysLeftField} from './days-left-field';
import {MonitorEditFormDataService} from './monitor-edit-form-data.service';

type SmtpSecurity = BackendType['SmtpMonitorDataRecord']['security'];

/**
 * Everything that is reached under the name of a host. Shows the fields that the form of the type has.
 * t(monitor.edit.server.databaseInvalid)
 */
@Component({
  template: `
    @for (form of [form()]; track form) {
      <div [formGroup]="form" hlmFieldGroup>
        <div class="grid gap-6" [class.sm:grid-cols-[minmax(0,1fr)_9rem]]="has('port')">
          <hlm-field>
            <label for="host" hlmFieldLabel>{{ 'general.host' | transloco }}</label>
            <input
              id="host"
              autocomplete="off"
              formControlName="host"
              hlmInput
              placeholder="server.example.com"
              type="text" />
            <pu-field-errors pattern="form.validation.host" />
          </hlm-field>
          @if (has('port')) {
            <hlm-field>
              <label for="port" hlmFieldLabel>{{ 'general.port' | transloco }}</label>
              <input id="port" formControlName="port" hlmInput step="1" type="number" />
              <pu-field-errors />
            </hlm-field>
          }
        </div>

        @if (has('service')) {
          <hlm-field>
            <label for="service" hlmFieldLabel>
              {{ 'monitor.edit.server.service' | transloco }}
            </label>
            <input
              id="service"
              autocomplete="off"
              formControlName="service"
              hlmInput
              placeholder="my.package.Service"
              type="text" />
            <p hlmFieldDescription>{{ 'monitor.edit.server.serviceHint' | transloco }}</p>
            <pu-field-errors />
          </hlm-field>
        }
        @if (has('database')) {
          <hlm-field>
            <label for="database" hlmFieldLabel>
              {{ 'monitor.edit.server.database' | transloco }}
            </label>
            <input
              id="database"
              autocomplete="off"
              formControlName="database"
              hlmInput
              type="text" />
            <p hlmFieldDescription>{{ 'monitor.edit.server.databaseHint' | transloco }}</p>
            <pu-field-errors pattern="monitor.edit.server.databaseInvalid" />
          </hlm-field>
        }
        @if (has('virtualHost')) {
          <hlm-field>
            <label for="virtualHost" hlmFieldLabel>
              {{ 'monitor.edit.server.virtualHost' | transloco }}
            </label>
            <input
              id="virtualHost"
              autocomplete="off"
              formControlName="virtualHost"
              hlmInput
              type="text" />
            <pu-field-errors />
          </hlm-field>
        }
        @if (has('username')) {
          <div class="grid gap-6 sm:grid-cols-2">
            <hlm-field>
              <label for="username" hlmFieldLabel>{{ 'general.username' | transloco }}</label>
              <input
                id="username"
                autocomplete="off"
                formControlName="username"
                hlmInput
                type="text" />
              <pu-field-errors />
            </hlm-field>
            <hlm-field>
              <label for="password" hlmFieldLabel>{{ 'general.password' | transloco }}</label>
              <div hlmInputGroup>
                <input
                  id="password"
                  [type]="showPasswordButton.type()"
                  autocomplete="off"
                  formControlName="password"
                  hlmInputGroupInput />
                <pu-password-show-button
                  #showPasswordButton
                  align="inline-end"
                  hlmInputGroupAddon />
              </div>
              <pu-field-errors />
            </hlm-field>
          </div>
        }
        @if (has('query')) {
          <hlm-field>
            <label for="query" hlmFieldLabel>{{ 'monitor.edit.server.query' | transloco }}</label>
            <textarea
              class="font-mono text-sm"
              id="query"
              cdkTextareaAutosize
              cdkAutosizeMinRows="2"
              cdkAutosizeMaxRows="12"
              formControlName="query"
              hlmTextarea
              placeholder="SELECT 1"></textarea>
            <p hlmFieldDescription>{{ 'monitor.edit.server.queryHint' | transloco }}</p>
            <pu-field-errors />
          </hlm-field>
        }

        @if (has('security')) {
          <hlm-field>
            <label for="security" hlmFieldLabel>
              {{ 'monitor.edit.server.security' | transloco }}
            </label>
            <hlm-select [itemToString]="securityLabel()" formControlName="security">
              <hlm-select-trigger class="w-full" buttonId="security">
                <hlm-select-value />
              </hlm-select-trigger>
              <hlm-select-content *hlmSelectPortal>
                @for (security of securities; track security) {
                  <hlm-select-item [value]="security">
                    {{ securityLabel()(security) }}
                  </hlm-select-item>
                }
              </hlm-select-content>
            </hlm-select>
          </hlm-field>
        }
        @if (has('tls')) {
          <pu-setting-row
            [label]="'monitor.edit.server.tls' | transloco"
            [hint]="'monitor.edit.server.tlsHint' | transloco"
            for="tls">
            <hlm-switch inputId="tls" formControlName="tls" />
          </pu-setting-row>
        }
        @if (isEncrypted()) {
          <pu-setting-row
            [label]="'monitor.edit.http.ignoreTLS' | transloco"
            [hint]="'monitor.edit.server.ignoreTLSHint' | transloco"
            for="ignoreTLS">
            <hlm-switch inputId="ignoreTLS" formControlName="ignoreTLS" />
          </pu-setting-row>
          @if (has('certificateValidDaysLeft')) {
            <pu-days-left-field
              [control]="$any(form.controls['certificateValidDaysLeft'])"
              inputId="certificateValidDaysLeft" />
          }
        }
      </div>
    }
  `,
  selector: 'pu-monitor-edit-form-server-data',
  imports: [
    ReactiveFormsModule,
    CdkTextareaAutosize,
    TranslocoPipe,
    DaysLeftField,
    FieldErrors,
    PasswordShowButton,
    SettingRow,
    HlmFieldImports,
    HlmInputImports,
    HlmInputGroupImports,
    HlmSelectImports,
    HlmSwitchImports,
    HlmTextareaImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorEditFormServerData {
  private readonly dataService = inject(MonitorEditFormDataService);

  readonly type = input.required<MonitorDataType>();

  protected readonly securities: SmtpSecurity[] = ['STARTTLS', 'TLS', 'NONE'];
  /** t(monitor.edit.server.securities.STARTTLS, monitor.edit.server.securities.TLS, monitor.edit.server.securities.NONE) */
  protected readonly securityLabel = injectLabel(
    (security: string) => `monitor.edit.server.securities.${security}`,
  );

  protected readonly form = computed<FormGroup>(() =>
    this.dataService.formCheckerFactory(this.type()),
  );
  protected readonly isEncrypted = toSignal(
    toObservable(this.form).pipe(
      switchMap((form) =>
        form.valueChanges.pipe(
          startWith(undefined),
          map(() => form.getRawValue() as {tls?: boolean; security?: SmtpSecurity}),
        ),
      ),
      map(({tls, security}) => tls || (security !== undefined && security !== 'NONE')),
    ),
  );

  protected has(field: string): boolean {
    return field in this.form().controls;
  }
}
