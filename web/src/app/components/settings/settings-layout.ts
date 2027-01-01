import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {RouterLink, RouterLinkActive} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';

export interface SettingsNavItem {
  /** Translation key */
  label: string;
  icon: string;
  link: string;
  /** For the first page of an area, whose path is the start of all others */
  exact?: boolean;
}

/**
 * Settings that are split into pages: their navigation is next to the content, or above it if there is less space.
 * Content with the attribute `header` is shown above both.
 */
@Component({
  template: `
    <ng-content select="[header]" />
    <div class="grid gap-6 @3xl:grid-cols-[12rem_minmax(0,1fr)] @3xl:gap-10">
      <nav
        class="-mx-1 flex [scrollbar-width:none] gap-1 self-start overflow-x-auto border-b px-1 pb-2 @3xl:sticky @3xl:top-4 @3xl:flex-col @3xl:overflow-visible @3xl:border-0 @3xl:p-1"
        [attr.aria-label]="label()">
        @for (item of items(); track item.link) {
          <a
            class="text-muted-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground justify-start"
            [routerLink]="item.link"
            [routerLinkActiveOptions]="{exact: item.exact ?? false}"
            ariaCurrentWhenActive="page"
            hlmBtn
            routerLinkActive
            variant="ghost">
            <ng-icon class="text-[length:--spacing(4)]" [name]="item.icon" />
            {{ item.label | transloco }}
          </a>
        }
      </nav>
      <div class="grid min-w-0 content-start gap-6"><ng-content /></div>
    </div>
  `,
  selector: 'pu-settings-layout',
  host: {class: 'mx-auto block max-w-6xl pb-8 @container'},
  imports: [RouterLink, RouterLinkActive, TranslocoPipe, NgIcon, HlmButtonImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsLayout {
  readonly items = input.required<readonly SettingsNavItem[]>();
  readonly label = input.required<string>();
}
