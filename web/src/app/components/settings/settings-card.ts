import {ChangeDetectionStrategy, Component, booleanAttribute, input} from '@angular/core';

import {NgIcon} from '@ng-icons/core';
import {HlmCardImports} from '@spartan-ng/helm/card';

/**
 * One topic of a settings page. Content with the attribute `action` is shown next to the title and `footer` below the
 * content, for example the button that saves this card.
 */
@Component({
  template: `
    <section
      class="gap-0 py-0"
      [attr.aria-labelledby]="titleId"
      [class.ring-destructive/40]="destructive()"
      hlmCard>
      <div class="flex flex-wrap items-start justify-between gap-4 px-6 py-5">
        <div class="flex min-w-0 items-start gap-3">
          @if (icon(); as icon) {
            <div
              class="bg-muted text-muted-foreground grid size-9 shrink-0 place-items-center rounded-lg"
              [class]="destructive() ? 'bg-destructive/10 text-destructive' : ''">
              <ng-icon class="text-[length:--spacing(4.5)]" [name]="icon" />
            </div>
          }
          <div class="min-w-0">
            <h2 class="text-base leading-6 font-semibold" [id]="titleId">{{ title() }}</h2>
            @if (description(); as description) {
              <p class="text-muted-foreground mt-0.5 text-sm">{{ description }}</p>
            }
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2 empty:hidden">
          <ng-content select="[action]" />
        </div>
      </div>
      <div class="border-t px-6 py-6 empty:hidden" [class.px-0]="flush()" [class.py-0]="flush()">
        <ng-content />
      </div>
      <ng-content select="[footer]" />
    </section>
  `,
  selector: 'pu-settings-card',
  host: {class: 'block min-w-0'},
  imports: [HlmCardImports, NgIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsCard {
  private static nextId = 0;

  readonly title = input.required<string>();
  readonly description = input<string>();
  readonly icon = input<string>();
  readonly destructive = input(false, {transform: booleanAttribute});
  /** Tables reach to the border */
  readonly flush = input(false, {transform: booleanAttribute});

  protected readonly titleId = `settings-card-${SettingsCard.nextId++}`;
}
