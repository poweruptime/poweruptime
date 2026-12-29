import {DatePipe, NgTemplateOutlet} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import {FormControl, ReactiveFormsModule, Validators} from '@angular/forms';
import {RouterLink} from '@angular/router';

import {TranslocoPipe, translate} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmTabsImports} from '@spartan-ng/helm/tabs';

import type {BackendType} from '@app/api';
import {ShadowRender} from '@app/components';
import {Editor} from '@app/components/editor';
import {MaintenanceTimeline} from '@app/components/maintenance-timeline';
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
                      (maintenance.state === 'UPCOMING' ||
                        (maintenance.state === 'ACTIVE' && maintenance.startedAt)) &&
                      selectedTeamStore.selectedTeam()?.role === 'ADMIN'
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
                      {{
                        maintenance.endsAt
                          ? (maintenance.endsAt | date: 'medium')
                          : ('maintenance.openEnded' | transloco)
                      }}
                    </p>
                  </div>
                  <div class="flex flex-wrap gap-2 text-sm">
                    <span class="rounded-md border px-2 py-1">
                      {{ 'maintenance.' + maintenance.visibility | transloco }}
                    </span>
                    <span class="rounded-md border px-2 py-1">
                      {{ 'maintenance.' + maintenance.alertBehavior | transloco }}
                    </span>
                    <ng-container *isTeamAdmin>
                      @if (maintenance.state === 'ACTIVE' && maintenance.startedAt) {
                        <button
                          (click)="finish(maintenance.id, maintenance.title)"
                          hlmBtn
                          type="button">
                          {{ 'maintenance.finish' | transloco }}
                        </button>
                      }
                      @if (maintenance.visibility === 'PUBLIC' && !composing()) {
                        <button
                          (click)="openEditor(maintenance.id)"
                          hlmBtn
                          variant="outline"
                          type="button">
                          {{ 'maintenance.addUpdate' | transloco }}
                        </button>
                      }
                    </ng-container>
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
                @if (maintenance.internalDescription) {
                  <div class="bg-muted rounded-md p-3">
                    <h3 class="text-sm font-medium">
                      {{ 'maintenance.internalDescription' | transloco }}
                    </h3>
                    <pu-shadow-render [html]="maintenance.internalDescription" />
                  </div>
                }
                @if (maintenance.visibility === 'PUBLIC') {
                  @if (maintenance.publicDescription) {
                    <h3 class="text-sm font-medium">
                      {{ 'maintenance.publicDescription' | transloco }}
                    </h3>
                  }
                  <ng-template #composer>
                    <fieldset class="grid gap-3" *isTeamAdmin>
                      <legend class="mb-2 text-sm font-medium">
                        {{
                          (composing()?.updateId
                            ? 'maintenance.editUpdate'
                            : 'maintenance.addUpdate'
                          ) | transloco
                        }}
                      </legend>
                      <pu-editor [formControl]="updateBody" />
                      <div class="flex gap-2">
                        <button
                          [disabled]="updateBody.invalid || maintenanceStore.savingUpdate()"
                          (click)="saveUpdate()"
                          hlmBtn
                          type="button">
                          {{
                            (composing()?.updateId ? 'general.save' : 'maintenance.publish')
                              | transloco
                          }}
                        </button>
                        <button
                          [disabled]="maintenanceStore.savingUpdate()"
                          (click)="closeEditor()"
                          hlmBtn
                          variant="outline"
                          type="button">
                          {{ 'general.cancel' | transloco }}
                        </button>
                      </div>
                    </fieldset>
                  </ng-template>
                  <ng-template #actions let-update>
                    @if (composing()?.updateId === update.id) {
                      <ng-container [ngTemplateOutlet]="composer" />
                    } @else if (!composing()) {
                      <div class="mt-1 flex gap-1">
                        <button
                          (click)="openEditor(maintenance.id, update)"
                          type="button"
                          hlmBtn
                          size="sm"
                          variant="outline">
                          {{ 'general.edit' | transloco }}
                        </button>
                        <button
                          (click)="removeUpdate(maintenance.id, update.id)"
                          type="button"
                          hlmBtn
                          size="sm"
                          variant="ghost">
                          {{ 'general.delete' | transloco }}
                        </button>
                      </div>
                    }
                  </ng-template>
                  @if (composing()?.id === maintenance.id && !composing()?.updateId) {
                    <ng-container [ngTemplateOutlet]="composer" />
                  }
                  <pu-maintenance-timeline
                    [actions]="
                      selectedTeamStore.selectedTeam()?.role === 'ADMIN' ? actions : undefined
                    "
                    [description]="maintenance.publicDescription"
                    [updates]="maintenance.updates" />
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
    Editor,
    ReactiveFormsModule,
    ShadowRender,
    MaintenanceTimeline,
    RouterLink,
    DatePipe,
    NgTemplateOutlet,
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

  protected readonly composing = signal<{id: string; updateId?: string} | undefined>(undefined);
  protected readonly updateBody = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });

  protected openEditor(id: string, update?: BackendType['MaintenanceUpdateRecord']) {
    this.updateBody.reset(update?.body ?? '');
    this.composing.set({id, updateId: update?.id});
  }

  protected closeEditor() {
    this.updateBody.reset();
    this.composing.set(undefined);
  }

  // Keeps a draft started on another tab while the request was pending.
  private closeEditorIfUnlisted() {
    const id = this.composing()?.id;
    if (!this.maintenanceStore.maintenances().some((item) => item.id === id)) this.closeEditor();
  }

  protected saveUpdate() {
    const draft = this.composing();
    const body = this.updateBody.value?.trim();
    if (!draft || !body) return;
    this.maintenanceStore.saveUpdate({
      ...draft,
      body,
      onSaved: () => {
        if (this.composing() === draft) this.closeEditor();
      },
    });
  }

  protected removeUpdate(id: string, updateId: string) {
    if (window.confirm(translate('maintenance.confirmDeleteUpdate'))) {
      this.maintenanceStore.deleteUpdate({id, updateId});
    }
  }

  protected finish(id: string, title: string) {
    if (window.confirm(translate('maintenance.confirmFinish', {title}))) {
      this.maintenanceStore.finish({id, onSuccess: () => this.closeEditorIfUnlisted()});
    }
  }

  constructor() {
    this.maintenanceStore.load(
      computed(() => ({
        teamId: this.selectedTeamStore.selectedTeamId(),
        state: this.maintenanceStore.state(),
      })),
    );

    // The draft belongs to a window of the previous team.
    effect(() => {
      this.selectedTeamStore.selectedTeamId();
      untracked(() => this.closeEditor());
    });

    // Text typed while a save is pending would be lost when the editor closes.
    effect(() => {
      if (this.maintenanceStore.savingUpdate()) {
        this.updateBody.disable();
      } else {
        this.updateBody.enable();
      }
    });
  }

  protected remove(id: string, title: string) {
    if (window.confirm(translate('maintenance.confirm', {title}))) {
      this.maintenanceStore.delete({id, onSuccess: () => this.closeEditorIfUnlisted()});
    }
  }

  protected setState(state: string) {
    this.closeEditor();
    this.maintenanceStore.setState(state as MaintenanceState);
  }
}
