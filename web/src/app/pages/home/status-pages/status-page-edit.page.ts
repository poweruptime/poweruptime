import {ChangeDetectionStrategy, Component, computed, inject, input, signal} from '@angular/core';
import {Router} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmAlertImports} from '@spartan-ng/helm/alert';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';
import {HlmTabsImports} from '@spartan-ng/helm/tabs';
import {linkedQueryParam} from 'ngxtension/linked-query-param';

import {PageHeader} from '@app/components/settings';
import {StatusPageEditForm} from '@app/components/status-page';
import {PublicStatusPagePage} from '@app/pages/public/public-status-page.page';
import {SelectedTeamStore, StatusPageEditStore} from '@app/services';
import {injectBreadcrumbName} from '@app/services/breadcrumb.service';

@Component({
  template: `
    <div class="mx-auto max-w-5xl">
      @if (!statusPageId()) {
        <pu-page-header
          [title]="'statusPage.edit.create' | transloco"
          [description]="'statusPage.edit.createDescription' | transloco" />
        <pu-status-page-edit-form
          [isSaving]="store.isPending()"
          [selectedTeamId]="selectedTeamStore.selectedTeamId()"
          [statusPage]="undefined"
          (discard)="leave()"
          (submitCreate)="store.create($event)" />
      } @else if (store.statusPage(); as statusPage) {
        <pu-page-header [title]="statusPage.name">
          <a
            [href]="'/public/s/' + statusPage.slug"
            action
            hlmBtn
            target="_blank"
            variant="outline">
            <ng-icon class="text-[length:--spacing(4)]" name="bootstrapBoxArrowUpRight" />
            {{ 'statusPage.edit.open' | transloco }}
          </a>
        </pu-page-header>
        <hlm-tabs
          class="w-full gap-6"
          [tab]="tab()"
          (tabActivated)="
            tab.set($event); $event === 'preview' ? publicStatusPagePage.reload() : undefined
          ">
          <hlm-tabs-list [attr.aria-label]="statusPage.name">
            <button class="gap-1.5 px-3" hlmTabsTrigger="edit" type="button">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPencil" />
              {{ 'general.edit' | transloco }}
            </button>
            <button class="gap-1.5 px-3" hlmTabsTrigger="preview" type="button">
              <ng-icon class="text-[length:--spacing(4)]" name="lucideEye" />
              {{ 'general.preview' | transloco }}
            </button>
          </hlm-tabs-list>
          <div hlmTabsContent="edit">
            @if (isReadonly() && selectedTeamStore.selectedTeamId()) {
              <div class="mb-6" hlmAlert>
                <ng-icon name="bootstrapLock" />
                <p hlmAlertDescription>{{ 'statusPage.edit.memberHint' | transloco }}</p>
              </div>
            }
            <!-- A new form for every saved state, so that nothing of the old one is left -->
            @for (state of [saved()]; track state) {
              <pu-status-page-edit-form
                [isSaving]="store.isPending()"
                [readonly]="state.readonly"
                [selectedTeamId]="selectedTeamStore.selectedTeamId()"
                [statusPage]="state.statusPage"
                (discard)="version.set(version() + 1)"
                (remove)="store.delete(statusPage)"
                (submitUpdate)="store.update($event)" />
            }
          </div>
          <div hlmTabsContent="preview">
            <p class="text-muted-foreground mb-4 text-sm">
              {{ 'statusPage.edit.previewHint' | transloco }}
            </p>
            <div class="bg-background rounded-xl border p-4 sm:p-8">
              <pu-public-status-page-page
                #publicStatusPagePage
                [statusPageSlug]="statusPage.slug"
                preview />
            </div>
          </div>
        </hlm-tabs>
      } @else {
        <div class="grid gap-6">
          <hlm-skeleton class="h-10 w-full max-w-md" />
          <hlm-skeleton class="h-72 w-full rounded-xl" />
          <hlm-skeleton class="h-56 w-full rounded-xl" />
        </div>
      }
    </div>
  `,
  selector: 'pu-status-page-edit-page',
  providers: [StatusPageEditStore],
  imports: [
    TranslocoPipe,
    NgIcon,
    PageHeader,
    PublicStatusPagePage,
    StatusPageEditForm,
    HlmAlertImports,
    HlmButtonImports,
    HlmSkeletonImports,
    HlmTabsImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusPageEditPage {
  private readonly router = inject(Router);
  protected readonly selectedTeamStore = inject(SelectedTeamStore);
  protected readonly store = inject(StatusPageEditStore);

  readonly statusPageId = input<string>();

  protected readonly tab = linkedQueryParam<string>('tab', {
    defaultValue: 'edit',
    queryParamsHandling: 'replace',
  });
  protected readonly isReadonly = computed(
    () => this.selectedTeamStore.selectedTeam()?.role !== 'ADMIN',
  );
  protected readonly version = signal(0);
  protected readonly saved = computed(() => ({
    statusPage: this.store.statusPage(),
    version: this.version(),
    // The role may be known later than the record, and a locked form is not unlocked again
    readonly: this.isReadonly(),
  }));

  constructor() {
    this.store.loadById(this.statusPageId);
    injectBreadcrumbName(() => (this.statusPageId() ? this.store.statusPage()?.name : undefined));
  }

  protected leave() {
    void this.router.navigate(['/t', this.selectedTeamStore.selectedTeamId(), 'status-pages']);
  }
}
