import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {NonNullableFormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';

import {TranslocoPipe, translate} from '@jsverse/transloco';
import {tapResponse} from '@ngrx/operators';
import {BrnDialogClose, BrnDialogRef, injectBrnDialogContext} from '@spartan-ng/brain/dialog';
import {toast} from '@spartan-ng/brain/sonner';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmDialogImports} from '@spartan-ng/helm/dialog';
import {HlmInputImports} from '@spartan-ng/helm/input';

import {BackendType, Database} from '@app/api';
import {injectIsValid} from '@app/form';
import {ApiTokensStore} from '@app/services';

export interface ApiTokenRenameDialogContext {
  apiTokensStore: InstanceType<typeof ApiTokensStore>;
  apiToken: BackendType['ApiTokenResponse'];
}

@Component({
  template: `
    <hlm-dialog-header>
      <h3 hlmDialogTitle>{{ 'apiToken.rename' | transloco }}</h3>
    </hlm-dialog-header>
    <form class="mt-4" id="api-token-rename-form" [formGroup]="form" (ngSubmit)="submit()">
      <input
        class="w-full"
        [attr.aria-label]="'general.name' | transloco"
        hlmInput
        formControlName="name"
        autocomplete="off" />
    </form>
    <hlm-dialog-footer class="mt-6">
      <button type="button" hlmBtn variant="outline" brnDialogClose>
        {{ 'general.cancel' | transloco }}
      </button>
      <button
        [disabled]="!isValid() || pending()"
        hlmBtn
        type="submit"
        form="api-token-rename-form">
        {{ 'general.save' | transloco }}
      </button>
    </hlm-dialog-footer>
  `,
  host: {
    class: 'sm:max-w-[425px]',
  },
  selector: 'pu-api-token-rename-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    BrnDialogClose,
    HlmButtonImports,
    HlmDialogImports,
    HlmInputImports,
  ],
})
export class ApiTokenRenameDialog {
  private readonly dialogRef = inject(BrnDialogRef);
  private readonly context = injectBrnDialogContext<ApiTokenRenameDialogContext>();

  protected readonly pending = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: [
      this.context.apiToken.name,
      [
        Validators.required,
        Validators.minLength(Database.MIN_NAME_LENGTH),
        Validators.maxLength(Database.MAX_NAME_LENGTH),
      ],
    ],
  });
  protected readonly isValid = injectIsValid(this.form);

  protected submit(): void {
    if (this.pending() || !this.isValid()) {
      return;
    }

    this.pending.set(true);
    this.context.apiTokensStore
      .rename({id: this.context.apiToken.id, name: this.form.getRawValue().name})
      .pipe(
        tapResponse({
          next: () => {
            this.context.apiTokensStore.reload();
            this.dialogRef.close();
          },
          error: () => void toast.error(translate('apiToken.renameError')),
          finalize: () => this.pending.set(false),
        }),
      )
      .subscribe();
  }
}
