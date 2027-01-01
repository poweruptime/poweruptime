import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {NonNullableFormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {BrnInputOtpImports} from '@spartan-ng/brain/input-otp';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmInputOtpImports} from '@spartan-ng/helm/input-otp';
import {QRCodeComponent} from 'dfx-qrcode';

import {Database} from '@app/api';
import {injectIsValid} from '@app/form';
import {MFAEditStore, ProfileStore} from '@app/services';

import {CopyIconButton} from '../../copy-icon-button';

@Component({
  template: `
    @let secret = mfaEditStore.base32Secret() ?? '';
    <ol class="grid gap-8 md:grid-cols-2">
      <li>
        <h3 class="font-medium">1. {{ 'mfa.confirm.scan' | transloco }}</h3>
        <p class="text-muted-foreground mt-1 mb-4">{{ 'mfa.confirm.description' | transloco }}</p>
        <!-- Readers need a light background, in the dark theme too -->
        <div class="inline-block rounded-md border bg-white p-4">
          <qrcode
            [data]="'otpauth://totp/' + email() + '?issuer=poweruptime&secret=' + secret"
            margin="0" />
        </div>
        <p class="text-muted-foreground mt-4">{{ 'mfa.confirm.manual' | transloco }}</p>
        <div class="mt-1 flex items-center gap-1">
          <code class="font-mono break-all">{{ secret }}</code>
          <pu-copy-icon-button [content]="secret" />
        </div>
      </li>
      <li>
        <h3 class="font-medium">2. {{ 'mfa.confirm.label' | transloco }}</h3>
        <p class="text-muted-foreground mt-1 mb-4">{{ 'mfa.confirm.hint' | transloco }}</p>
        <form
          class="flex flex-col items-start gap-4"
          [formGroup]="confirmFormGroup"
          (ngSubmit)="mfaEditStore.confirm(confirmFormGroup.getRawValue())">
          <hlm-input-otp length="6" formControlName="code" inputClass="disabled:cursor-not-allowed">
            <div hlmInputOtpGroup>
              <hlm-input-otp-slot index="0" />
              <hlm-input-otp-slot index="1" />
              <hlm-input-otp-slot index="2" />
            </div>
            <hlm-input-otp-separator />
            <div hlmInputOtpGroup>
              <hlm-input-otp-slot index="3" />
              <hlm-input-otp-slot index="4" />
              <hlm-input-otp-slot index="5" />
            </div>
          </hlm-input-otp>

          <div class="flex flex-wrap gap-2">
            <button
              [disabled]="!confirmFormGroupValid() || mfaEditStore.isPending()"
              hlmBtn
              type="submit">
              {{ 'mfa.confirm.confirm' | transloco }}
            </button>
            <button (click)="mfaEditStore.cancelSetup()" hlmBtn type="button" variant="ghost">
              {{ 'general.cancel' | transloco }}
            </button>
          </div>
        </form>
      </li>
    </ol>
  `,
  selector: 'pu-mfa-confirm',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    QRCodeComponent,
    ReactiveFormsModule,
    CopyIconButton,
    TranslocoPipe,
    HlmInputOtpImports,
    BrnInputOtpImports,
    HlmButtonImports,
  ],
})
export class MFAConfirm {
  readonly mfaEditStore = inject(MFAEditStore);
  readonly email = inject(ProfileStore).email;

  readonly confirmFormGroup = inject(NonNullableFormBuilder).group({
    code: [
      '',
      [
        Validators.required,
        Validators.minLength(6),
        Validators.maxLength(6),
        Validators.pattern(Database.INTEGER_REGEX),
      ],
    ],
  });
  readonly confirmFormGroupValid = injectIsValid(this.confirmFormGroup);
}
