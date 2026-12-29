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

import {BackendType, injectAPI} from '@app/api';
import {TimezoneInput} from '@app/components';
import {Editor} from '@app/components/editor';
import {InstanceAvailableTimezonesStore, SelectedTeamStore} from '@app/services';

import {allPages} from './all-pages';
import {toDateTimeLocal, toInstantOrKeep} from './maintenance-time';
import {MaintenanceStore} from './maintenance.store';

type NotificationEvent = BackendType['MaintenanceResponse']['notificationEvents'][number];

@Component({
  template: `
    @let active = maintenanceStore.maintenance()?.state === 'ACTIVE';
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
            (!active && !form.controls.startNow.value && !form.controls.startsAt.value) ||
            (!form.controls.openEnded.value && !form.controls.endsAt.value) ||
            (!active && !selectedMonitorIds().size) ||
            maintenanceStore.loading() ||
            maintenanceStore.saving() ||
            maintenanceStore.maintenance()?.state === 'COMPLETED' ||
            (active && !maintenanceStore.maintenance()?.startedAt) ||
            !!maintenanceStore.error()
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
            <input id="title" [readOnly]="active" hlmInput formControlName="title" />
          </label>

          @if (!active) {
            <label class="grid gap-2" hlmLabel>
              {{ 'maintenance.visibility' | transloco }}
              <select
                class="bg-background h-10 rounded-md border px-3"
                formControlName="visibility">
                <option value="INTERNAL">{{ 'maintenance.INTERNAL' | transloco }}</option>
                <option value="PUBLIC">{{ 'maintenance.PUBLIC' | transloco }}</option>
              </select>
            </label>
          }
          <fieldset class="grid gap-2">
            <legend hlmLabel>{{ 'maintenance.internalDescription' | transloco }}</legend>
            <pu-editor formControlName="internalDescription" />
          </fieldset>
          @if (form.controls.visibility.value === 'PUBLIC') {
            <fieldset class="grid gap-2">
              <legend hlmLabel>{{ 'maintenance.publicDescription' | transloco }}</legend>
              <pu-editor formControlName="publicDescription" />
            </fieldset>
          }

          @if (!maintenanceId()) {
            <label class="flex items-center gap-2" hlmLabel for="start-now">
              <hlm-checkbox id="start-now" formControlName="startNow" />
              {{ 'maintenance.startNow' | transloco }}
            </label>
          }
          @if (!active && !form.controls.startNow.value) {
            <label class="grid gap-2" hlmLabel>
              {{ 'maintenance.start' | transloco }}
              <input hlmInput type="datetime-local" formControlName="startsAt" />
            </label>
          }

          <label class="flex items-center gap-2" hlmLabel for="open-ended">
            <hlm-checkbox id="open-ended" formControlName="openEnded" />
            {{ 'maintenance.openEnded' | transloco }}
          </label>
          @if (!form.controls.openEnded.value) {
            <label class="grid gap-2" hlmLabel>
              {{ 'maintenance.end' | transloco }}
              <input hlmInput type="datetime-local" formControlName="endsAt" />
            </label>
          }
          @if (active) {
            <p class="text-muted-foreground text-sm">
              {{ 'maintenance.activeHint' | transloco }} ({{ form.controls.timeZone.value }})
            </p>
          } @else {
            <fieldset class="grid gap-2">
              <legend hlmLabel>{{ 'maintenance.zone' | transloco }}</legend>
              <pu-timezone-input
                [availableTimezones]="zones.availableTimezones()"
                formControlName="timeZone" />
            </fieldset>
          }
        </div>
      </section>

      @if (!active) {
        <section hlmCard>
          <div class="grid gap-4" hlmCardContent>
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
                      [disabled]="maintenanceStore.saving()"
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
            @for (event of notificationOptions; track event.value) {
              <label class="flex items-center gap-2" [for]="event.value" hlmLabel>
                <hlm-checkbox
                  [id]="event.value"
                  [checked]="form.controls.notificationEvents.value.includes(event.value)"
                  [disabled]="maintenanceStore.saving()"
                  (checkedChange)="toggleNotification(event.value)" />
                {{ event.label | transloco }}
              </label>
            }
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
      }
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
    Editor,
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
  private monitorsTeamId?: string;

  protected readonly notificationOptions = [
    {value: 'SCHEDULED', label: 'maintenance.scheduled'},
    {value: 'STARTED', label: 'maintenance.started'},
    {value: 'ENDED', label: 'maintenance.ended'},
  ] as const;

  protected readonly form = this.formBuilder.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(70)]],
    internalDescription: [''],
    publicDescription: [''],
    openEnded: [false],
    startNow: [false],
    startsAt: [''],
    endsAt: [''],
    timeZone: [Intl.DateTimeFormat().resolvedOptions().timeZone, Validators.required],
    visibility:
      this.formBuilder.control<BackendType['CreateMaintenanceDto']['visibility']>('INTERNAL'),
    alertBehavior:
      this.formBuilder.control<BackendType['CreateMaintenanceDto']['alertBehavior']>('SUPPRESS'),
    notificationEvents: this.formBuilder.control<NotificationEvent[]>(['STARTED', 'ENDED']),
    reminderOffsetsMinutes: ['15'],
  });

  constructor() {
    this.zones.load();
    this.maintenanceStore.loadById(this.maintenanceId);
    effect((onCleanup) => {
      const teamId = this.selectedTeamStore.selectedTeamId();
      this.monitors.set([]);
      // The list no longer shows monitors selected for the previous team.
      if (teamId && this.monitorsTeamId && teamId !== this.monitorsTeamId) {
        this.selectedMonitorIds.set(new Set());
      }
      this.monitorsTeamId = teamId ?? this.monitorsTeamId;
      if (
        !teamId ||
        (this.maintenanceId() && !this.maintenanceStore.maintenance()) ||
        this.maintenanceStore.maintenance()?.state === 'ACTIVE'
      )
        return;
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
        internalDescription: maintenance.internalDescription ?? '',
        publicDescription: maintenance.publicDescription ?? '',
        openEnded: !maintenance.endsAt,
        startNow: false,
        startsAt: toDateTimeLocal(maintenance.startsAt, maintenance.timeZone),
        endsAt: maintenance.endsAt ? toDateTimeLocal(maintenance.endsAt, maintenance.timeZone) : '',
        timeZone: maintenance.timeZone,
        visibility: maintenance.visibility,
        alertBehavior: maintenance.alertBehavior,
        notificationEvents: maintenance.notificationEvents,
        reminderOffsetsMinutes: maintenance.reminderOffsetsMinutes.join(','),
      });
      this.selectedMonitorIds.set(new Set(maintenance.monitors.map((monitor) => monitor.id)));
    });

    // The saved record replaces the form values, so changes made while saving would be lost.
    effect(() => {
      if (this.maintenanceStore.saving()) {
        this.form.disable();
      } else {
        this.form.enable();
      }
    });
  }

  protected toggleNotification(event: NotificationEvent) {
    const control = this.form.controls.notificationEvents;
    const selected = control.value;
    control.setValue(
      selected.includes(event) ? selected.filter((item) => item !== event) : [...selected, event],
    );
    control.markAsDirty();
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
    const current = this.maintenanceStore.maintenance();
    if (!teamId || this.form.invalid || this.maintenanceStore.saving()) return;
    if (current?.state !== 'ACTIVE' && !this.selectedMonitorIds().size) return;
    let startsAt: string | undefined;
    let endsAt: string | undefined;
    try {
      startsAt =
        current?.state === 'ACTIVE'
          ? current.startsAt
          : value.startNow
            ? undefined
            : toInstantOrKeep(value.startsAt, value.timeZone, current?.startsAt, current?.timeZone);
      endsAt = value.openEnded
        ? undefined
        : toInstantOrKeep(value.endsAt, value.timeZone, current?.endsAt, current?.timeZone);
      if (
        current?.state === 'ACTIVE' &&
        current.endsAt &&
        endsAt &&
        Date.parse(endsAt) < Date.parse(current.endsAt)
      ) {
        toast.error(translate('maintenance.cannotShorten'));
        return;
      }
      if (
        endsAt &&
        Date.parse(endsAt) <= Math.max(Date.now(), startsAt ? Date.parse(startsAt) : 0)
      ) {
        throw new RangeError();
      }
    } catch {
      toast.error(translate('maintenance.invalid'));
      return;
    }
    const details = {
      internalDescription: value.internalDescription || undefined,
      publicDescription:
        value.visibility === 'PUBLIC' ? value.publicDescription || undefined : undefined,
      endsAt,
    };
    if (id && current?.state === 'ACTIVE') {
      this.maintenanceStore.editActive({id, body: details});
      return;
    }
    const payload = {
      ...details,
      title: value.title,
      timeZone: value.timeZone,
      visibility: value.visibility,
      alertBehavior: value.alertBehavior,
      monitorIds: [...this.selectedMonitorIds()],
      notificationEvents: value.notificationEvents,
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
