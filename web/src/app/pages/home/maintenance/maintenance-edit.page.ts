import {ChangeDetectionStrategy, Component, effect, inject, input, signal} from '@angular/core';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {RouterLink} from '@angular/router';

import {TranslocoPipe, translate} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {toast} from '@spartan-ng/brain/sonner';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmCheckboxImports} from '@spartan-ng/helm/checkbox';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmLabelImports} from '@spartan-ng/helm/label';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {HlmTextareaImports} from '@spartan-ng/helm/textarea';

import {BackendType, injectAPI} from '@app/api';
import {TimezoneInput} from '@app/components';
import {InstanceAvailableTimezonesStore, SelectedTeamStore} from '@app/services';

import {allPages} from './all-pages';
import {toDateTimeLocal, toInstant} from './maintenance-time';
import {MaintenanceStore} from './maintenance.store';

@Component({
  template: `
    <form class="grid gap-5" [formGroup]="form" (ngSubmit)="submit()">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <a hlmBtn variant="outline" routerLink="../">
            <ng-icon name="bootstrapArrowLeft" hlm size="sm" />
            {{ 'maintenance.back' | transloco }}
          </a>
          <h1 class="text-3xl font-semibold">
            {{ (maintenanceId() ? 'maintenance.edit' : 'maintenance.create') | transloco }}
          </h1>
        </div>
        <button
          [disabled]="
            form.invalid ||
            !selectedMonitorIds().size ||
            maintenanceStore.loading() ||
            !!maintenanceStore.maintenance()?.startedAt
          "
          hlmBtn
          type="submit">
          {{ 'general.save' | transloco }}
        </button>
      </div>

      @if (maintenanceStore.error()) {
        <p role="alert">{{ 'maintenance.error' | transloco }}</p>
      }
      <section hlmCard>
        <div class="grid gap-4" hlmCardContent>
          <label class="grid gap-2" hlmLabel for="title">
            {{ 'general.title' | transloco }}
            <input id="title" hlmInput formControlName="title" />
          </label>

          <label class="grid gap-2" hlmLabel for="description">
            {{ 'general.description' | transloco }}
            <textarea
              id="description"
              hlmInput
              hlmTextarea
              rows="4"
              formControlName="description"></textarea>
          </label>

          @if (!maintenanceId()) {
            <label class="flex items-center gap-2" hlmLabel for="start-now">
              <hlm-checkbox id="start-now" formControlName="startNow" />
              {{ 'maintenance.startNow' | transloco }}
            </label>
          }
          @if (!form.controls.startNow.value) {
            <label class="grid gap-2" hlmLabel>
              {{ 'maintenance.start' | transloco }}
              <input hlmInput type="datetime-local" required formControlName="startsAt" />
            </label>
          }

          <label class="grid gap-2" hlmLabel>
            {{ 'maintenance.end' | transloco }}
            <input hlmInput type="datetime-local" formControlName="endsAt" />
          </label>

          <fieldset class="grid gap-2">
            <legend hlmLabel>{{ 'maintenance.zone' | transloco }}</legend>
            <pu-timezone-input
              [availableTimezones]="zones.availableTimezones()"
              formControlName="timeZone" />
          </fieldset>
        </div>
      </section>

      <section hlmCard>
        <div class="grid gap-4" hlmCardContent>
          <label class="grid gap-2" hlmLabel>
            {{ 'maintenance.visibility' | transloco }}
            <select class="bg-background h-10 rounded-md border px-3" formControlName="visibility">
              <option value="INTERNAL">{{ 'maintenance.INTERNAL' | transloco }}</option>
              <option value="PUBLIC">{{ 'maintenance.PUBLIC' | transloco }}</option>
            </select>
          </label>

          <label class="grid gap-2" hlmLabel>
            {{ 'maintenance.behavior' | transloco }}
            <select
              class="bg-background h-10 rounded-md border px-3"
              formControlName="alertBehavior">
              <option value="SUPPRESS">{{ 'maintenance.SUPPRESS' | transloco }}</option>
              <option value="DOWNGRADE">{{ 'maintenance.DOWNGRADE' | transloco }}</option>
              <option value="ALLOW">{{ 'maintenance.ALLOW' | transloco }}</option>
            </select>
          </label>

          <div class="grid gap-2">
            <span hlmLabel>{{ 'maintenance.monitors' | transloco }}</span>
            <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              @for (monitor of monitors(); track monitor.id) {
                <label class="flex items-center gap-2 rounded-md border p-3 text-sm" hlmLabel>
                  <input
                    [checked]="selectedMonitorIds().has(monitor.id)"
                    (change)="toggleMonitor(monitor.id)"
                    type="checkbox" />
                  {{ monitor.name }}
                </label>
              }
            </div>
          </div>
        </div>
      </section>

      <section hlmCard>
        <div class="grid gap-4" hlmCardContent>
          <label class="flex items-center gap-2" hlmLabel for="notifyScheduled">
            <hlm-checkbox id="notifyScheduled" formControlName="notifyScheduled" />
            {{ 'maintenance.scheduled' | transloco }}
          </label>
          <label class="flex items-center gap-2" hlmLabel for="notifyStarted">
            <hlm-checkbox id="notifyStarted" formControlName="notifyStarted" />
            {{ 'maintenance.started' | transloco }}
          </label>
          <label class="flex items-center gap-2" hlmLabel for="notifyEnded">
            <hlm-checkbox id="notifyEnded" formControlName="notifyEnded" />
            {{ 'maintenance.ended' | transloco }}
          </label>
          <label class="grid gap-2" hlmLabel for="reminderOffsetsMinutes">
            {{ 'maintenance.offsets' | transloco }}
            <input
              id="reminderOffsetsMinutes"
              hlmInput
              formControlName="reminderOffsetsMinutes"
              placeholder="15,60" />
          </label>
        </div>
      </section>
    </form>
  `,
  selector: 'pu-maintenance-edit-page',
  imports: [
    TranslocoPipe,
    TimezoneInput,
    ReactiveFormsModule,
    RouterLink,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmCheckboxImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSelectImports,
    HlmTextareaImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaintenanceEditPage {
  readonly maintenanceId = input<string>();
  protected readonly maintenanceStore = inject(MaintenanceStore);
  protected readonly zones = inject(InstanceAvailableTimezonesStore);
  private readonly selectedTeamStore = inject(SelectedTeamStore);
  private readonly api = injectAPI();
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  protected readonly monitors = signal<BackendType['MonitorMinResponse'][]>([]);
  protected readonly selectedMonitorIds = signal(new Set<string>());

  protected readonly form = this.formBuilder.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(70)]],
    description: [''],
    startNow: [false],
    startsAt: [''],
    endsAt: ['', Validators.required],
    timeZone: [Intl.DateTimeFormat().resolvedOptions().timeZone, Validators.required],
    visibility:
      this.formBuilder.control<BackendType['CreateMaintenanceDto']['visibility']>('INTERNAL'),
    alertBehavior:
      this.formBuilder.control<BackendType['CreateMaintenanceDto']['alertBehavior']>('SUPPRESS'),
    notifyScheduled: [false],
    notifyStarted: [true],
    notifyEnded: [true],
    reminderOffsetsMinutes: ['15'],
  });

  constructor() {
    this.zones.load();
    this.maintenanceStore.loadById(this.maintenanceId);
    effect((onCleanup) => {
      const teamId = this.selectedTeamStore.selectedTeamId();
      this.monitors.set([]);
      if (!teamId) return;
      const subscription = allPages((page) =>
        this.api.get('/v1/monitor', {
          params: {query: {teamId, page, size: 100, sort: ['name_asc']}},
        }),
      ).subscribe({
        next: (monitors) => this.monitors.set(monitors),
        error: () => toast.error(translate('maintenance.error')),
      });
      onCleanup(() => subscription.unsubscribe());
    });

    effect(() => {
      const maintenance = this.maintenanceStore.maintenance();
      if (!maintenance) {
        return;
      }
      this.form.patchValue({
        title: maintenance.title,
        description: maintenance.description ?? '',
        startNow: false,
        startsAt: toDateTimeLocal(maintenance.startsAt, maintenance.timeZone),
        endsAt: toDateTimeLocal(maintenance.endsAt, maintenance.timeZone),
        timeZone: maintenance.timeZone,
        visibility: maintenance.visibility,
        alertBehavior: maintenance.alertBehavior,
        notifyScheduled: maintenance.notifyScheduled,
        notifyStarted: maintenance.notifyStarted,
        notifyEnded: maintenance.notifyEnded,
        reminderOffsetsMinutes: maintenance.reminderOffsetsMinutes.join(','),
      });
      this.selectedMonitorIds.set(new Set(maintenance.monitors.map((monitor) => monitor.id)));
    });
  }

  protected toggleMonitor(id: string) {
    this.selectedMonitorIds.update((ids) => {
      const next = new Set(ids);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  protected submit() {
    const value = this.form.getRawValue();
    const id = this.maintenanceId();
    const teamId = this.selectedTeamStore.selectedTeamId();
    if (!teamId || this.form.invalid || !this.selectedMonitorIds().size) return;
    let startsAt: string | undefined;
    let endsAt: string;
    try {
      startsAt = value.startNow ? undefined : toInstant(value.startsAt, value.timeZone);
      endsAt = toInstant(value.endsAt, value.timeZone);
      if (Date.parse(endsAt) <= Math.max(Date.now(), startsAt ? Date.parse(startsAt) : 0)) {
        throw new RangeError();
      }
    } catch {
      toast.error(translate('maintenance.invalid'));
      return;
    }
    const payload = {
      title: value.title,
      description: value.description || undefined,
      endsAt,
      timeZone: value.timeZone,
      visibility: value.visibility,
      alertBehavior: value.alertBehavior,
      monitorIds: [...this.selectedMonitorIds()],
      notifyScheduled: value.notifyScheduled,
      notifyStarted: value.notifyStarted,
      notifyEnded: value.notifyEnded,
      reminderOffsetsMinutes: value.reminderOffsetsMinutes
        .split(',')
        .map((it) => Number.parseInt(it.trim(), 10))
        .filter((it) => Number.isFinite(it) && it > 0),
    };

    if (id) {
      if (startsAt) this.maintenanceStore.update({...payload, id, startsAt});
    } else {
      this.maintenanceStore.create({...payload, teamId, startNow: value.startNow, startsAt});
    }
  }
}
