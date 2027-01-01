import {inject} from '@angular/core';
import {Component} from '@angular/core';

import {filter, map} from 'rxjs';

import {TranslocoPipe} from '@jsverse/transloco';
import {BrnDialogClose, BrnDialogRef, injectBrnDialogContext} from '@spartan-ng/brain/dialog';
import {ButtonVariants, HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmDialogImports, HlmDialogService} from '@spartan-ng/helm/dialog';
import {DfxAutofocus} from 'dfx-helper';

interface ConfirmDialogContext {
  title: string;
  description?: string;
  btnVariant?: ButtonVariants['variant'];
  /** What the button does, `Confirm` otherwise */
  confirmText?: string;
}

@Component({
  template: `
    <hlm-dialog-header>
      <h3 hlmDialogTitle>{{ title }}</h3>
      @if (description; as description) {
        <p hlmDialogDescription>{{ description }}</p>
      }
    </hlm-dialog-header>

    <hlm-dialog-footer class="mt-8">
      <button type="button" hlmBtn variant="outline" brnDialogClose>
        {{ 'general.cancel' | transloco }}
      </button>
      <button [variant]="btnVariant" (click)="confirm()" type="button" hlmBtn focus>
        {{ confirmText ?? ('general.confirm' | transloco) }}
      </button>
    </hlm-dialog-footer>
  `,
  selector: 'pu-confirm-dialog',
  host: {
    class: 'sm:max-w-[425px]',
  },
  imports: [TranslocoPipe, HlmDialogImports, HlmButtonImports, BrnDialogClose, DfxAutofocus],
})
class ConfirmDialog {
  private readonly _dialogRef = inject<BrnDialogRef<true>>(BrnDialogRef);
  private readonly _dialogContext = injectBrnDialogContext<ConfirmDialogContext>();

  protected readonly title = this._dialogContext.title;
  protected readonly description = this._dialogContext.description;
  protected readonly confirmText = this._dialogContext.confirmText;
  protected readonly btnVariant = this._dialogContext.btnVariant ?? 'default';

  public confirm() {
    this._dialogRef.close(true);
  }
}

export function injectConfirmDialog$() {
  const dialog = inject(HlmDialogService);

  return (title: string, description?: string) =>
    dialog
      .open(ConfirmDialog, {
        context: {
          title,
          description,
        } satisfies ConfirmDialogContext,
      })
      .closed$.pipe(filter((it): it is true => it === true));
}

export function injectConfirmDeleteDialog$() {
  const dialog = inject(HlmDialogService);

  return (title: string, description?: string, confirmText?: string) =>
    dialog
      .open(ConfirmDialog, {
        context: {
          title,
          description,
          btnVariant: 'destructive',
          confirmText,
        } satisfies ConfirmDialogContext,
      })
      .closed$.pipe(filter((it): it is true => it === true));
}

/** Also tells when the dialog was cancelled */
export function injectConfirmChoice$() {
  const dialog = inject(HlmDialogService);

  return (title: string, description?: string, confirmText?: string) =>
    dialog
      .open(ConfirmDialog, {
        context: {
          title,
          description,
          btnVariant: 'destructive',
          confirmText,
        } satisfies ConfirmDialogContext,
      })
      .closed$.pipe(map((it) => it === true));
}
