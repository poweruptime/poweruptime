import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {RouterLink} from '@angular/router';

import {HlmPaginator, HlmPaginatorImports} from '@dafnik/paginator';
import {HlmSort, HlmSortImports} from '@dafnik/sort';
import {HlmDataTableImports} from '@dafnik/table';
import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmAlertImports} from '@spartan-ng/helm/alert';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmCheckboxImports} from '@spartan-ng/helm/checkbox';
import {HlmDialogService} from '@spartan-ng/helm/dialog';
import {HlmTableContainer} from '@spartan-ng/helm/table';

import {BackendType} from '@app/api';
import {TableLoadingBar} from '@app/components/table-loading-bar';
import {RelativeTimeWithTooltip} from '@app/pipes';
import {ApiTokensStore, InfoStore, ProfileStore} from '@app/services';
import {trackBy} from '@app/util';

import {ApiTokenCreateDialog, ApiTokenCreateDialogContext} from './api-token-create-dialog';
import {ApiTokenRenameDialog, ApiTokenRenameDialogContext} from './api-token-rename-dialog';

const DATE_FORMAT = 'yyyy.MM.dd HH:mm:ss';

/** Shows the tokens of a team, or the ones of the user if no team is given */
@Component({
  template: `
    <section class="flex flex-col gap-6" id="api-tokens" hlmCard>
      <div hlmCardHeader>
        <h3 hlmCardTitle>{{ 'apiToken.title' | transloco }}</h3>
        <p hlmCardDescription>
          {{ (teamId() ? 'apiToken.teamDescription' : 'apiToken.description') | transloco }}
        </p>
      </div>
      <div class="grid gap-2" hlmCardContent>
        @if (isCreationDisabled()) {
          <hlm-alert class="mb-2" id="api-token-creation-disabled">
            <ng-icon name="lucideCircleAlert" />
            @if (isSystemAdmin()) {
              <h4 hlmAlertTitle>{{ 'apiToken.creationDisabled.adminTitle' | transloco }}</h4>
              <p hlmAlertDescription>
                {{ 'apiToken.creationDisabled.adminDescription' | transloco }}
                <a routerLink="/settings">{{ 'nav.instanceSettings' | transloco }}</a>
              </p>
            } @else {
              <h4 hlmAlertTitle>{{ 'apiToken.creationDisabled.title' | transloco }}</h4>
              <p hlmAlertDescription>{{ 'apiToken.creationDisabled.description' | transloco }}</p>
            }
          </hlm-alert>
        }
        <div class="flex flex-wrap gap-2">
          @if (canCreate() && isAllowedToCreate()) {
            <button id="api-token-create" (click)="openCreateDialog()" type="button" hlmBtn>
              <ng-icon class="text-[length:--spacing(4)]" name="lucideKey" />
              {{ 'apiToken.create' | transloco }}
            </button>
          }
          <button
            id="api-token-revoke-selection"
            [disabled]="!store.hasValue()"
            (click)="store.revokeSelection()"
            type="button"
            variant="secondary"
            hlmBtn>
            <ng-icon class="text-[length:--spacing(4)]" name="bootstrapTrashFill" />
            {{ 'apiToken.revokeSelection.revokeSelection' | transloco }}
          </button>
          <button
            id="api-token-revoke-all"
            [disabled]="!store.totalElements()"
            (click)="store.revokeAll()"
            type="button"
            variant="secondary"
            hlmBtn>
            <ng-icon class="text-[length:--spacing(4)]" name="bootstrapTrashFill" />
            {{ 'apiToken.revokeAll.revokeAll' | transloco }}
          </button>
        </div>

        <div class="overflow-hidden">
          <div hlmTableContainer>
            <table
              [dataSource]="store.entities()"
              [hlmSortActive]="store.sortBy()"
              [hlmSortDirection]="store.sortDirection()"
              [trackBy]="trackBy"
              hlm-data-table
              hlmSort>
              <!-- Checkbox Column -->
              <ng-container hlmColumnDef="select">
                <th *hlmHeaderCellDef hlm-header-cell>
                  <hlm-checkbox
                    [aria-label]="'apiToken.selectAll' | transloco"
                    [checked]="store.isAllSelected()"
                    [indeterminate]="store.hasValue() && !store.isAllSelected()"
                    (checkedChange)="store.toggleAll()" />
                </th>
                <td *hlmCellDef="let row" hlm-cell>
                  <hlm-checkbox
                    [aria-label]="'apiToken.select' | transloco: {name: row.name}"
                    [checked]="store.isSelected(row)"
                    (checkedChange)="store.toggle(row)" />
                </td>
              </ng-container>

              <ng-container hlmColumnDef="name">
                <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                  {{ 'general.name' | transloco }}
                </th>
                <td *hlmCellDef="let element" hlm-cell>
                  <div class="flex flex-col gap-1 py-1">
                    <span class="font-medium">{{ element.name }}</span>
                    <div class="flex flex-wrap gap-1">
                      @for (scope of element.scopes; track scope) {
                        <span class="font-mono" hlmBadge variant="secondary">{{ scope }}</span>
                      }
                    </div>
                  </div>
                </td>
              </ng-container>

              <ng-container hlmColumnDef="team.name">
                <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                  {{ 'general.team' | transloco }}
                </th>
                <td *hlmCellDef="let element" hlm-cell>{{ element.team.name }}</td>
              </ng-container>

              <ng-container hlmColumnDef="user.name">
                <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                  {{ 'general.user' | transloco }}
                </th>
                <td *hlmCellDef="let element" hlm-cell>{{ element.user.name }}</td>
              </ng-container>

              <ng-container hlmColumnDef="lastUsedAt">
                <th class="whitespace-nowrap" *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                  {{ 'profile.sessions.lastUsed' | transloco }}
                </th>
                <td class="whitespace-nowrap" *hlmCellDef="let element" hlm-cell>
                  @if (element.lastUsedAt; as lastUsedAt) {
                    <pu-relative-time [value]="lastUsedAt" [format]="dateFormat" />
                  } @else {
                    {{ 'apiToken.neverUsed' | transloco }}
                  }
                </td>
              </ng-container>

              <ng-container hlmColumnDef="expiresAt">
                <th class="whitespace-nowrap" *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                  {{ 'apiToken.expiresAt' | transloco }}
                </th>
                <td class="whitespace-nowrap" *hlmCellDef="let element" hlm-cell>
                  @if (!element.expiresAt) {
                    {{ 'apiToken.expiry.never' | transloco }}
                  } @else if (isExpired(element)) {
                    <span hlmBadge variant="destructive">{{ 'apiToken.expired' | transloco }}</span>
                  } @else {
                    <pu-relative-time [value]="element.expiresAt" [format]="dateFormat" />
                  }
                </td>
              </ng-container>

              <ng-container hlmColumnDef="createdAt">
                <th class="whitespace-nowrap" *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                  {{ 'general.createdAt' | transloco }}
                </th>
                <td class="whitespace-nowrap" *hlmCellDef="let element" hlm-cell>
                  <pu-relative-time [value]="element.createdAt" [format]="dateFormat" />
                </td>
              </ng-container>

              <ng-container hlmColumnDef="actions">
                <th *hlmHeaderCellDef hlm-header-cell></th>
                <td class="text-end whitespace-nowrap" *hlmCellDef="let element" hlm-cell>
                  @if (!teamId()) {
                    <button
                      [attr.aria-label]="'apiToken.rename' | transloco"
                      (click)="openRenameDialog(element)"
                      type="button"
                      size="icon"
                      variant="ghost"
                      hlmBtn>
                      <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPencilSquare" />
                    </button>
                  }
                  <button
                    [attr.aria-label]="'apiToken.revoke.revoke' | transloco"
                    (click)="store.revoke(element.id)"
                    type="button"
                    size="icon"
                    variant="ghost"
                    hlmBtn>
                    <ng-icon class="text-[length:--spacing(4)]" name="bootstrapTrashFill" />
                  </button>
                </td>
              </ng-container>

              <tr *hlmHeaderRowDef="store.columnsToDisplay()" hlm-header-row></tr>
              <tr *hlmRowDef="let row; columns: store.columnsToDisplay()" hlm-row></tr>
            </table>
          </div>
        </div>

        <pu-table-loading-bar [loading]="store.isPending()" />

        @if (store.isEmpty()) {
          <div class="mt-2 w-full text-center">{{ 'apiToken.empty' | transloco }}</div>
        }

        <hlm-paginator
          [pageSizeOptions]="[10, 20, 50, 100, 200]"
          [pageSize]="store.size()"
          [pageIndex]="store.page()"
          [length]="store.totalElements()"
          showFirstLastButtons />
      </div>
    </section>
  `,
  selector: 'pu-api-token-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ApiTokensStore],
  imports: [
    RouterLink,
    TableLoadingBar,
    RelativeTimeWithTooltip,
    TranslocoPipe,
    NgIcon,
    HlmTableContainer,
    HlmDataTableImports,
    HlmSortImports,
    HlmPaginatorImports,
    HlmAlertImports,
    HlmBadgeImports,
    HlmButtonImports,
    HlmCardImports,
    HlmCheckboxImports,
  ],
})
export class ApiTokenTable {
  private readonly dialog = inject(HlmDialogService);
  private readonly infoStore = inject(InfoStore);
  private readonly profileStore = inject(ProfileStore);
  protected readonly store = inject(ApiTokensStore);
  protected readonly trackBy = trackBy;
  protected readonly dateFormat = DATE_FORMAT;

