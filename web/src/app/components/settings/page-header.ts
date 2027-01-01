import {ChangeDetectionStrategy, Component, input} from '@angular/core';

/**
 * Top of every edit and settings page: the only `h1`, what the page is for and its actions.
 * Content with the attribute `media` is shown in front of the title, `badge` behind it and `action` on the right.
 */
@Component({
  template: `
    <div class="flex min-w-0 items-center gap-4">
      <ng-content select="[media]" />
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 class="text-2xl font-bold tracking-tight wrap-anywhere sm:text-3xl">{{ title() }}</h1>
          <ng-content select="[badge]" />
        </div>
        @if (description(); as description) {
          <p class="text-muted-foreground mt-1.5 max-w-prose text-sm sm:text-base">
            {{ description }}
          </p>
        }
      </div>
    </div>
    <div class="flex flex-wrap items-center gap-2 empty:hidden">
      <ng-content select="[action]" />
    </div>
  `,
  selector: 'pu-page-header',
  host: {class: 'mb-6 flex flex-wrap items-center justify-between gap-4'},
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly description = input<string>();
}
