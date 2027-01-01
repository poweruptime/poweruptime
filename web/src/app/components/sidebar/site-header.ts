import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmBreadcrumbImports} from '@spartan-ng/helm/breadcrumb';
import {HlmSeparatorImports} from '@spartan-ng/helm/separator';
import {HlmSidebarImports, HlmSidebarService} from '@spartan-ng/helm/sidebar';

import {BreadcrumbService, ChangelogStore, ProfileStore} from '@app/services';

import {ChangelogBadge} from './changelog-badge';
import {VersionCheckBadge} from './version-check-badge';

@Component({
  template: `
    <header class="flex h-16 shrink-0 items-center justify-between gap-4">
      <div class="flex min-w-0 items-center gap-2 sm:px-2">
        <!-- The directive adds the icon and the text -->
        <!-- eslint-disable-next-line @angular-eslint/template/elements-content -->
        <button
          id="sidebar-trigger"
          [attr.data-sidebar-open]="isSidebarOpen()"
          [srOnlyText]="'nav.toggle' | transloco"
          type="button"
          hlmSidebarTrigger></button>
        @let _breadcrumbs = breadcrumbs();

        @if (_breadcrumbs.length > 0) {
          <hlm-separator
            class="me-2 data-vertical:h-4 data-vertical:self-center"
            orientation="vertical" />
          <nav class="min-w-0" [aria-label]="'nav.breadcrumbs' | transloco" hlmBreadcrumb>
            <ol class="flex-nowrap" hlmBreadcrumbList>
              @for (breadcrumb of _breadcrumbs; track breadcrumb.url) {
                <!-- Phones only have space for the current page and the one above it -->
                @let isHidden = $index < _breadcrumbs.length - 2;
                <li
                  class="min-w-0"
                  [class.max-sm:hidden]="isHidden"
                  [class.shrink-0]="breadcrumb.label && !$last"
                  hlmBreadcrumbItem>
                  @let text = breadcrumb.label ? (breadcrumb.label | transloco) : breadcrumb.text;
                  @if ($last) {
                    <span class="truncate" hlmBreadcrumbPage>{{ text }}</span>
                  } @else {
                    <a class="truncate" [link]="breadcrumb.url" hlmBreadcrumbLink>{{ text }}</a>
                  }
                </li>
                @if (!$last) {
                  <li class="shrink-0" [class.max-sm:hidden]="isHidden" hlmBreadcrumbSeparator></li>
                }
              }
            </ol>
          </nav>
        }
      </div>

      <div class="flex shrink-0 items-center gap-2 sm:px-2">
        @if (changelogStore.newVersionChangelogAvailable()) {
          <pu-changelog-badge />
        } @else {
          @let _profileRole = profileRole();
          @defer (when _profileRole === 'ADMIN') {
            @if (_profileRole === 'ADMIN') {
              <pu-version-check-badge />
            }
          }
        }
      </div>
    </header>
  `,
  selector: 'pu-site-header-inset',
  imports: [
    HlmSidebarImports,
    HlmSeparatorImports,
    HlmBreadcrumbImports,
    TranslocoPipe,
    VersionCheckBadge,
    ChangelogBadge,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteHeader {
  protected readonly changelogStore = inject(ChangelogStore);

  protected readonly breadcrumbs = inject(BreadcrumbService).breadcrumbs;
  protected readonly profileRole = inject(ProfileStore).role;
  private readonly sidebar = inject(HlmSidebarService);
  protected readonly isSidebarOpen = computed(() =>
    this.sidebar.isMobile() ? this.sidebar.openMobile() : this.sidebar.open(),
  );
}