  readonly teamId = input<string>();
  readonly canCreate = input(true);

  protected readonly isSystemAdmin = computed(() => this.profileStore.role() === 'ADMIN');
  /** The instance setting does not apply to system admins */
  protected readonly isAllowedToCreate = computed(
    () => this.isSystemAdmin() || !!this.infoStore.isUserAllowedToCreateApiTokens(),
  );
  protected readonly isCreationDisabled = computed(
    () => !!this.profileStore.role() && this.infoStore.isUserAllowedToCreateApiTokens() === false,
  );

  private readonly paginator = viewChild.required(HlmPaginator);
  private readonly sort = viewChild.required(HlmSort);

  constructor() {
    this.infoStore.loadIsUserAllowedToCreateApiTokens();
    this.store.setHlmPaginator(this.paginator);
    this.store.setHlmSort(this.sort);
    this.store.setColumnsToDisplay(
      computed(() => [
        'select',
        'name',
        this.teamId() ? 'user.name' : 'team.name',
        'lastUsedAt',
        'expiresAt',
        'createdAt',
        'actions',
      ]),
    );

    this.store.load(computed(() => ({teamId: this.teamId(), ...this.store.pageable()})));
  }

  protected isExpired(apiToken: BackendType['ApiTokenResponse']): boolean {
    return !!apiToken.expiresAt && new Date(apiToken.expiresAt) <= new Date();
  }

  protected openCreateDialog(): void {
    this.dialog.open(ApiTokenCreateDialog, {
      // The token is only shown once, so a click next to the dialog must not close it
      disableClose: true,
      context: {
        apiTokensStore: this.store,
        teamId: this.teamId(),
      } satisfies ApiTokenCreateDialogContext,
    });
  }

  protected openRenameDialog(apiToken: BackendType['ApiTokenResponse']): void {
    this.dialog.open(ApiTokenRenameDialog, {
      context: {apiTokensStore: this.store, apiToken} satisfies ApiTokenRenameDialogContext,
    });
  }
}
