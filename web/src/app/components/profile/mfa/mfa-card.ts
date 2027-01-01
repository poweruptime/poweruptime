import {ChangeDetectionStrategy, Component, inject} from '@angular/core';

import {TranslocoPipe, TranslocoService} from '@jsverse/transloco';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';

import {injectConfirmDeleteDialog$} from '@app/components/_dialog/confirm-dialog';
import {SettingsCard} from '@app/components/settings';
import {MFAEditStore} from '@app/services';

import {MFABackupCodes} from './mfa-backup-codes';
import {MFAConfirm} from './mfa-confirm';

/** The second factor: off, being set up, on, and its backup codes, which are only shown once */
@Component({
  template: `
    @let state = store.state();
    <pu-settings-card
      [title]="'mfa.mfa' | transloco"
      [description]="'mfa.description' | transloco"
      icon="bootstrapShieldLock">
      @if (state) {
        <span
          [class]="
            state === 'ENABLED'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
              : 'bg-muted text-muted-foreground'
          "
          action
          hlmBadge
          variant="secondary">
          {{ (state === 'ENABLED' ? 'general.on' : 'general.off') | transloco }}
        </span>
      }

      @switch (state) {
        @case ('DISABLED') {
          <div class="flex flex-wrap items-center justify-between gap-4">
            <p class="max-w-prose">{{ 'mfa.disabled.description' | transloco }}</p>
            <button
              id="mfa-setup"
              [disabled]="store.isPending()"
              (click)="store.setup()"
              hlmBtn
              type="button">
              {{ 'mfa.disabled.setup' | transloco }}
            </button>
          </div>
        }
        @case ('CONFIRM') {
          <pu-mfa-confirm />
        }
        @case ('ENABLED') {
          @if (store.backupCodes(); as backupCodes) {
            <pu-mfa-backup-codes [backupCodes]="backupCodes" (done)="store.setDone()" />
          } @else {
            <div class="flex flex-wrap items-center justify-between gap-4">
              <p class="max-w-prose">{{ 'mfa.enabled.description' | transloco }}</p>
              <button
                id="mfa-disable"
                [disabled]="store.isPending()"
                (click)="disable()"
                hlmBtn
                type="button"
                variant="outline">
                {{ 'mfa.enabled.disable' | transloco }}
              </button>
            </div>
          }
        }
        @default {
          <hlm-skeleton class="h-9 w-full" />
        }
      }
    </pu-settings-card>
  `,
  selector: 'pu-mfa-card',
  providers: [MFAEditStore],
  imports: [
    TranslocoPipe,
    SettingsCard,
    MFAConfirm,
    MFABackupCodes,
    HlmBadgeImports,
    HlmButtonImports,
    HlmSkeletonImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MFACard {
  private readonly transloco = inject(TranslocoService);
  private readonly confirmDialog$ = injectConfirmDeleteDialog$();
  protected readonly store = inject(MFAEditStore);

  protected disable() {
    this.confirmDialog$(
      this.transloco.translate('mfa.enabled.confirm'),
      this.transloco.translate('mfa.enabled.confirmDescription'),
    ).subscribe(() => this.store.delete());
  }
}
