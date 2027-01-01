import {ChangeDetectionStrategy, Component, booleanAttribute, input, output} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmSpinnerImports} from '@spartan-ng/helm/spinner';

/**
 * Stays at the bottom of every edit page. Incomplete forms can be submitted as well, because the form then shows what
 * is missing. More buttons are projected behind the main one, and an element with `summary` above the status.
 */
@Component({
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <button
        [attr.form]="form()"
        [disabled]="saving() || disabled() || (!creating() && !changed())"
        [id]="submitId()"
        hlmBtn
        type="submit">
        @if (saving()) {
          <hlm-spinner />
        }
        {{ submitText() ?? ('general.save' | transloco) }}
      </button>
      <ng-content />
      @if (creating() || changed()) {
        <button [disabled]="saving()" (click)="discard.emit()" hlmBtn type="button" variant="ghost">
          {{ (creating() ? 'general.cancel' : 'form.discard') | transloco }}
        </button>
      }
    </div>
    <div class="grid gap-0.5 text-sm">
      <ng-content select="[summary]" />
      <p class="text-muted-foreground flex items-center gap-2" aria-live="polite">
        @if (!creating()) {
          @if (changed()) {
            <span class="size-2 shrink-0 rounded-full bg-amber-500"></span>
            {{ 'form.unsaved' | transloco }}
          } @else {
            {{ 'form.allSaved' | transloco }}
          }
        }
      </p>
    </div>
  `,
  selector: 'pu-save-bar',
  // The buttons are on the left because toasts cover the bottom right corner.
  // 1px wider on both sides, because cards draw their border outside of their box.
  host: {
    class:
      'bg-background/95 sticky bottom-(--sticky-bottom,0px) z-10 -mx-px mt-6 flex flex-col-reverse gap-x-6 gap-y-2 border-t px-px py-4 backdrop-blur sm:flex-row sm:items-center',
  },
  imports: [TranslocoPipe, HlmButtonImports, HlmSpinnerImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SaveBar {
  readonly creating = input(false, {transform: booleanAttribute});
  readonly changed = input(false, {transform: booleanAttribute});
  readonly saving = input(false, {transform: booleanAttribute});
  /** While something is missing that the user can't add, for example because it is loading */
  readonly disabled = input(false, {transform: booleanAttribute});
  readonly submitText = input<string>();
  /** The id of the form, because the bar is outside of it */
  readonly form = input('form');
  readonly submitId = input('form-submit');

  /** Leave the page or go back to the saved values */
  readonly discard = output();
}
