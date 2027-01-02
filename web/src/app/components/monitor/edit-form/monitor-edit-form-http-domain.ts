import {DatePipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {toObservable, toSignal} from '@angular/core/rxjs-interop';
import {ReactiveFormsModule} from '@angular/forms';

import {catchError, of, startWith, switchMap, timer} from 'rxjs';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';

import {injectAPI} from '@app/api';
import {FormSection, SettingRow} from '@app/components/settings';

import {DaysLeftField} from './days-left-field';
import {MonitorEditFormDataService} from './monitor-edit-form-data.service';

function hostOf(url: string): string | undefined {
  try {
    return new URL(url).hostname || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Not every registry tells when a domain expires, so this shows in advance what the monitor will know.
 *
 * t(monitor.edit.http.domain.status.KNOWN, monitor.edit.http.domain.status.NO_DOMAIN,
 * monitor.edit.http.domain.status.NOT_PUBLISHED, monitor.edit.http.domain.status.NOT_FOUND,
 * monitor.edit.http.domain.status.UNREACHABLE)
 */
// i(bootstrapGlobe)
@Component({
  template: `
    <pu-form-section
      [title]="'monitor.edit.http.domain.title' | transloco"
      [description]="'monitor.edit.http.domain.description' | transloco"
      [formGroup]="form"
      icon="bootstrapGlobe">
      <div hlmFieldGroup>
        <pu-setting-row
          [label]="'monitor.edit.http.domain.expiry' | transloco"
          [hint]="'monitor.edit.http.domain.expiryHint' | transloco"
          for="domainExpiry">
          <hlm-switch inputId="domainExpiry" formControlName="domainExpiry" />
        </pu-setting-row>
        @if (isOn()) {
          <p id="domainExpiryStatus" hlmFieldDescription role="status">
            @if (expiry(); as expiry) {
              {{
                'monitor.edit.http.domain.status.' + expiry.status
                  | transloco
                    : {domain: expiry.domain, date: (expiry.expiresAt | date: 'dd.MM.yyyy')}
              }}
            }
          </p>
          <pu-days-left-field
            [control]="form.controls.domainValidDaysLeft"
            inputId="domainValidDaysLeft" />
        }
      </div>
    </pu-form-section>
  `,
  selector: 'pu-monitor-edit-form-http-domain',
  host: {class: 'block'},
  imports: [
    ReactiveFormsModule,
    DatePipe,
    TranslocoPipe,
    DaysLeftField,
    FormSection,
    SettingRow,
    HlmFieldImports,
    HlmSwitchImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorEditFormHttpDomain {
  private readonly api = injectAPI();
  protected readonly form = inject(MonitorEditFormDataService).httpDataFormGroup;

  protected readonly isOn = toSignal(this.form.controls.domainExpiry.valueChanges, {
    initialValue: this.form.controls.domainExpiry.value,
  });
  private readonly url = toSignal(this.form.controls.url.valueChanges, {
    initialValue: this.form.controls.url.value,
  });
  /** Only the host, so that the rest of the address doesn't cause any requests */
  private readonly host = computed(() => (this.isOn() ? hostOf(this.url()) : undefined));

  protected readonly expiry = toSignal(
    toObservable(this.host).pipe(
      switchMap((host) =>
        // The next letter starts it again
        timer(500).pipe(
          switchMap(() =>
            host
              ? this.api.get('/v1/monitor/domain-expiry', {params: {query: {host}}})
              : of(undefined),
          ),
          // It is only a hint, the monitor can be saved without it
          catchError(() => of(undefined)),
          startWith(undefined),
        ),
      ),
    ),
  );
}
