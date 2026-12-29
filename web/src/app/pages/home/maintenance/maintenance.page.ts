import {DatePipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {RouterLink} from '@angular/router';

import {TranslocoPipe, translate} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmTabsImports} from '@spartan-ng/helm/tabs';

import {IsTeamAdmin} from '@app/directives';
import {SelectedTeamStore} from '@app/services';

import {MaintenanceStore} from './maintenance.store';
import {MaintenanceState} from './maintenance.types';

@Component({
  template: `
    <div class="grid gap-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-3xl font-semibold">{{ 'general.maintenance' | transloco }}</h1>
        <a *isTeamAdmin hlmBtn routerLink="new">
          <ng-icon name="lucideCirclePlus" hlm size="sm" />
          {{ 'maintenance.create' | transloco }}
        </a>
      </div>

      <hlm-tabs [tab]="maintenanceStore.state()" (tabActivated)="setState($event)">
        <hlm-tabs-list class="h-auto p-0.5" [attr.aria-label]="'general.maintenance' | transloco">
          <button hlmTabsTrigger="UPCOMING" type="button">
            {{ 'maintenance.upcoming' | transloco }}
          </button>
          <button hlmTabsTrigger="ACTIVE" type="button">
            {{ 'maintenance.active' | transloco }}
          </button>
          <button hlmTabsTrigger="COMPLETED" type="button">
            {{ 'maintenance.completed' | transloco }}
          </button>
        </hlm-tabs-list>
      </hlm-tabs>

      @if (maintenanceStore.loading()) {
        <p role="status">{{ 'general.loading' | transloco }}</p>
      } @else if (maintenanceStore.error()) {
        <p role="alert">{{ 'maintenance.error' | transloco }}</p>
      } @else if (maintenanceStore.isEmpty()) {
        <section hlmCard>
          <div class="grid gap-2 text-center" hlmCardContent>
            <ng-icon class="text-muted-foreground mx-auto" name="lucideCalendarClock" size="36" />
            <h2 class="text-lg font-medium">{{ 'maintenance.empty' | transloco }}</h2>
            <p class="text-muted-foreground text-sm">
              {{ 'maintenance.hint' | transloco }}
            </p>
          </div>
        </section>
      } @else {
        <div class="grid gap-3">
          @for (maintenance of maintenanceStore.maintenances(); track maintenance.id) {
            <section hlmCard>
              <div class="grid gap-3" hlmCardContent>
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div class="grid gap-1">
                    @if (
                      !maintenance.startedAt && selectedTeamStore.selectedTeam()?.role === 'ADMIN'
                    ) {
                      <a
                        class="text-lg font-medium hover:underline"
                        routerLink="{{ maintenance.id }}">
                        {{ maintenance.title }}
                      </a>
                    } @else {
                      <h2 class="text-lg font-medium">{{ maintenance.title }}</h2>
                    }
                    <p class="text-muted-foreground text-sm">
                      {{ maintenance.startsAt | date: 'medium' }} -
                      {{ maintenance.endsAt | date: 'medium' }}
                    </p>
                  </div>
                  <div class="flex flex-wrap gap-2 text-sm">
                    <span class="rounded-md border px-2 py-1">
                      {{ 'maintenance.' + maintenance.visibility | transloco }}
                    </span>
                    <span class="rounded-md border px-2 py-1">
                      {{ 'maintenance.' + maintenance.alertBehavior | transloco }}
                    </span>
                    <button
                      *isTeamAdmin
                      (click)="remove(maintenance.id, maintenance.title)"
                      hlmBtn
                      variant="destructive"
                      type="button">
                      {{ 'general.delete' | transloco }}
                    </button>
                  </div>
                </div>
                @if (maintenance.description) {
                  <p class="text-sm">{{ maintenance.description }}</p>
                }
                <div class="text-muted-foreground text-sm">
                  {{ 'maintenance.count' | transloco: {count: maintenance.monitors.length} }}
                </div>
              </div>
            </section>
          }
        </div>
      }
    </div>
  `,
  selector: 'pu-maintenance-page',
  providers: [DatePipe],
  imports: [
    TranslocoPipe,
    IsTeamAdmin,
    RouterLink,
    DatePipe,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmTabsImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaintenancePage {
  protected readonly maintenanceStore = inject(MaintenanceStore);
  protected readonly selectedTeamStore = inject(SelectedTeamStore);

  constructor() {
    this.maintenanceStore.load(
      computed(() => ({
        teamId: this.selectedTeamStore.selectedTeamId(),
        state: this.maintenanceStore.state(),
      })),
    );
  }

  protected remove(id: string, title: string) {
    if (window.confirm(translate('maintenance.confirm', {title}))) {
      this.maintenanceStore.delete(id);
    }
  }

  protected setState(state: string) {
    this.maintenanceStore.setState(state as MaintenanceState);
  }
}
