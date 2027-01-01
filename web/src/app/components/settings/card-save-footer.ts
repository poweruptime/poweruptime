import {ChangeDetectionStrategy, Component, booleanAttribute, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmButtonImports} from '@spartan-ng/helm/button';

/** Saves the form around it. Used on settings pages, where every card is saved on its own. */
@Component({
  template: `
    <p class="text-muted-foreground text-sm" aria-live="polite">
      @if (changed()) {
        <span class="inline-flex items-center gap-2">
          <span class="size-2 shrink-0 rounded-full bg-amber-500"></span>
          {{ 'form.unsaved' | transloco }}
        </span>
      } @else {
        {{ hint() }}
      }
    </p>
    <button [disabled]="!changed() || disabled()" hlmBtn size="sm" type="submit">
      {{ text() ?? ('general.save' | transloco) }}
    </button>
  `,
  selector: 'pu-card-save-footer',
  host: {
    class:
      'bg-muted/40 flex flex-wrap items-center justify-between gap-3 border-t px-6 py-3 min-h-14',
  },
  imports: [TranslocoPipe, HlmButtonImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardSaveFooter {
  readonly changed = input.required<boolean>();
  readonly disabled = input(false, {transform: booleanAttribute});
  readonly text = input<string>();
  readonly hint = input<string>();
}
