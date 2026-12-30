import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  OnInit,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {RouterLink} from '@angular/router';

import {filter, map, pairwise} from 'rxjs';

import {TranslocoPipe, TranslocoService, translate} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {toast} from '@spartan-ng/brain/sonner';
import {HlmAlertImports} from '@spartan-ng/helm/alert';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';
import {HlmSpinnerImports} from '@spartan-ng/helm/spinner';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';

import {BackendType, Database, injectAPI} from '@app/api';
import {TimezoneInput} from '@app/components';
import {Editor} from '@app/components/editor';
import {MonitorStatusBackground} from '@app/directives';
import {InstanceAvailableTimezonesStore, SelectedTeamStore} from '@app/services';

import {allPages} from './all-pages';
import {Choice, ChoiceCards} from './choice-cards';
import {DateTimeInput} from './date-time-input';
import {
  addMinutes,
  currentTime,
  formatMinutes,
  minutesBetween,
  moveEnd,
  resolveSchedule,
  toDateTimeLocal,
} from './maintenance-time';
import {MaintenanceStore} from './maintenance.store';
import {MonitorPicker} from './monitor-picker';
import {ReminderPicker} from './reminder-picker';

type NotificationEvent = BackendType['MaintenanceResponse']['notificationEvents'][number];

const DURATIONS = [30, 60, 120, 240, 480];

@Component({
  template: `
    @let maintenance = maintenanceStore.maintenance();
    @let active = isActive();

    <div class="mx-auto max-w-7xl sm:px-6 lg:px-8">
      <header class="mb-6">
        <a class="-ms-2.5 mb-2" hlmBtn size="sm" variant="ghost" routerLink="../">
          <ng-icon class="text-[length:--spacing(4)]" name="bootstrapArrowLeft" />
          {{ 'general.maintenance' | transloco }}
        </a>
        <div class="flex flex-wrap items-center gap-3">
          <h1 class="text-3xl font-bold tracking-tight">
            {{ (maintenanceId() ? 'maintenance.edit' : 'maintenance.create') | transloco }}
          </h1>
          @if (active) {
            <span hlmBadge>{{ 'maintenance.active' | transloco }}</span>
          }
        </div>
        <p class="text-muted-foreground mt-2">{{ description() | transloco }}</p>
      </header>

      @if (maintenanceStore.error()) {
        <hlm-alert variant="destructive">
          <h4 hlmAlertTitle>{{ 'maintenance.error' | transloco }}</h4>
        </hlm-alert>
      } @else if (maintenanceId() && !maintenance) {
        <div class="grid gap-6 lg:grid-cols-3">
          <hlm-skeleton class="h-96 rounded-xl lg:col-span-2" />
          <hlm-skeleton class="h-96 rounded-xl" />
        </div>
      } @else {
        <form id="maintenance-form" [formGroup]="form" (ngSubmit)="submit()">
          <div class="grid items-start gap-6 lg:grid-cols-3">
            <div class="grid min-w-0 gap-6 lg:col-span-2">
              <section hlmCard>
                <div hlmCardHeader>
                  <div class="flex items-center gap-2">
                    <ng-icon name="lucideWrench" />
                    <h3 hlmCardTitle>{{ 'maintenance.details' | transloco }}</h3>
                  </div>
                  <p hlmCardDescription>{{ 'maintenance.detailsDescription' | transloco }}</p>
                </div>
                <div class="grid gap-6" hlmCardContent>
                  @if (!active) {
                    <hlm-field>
                      <label hlmFieldLabel for="title">{{ 'general.title' | transloco }}</label>
                      <input
                        id="title"
                        [placeholder]="'maintenance.titlePlaceholder' | transloco"
                        hlmInput
                        formControlName="title"
                        autocomplete="off" />
                      @let titleErrors = form.controls.title.errors;
                      <hlm-field-error validator="required">
                        {{ 'form.validation.required' | transloco }}
                      </hlm-field-error>
                      <hlm-field-error validator="minlength">
                        {{ 'form.validation.minlength' | transloco: titleErrors?.['minlength'] }}
                      </hlm-field-error>
                      <hlm-field-error validator="maxlength">
                        {{ 'form.validation.maxlength' | transloco: titleErrors?.['maxlength'] }}
                      </hlm-field-error>
                    </hlm-field>

                    <fieldset>
                      <legend hlmFieldLegend variant="label">
                        {{ 'maintenance.visibility' | transloco }}
                      </legend>
                      <pu-choice-cards
                        [choices]="visibilities"
                        [twoColumns]="true"
                        formControlName="visibility" />
                    </fieldset>
                  }

                  @if (value().visibility === 'PUBLIC') {
                    <fieldset>
                      <legend hlmFieldLegend variant="label">
                        {{ 'maintenance.publicDescription' | transloco }}
                      </legend>
                      <pu-editor [compact]="true" formControlName="publicDescription" />
                    </fieldset>
                  }

                  <fieldset>
                    <legend hlmFieldLegend variant="label">
                      {{ 'maintenance.internalDescription' | transloco }}
                    </legend>
                    <pu-editor [compact]="true" formControlName="internalDescription" />
                  </fieldset>
                </div>
              </section>

              <section hlmCard>
                <div hlmCardHeader>
                  <div class="flex items-center gap-2">
                    <ng-icon name="lucideCalendarClock" />
                    <h3 hlmCardTitle>{{ 'maintenance.schedule' | transloco }}</h3>
                  </div>
                  <p hlmCardDescription>
                    {{
                      (active ? 'maintenance.activeHint' : 'maintenance.scheduleDescription')
                        | transloco
                    }}
                  </p>
                  @if (!maintenanceId()) {
                    <div hlmCardAction>
                      <label
                        class="flex items-center gap-2 text-sm font-medium"
                        for="maintenance-start-now">
                        {{ 'maintenance.startNow' | transloco }}
                        <hlm-switch inputId="maintenance-start-now" formControlName="startNow" />
                      </label>
                    </div>
                  }
                </div>
                <div class="grid gap-6" hlmCardContent>
                  <div class="grid items-start gap-6 md:grid-cols-2">
                    <div class="grid gap-2">
                      <label
                        class="text-sm font-medium"
                        [attr.for]="active || value().startNow ? null : 'starts-at'">
                        {{ 'maintenance.start' | transloco }}
                      </label>
                      @if (active || value().startNow) {
                        <p class="bg-muted/50 flex h-9 items-center rounded-md px-3 text-sm">
                          {{ startText() }}
                        </p>
                      } @else {
                        <pu-date-time-input
                          [invalid]="!!startError()"
                          [locale]="locale()"
                          [timeLabel]="'maintenance.start' | transloco"
                          inputId="starts-at"
                          formControlName="startsAt" />
                        @if (startError(); as error) {
                          <hlm-field-error>{{ error | transloco }}</hlm-field-error>
                        } @else if (startsInPast()) {
                          <p class="text-muted-foreground text-sm">
                            {{ 'maintenance.startInPast' | transloco }}
                          </p>
                        }
                      }
                      @if (!active) {
                        <fieldset class="mt-4 text-sm">
                          <legend hlmFieldLegend variant="label">
                            {{ 'maintenance.zone' | transloco }}
                          </legend>
                          <pu-timezone-input
                            [availableTimezones]="zones.availableTimezones()"
                            formControlName="timeZone" />
                        </fieldset>
                      } @else {
                        <p class="text-muted-foreground mt-2 text-sm">
                          {{ 'maintenance.zone' | transloco }}: {{ value().timeZone }}
                        </p>
                      }
                    </div>

                    <div class="grid gap-2">
                      <label
                        class="text-sm font-medium"
                        [attr.for]="value().openEnded ? null : 'ends-at'">
                        {{ 'maintenance.end' | transloco }}
                      </label>
                      @if (value().openEnded) {
                        <p class="bg-muted/50 flex h-9 items-center rounded-md px-3 text-sm">
                          {{ 'maintenance.openEndedHint' | transloco }}
                        </p>
                      } @else {
                        <pu-date-time-input
                          [invalid]="!!endError()"
                          [locale]="locale()"
                          [min]="value().startNow ? undefined : value().startsAt"
                          [timeLabel]="'maintenance.end' | transloco"
                          inputId="ends-at"
                          formControlName="endsAt" />
                        @if (endError(); as error) {
                          <hlm-field-error>{{ error | transloco }}</hlm-field-error>
                        }
                        <div
                          class="flex flex-wrap items-center gap-1.5"
                          [attr.aria-label]="durationLabel() | transloco"
                          role="group">
                          <span class="text-muted-foreground me-1 text-sm">
                            {{ durationLabel() | transloco }}
                          </span>
                          @for (option of durations(); track option.minutes) {
                            <button
                              class="aria-pressed:border-primary/40 aria-pressed:bg-primary/5 dark:aria-pressed:border-primary/60 dark:aria-pressed:bg-primary/20 font-normal"
                              [attr.aria-pressed]="active ? null : option.minutes === duration()"
                              [disabled]="form.disabled"
                              (click)="setDuration(option.minutes)"
                              type="button"
                              hlmBtn
                              size="xs"
                              variant="outline">
                              {{ option.label }}
                            </button>
                          }
                        </div>
                      }
                      <label
                        class="mt-4 flex w-fit items-center gap-2 text-sm font-medium"
                        for="maintenance-open-ended">
                        <hlm-switch inputId="maintenance-open-ended" formControlName="openEnded" />
                        {{ 'maintenance.openEnded' | transloco }}
                      </label>
                    </div>
                  </div>
                </div>
              </section>

              @if (!active) {
                <section hlmCard>
                  <div hlmCardHeader>
                    <div class="flex items-center gap-2">
                      <ng-icon name="bootstrapGlobe" />
                      <h3 hlmCardTitle>{{ 'maintenance.monitors' | transloco }}</h3>
                    </div>
                    <p hlmCardDescription>{{ 'maintenance.monitorsDescription' | transloco }}</p>
                  </div>
                  <div class="grid gap-2" hlmCardContent>
                    <pu-monitor-picker
                      [invalid]="monitorsMissing()"
                      [monitors]="monitors()"
                      formControlName="monitorIds" />
                    @if (monitorsMissing()) {
                      <hlm-field-error>
                        {{ 'maintenance.monitorsRequired' | transloco }}
                      </hlm-field-error>
                    }
                  </div>
                </section>
              }
            </div>

            <div class="grid min-w-0 gap-6">
              @if (active && maintenance) {
                <section hlmCard>
                  <div hlmCardHeader>
                    <h3 hlmCardTitle>{{ maintenance.title }}</h3>
                    <p hlmCardDescription>{{ 'maintenance.fixedHint' | transloco }}</p>
                  </div>
                  <dl class="grid gap-4 text-sm" hlmCardContent>
                    <div class="grid gap-1">
                      <dt class="text-muted-foreground">
                        {{ 'maintenance.visibility' | transloco }}
                      </dt>
                      <dd>{{ 'maintenance.' + maintenance.visibility | transloco }}</dd>
                    </div>
                    <div class="grid gap-1">
                      <dt class="text-muted-foreground">
                        {{ 'maintenance.behavior' | transloco }}
                      </dt>
                      <dd>{{ 'maintenance.' + maintenance.alertBehavior | transloco }}</dd>
                    </div>
                    <div class="grid gap-2">
                      <dt class="text-muted-foreground">
                        {{ 'maintenance.monitors' | transloco }}
                      </dt>
                      @for (monitor of maintenance.monitors; track monitor.id) {
                        <dd class="flex min-w-0 items-center gap-2">
                          <span
                            class="size-2 shrink-0 rounded-full"
                            [monitor-status-background]="monitor.status"
                            [title]="monitor.status"></span>
                          <span class="truncate">{{ monitor.name }}</span>
                        </dd>
                      }
                    </div>
                  </dl>
                </section>
              } @else {
                <section hlmCard>
                  <div hlmCardHeader>
                    <div class="flex items-center gap-2">
                      <ng-icon name="lucideShieldAlert" />
                      <h3 hlmCardTitle>{{ 'maintenance.behavior' | transloco }}</h3>
                    </div>
                    <p hlmCardDescription>{{ 'maintenance.behaviorDescription' | transloco }}</p>
                  </div>
                  <div hlmCardContent>
                    <pu-choice-cards [choices]="behaviors" formControlName="alertBehavior" />
                  </div>
                </section>

                <section hlmCard>
                  <div hlmCardHeader>
                    <div class="flex items-center gap-2">
                      <ng-icon name="bootstrapBell" />
                      <h3 hlmCardTitle>{{ 'maintenance.notifications' | transloco }}</h3>
                    </div>
                    <p hlmCardDescription>
                      {{ 'maintenance.notificationsDescription' | transloco }}
                    </p>
                  </div>
                  <div class="grid gap-6" hlmCardContent>
                    <div class="grid gap-4">
                      @for (event of notificationEvents; track event.value) {
                        <label
                          class="flex items-center justify-between gap-4 text-sm font-medium"
                          [for]="'notify-' + event.value">
                          {{ event.label | transloco }}
                          <hlm-switch
                            [checked]="value().notificationEvents.includes(event.value)"
                            [disabled]="form.disabled"
                            [inputId]="'notify-' + event.value"
                            (checkedChange)="toggleNotification(event.value)" />
                        </label>
                      }
                    </div>
                    @if (!value().startNow) {
                      <fieldset>
                        <legend hlmFieldLegend variant="label">
                          {{ 'maintenance.reminders' | transloco }}
                        </legend>
                        <pu-reminder-picker
                          [locale]="locale()"
                          formControlName="reminderOffsetsMinutes" />
                      </fieldset>
                    }
                  </div>
                </section>
              }
            </div>
          </div>

          <div
            class="bg-background/95 sticky bottom-0 z-10 mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t py-4 backdrop-blur">
            <div class="grid gap-0.5 text-sm">
              <span class="font-medium" id="maintenance-summary">{{ summary() }}</span>
              @if (!active) {
                <span class="text-muted-foreground">
                  {{ 'maintenance.count' | transloco: {count: selectedMonitorIds().length} }}
                </span>
              }
            </div>
            <div class="flex gap-2">
              <a hlmBtn variant="outline" routerLink="../">{{ 'general.cancel' | transloco }}</a>
              <button
                id="maintenance-submit"
                [disabled]="isLocked() || maintenanceStore.saving() || isLoadingMonitors()"
                hlmBtn
                type="submit">
                @if (maintenanceStore.saving()) {
                  <hlm-spinner />
                }
                {{ submitText() | transloco }}
              </button>
            </div>
          </div>
        </form>
      }
    </div>
  `,
  selector: 'pu-maintenance-edit-page',
  imports: [
    TranslocoPipe,
    TimezoneInput,
    ReactiveFormsModule,
    RouterLink,
    NgIcon,
    ChoiceCards,
    DateTimeInput,
    MonitorPicker,
    ReminderPicker,
    MonitorStatusBackground,
    HlmAlertImports,
    HlmBadgeImports,
    HlmButtonImports,
    HlmCardImports,
    HlmFieldImports,
    HlmInputImports,
    HlmSkeletonImports,
    HlmSpinnerImports,
    HlmSwitchImports,
    Editor,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaintenanceEditPage implements OnInit {
  readonly maintenanceId = input<string>();
  protected readonly maintenanceStore = inject(MaintenanceStore);
  protected readonly zones = inject(InstanceAvailableTimezonesStore);
  private readonly selectedTeamStore = inject(SelectedTeamStore);
  private readonly api = injectAPI();
  private readonly formBuilder = inject(FormBuilder).nonNullable;
  private readonly translocoService = inject(TranslocoService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** Undefined while they are loading */
  protected readonly monitors = signal<BackendType['MonitorMinResponse'][] | undefined>(undefined);
  private monitorsTeamId?: string;

  protected readonly visibilities: Choice[] = [
    {
      value: 'INTERNAL',
      label: 'maintenance.INTERNAL',
      hint: 'maintenance.visibilityHint.INTERNAL',
    },
    {value: 'PUBLIC', label: 'maintenance.PUBLIC', hint: 'maintenance.visibilityHint.PUBLIC'},
  ];
  protected readonly behaviors: Choice[] = [
    {
      value: 'SUPPRESS',
      label: 'maintenance.SUPPRESS',
      hint: 'maintenance.behaviorHint.SUPPRESS',
    },
    {
      value: 'DOWNGRADE',
      label: 'maintenance.DOWNGRADE',
      hint: 'maintenance.behaviorHint.DOWNGRADE',
    },
    {value: 'ALLOW', label: 'maintenance.ALLOW', hint: 'maintenance.behaviorHint.ALLOW'},
  ];
  protected readonly notificationEvents = [
    {value: 'SCHEDULED', label: 'maintenance.scheduled'},
    {value: 'STARTED', label: 'maintenance.started'},
    {value: 'ENDED', label: 'maintenance.ended'},
  ] as const;

  protected readonly form = this.formBuilder.group({
    title: [
      '',
      [
        Validators.required,
        Validators.minLength(Database.MIN_NAME_LENGTH),
        Validators.maxLength(Database.MAX_NAME_LENGTH),
      ],
    ],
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
    monitorIds: this.formBuilder.control<string[]>([]),
    notificationEvents: this.formBuilder.control<NotificationEvent[]>(['STARTED', 'ENDED']),
    reminderOffsetsMinutes: this.formBuilder.control<number[]>([15]),
  });

  protected readonly value = toSignal(
    this.form.valueChanges.pipe(map(() => this.form.getRawValue())),
    {initialValue: this.form.getRawValue()},
  );
  private readonly submitted = signal(false);
  protected readonly locale = toSignal(this.translocoService.langChanges$, {
    initialValue: this.translocoService.getActiveLang(),
  });

  protected readonly isActive = computed(
    () => this.maintenanceStore.maintenance()?.state === 'ACTIVE',
  );
  /** Completed windows can not be edited, and active ones only after the backend has started them */
  protected readonly isLocked = computed(() => {
    const maintenance = this.maintenanceStore.maintenance();
    return (
      maintenance?.state === 'COMPLETED' ||
      (maintenance?.state === 'ACTIVE' && !maintenance.startedAt)
    );
  });
  protected readonly isLoadingMonitors = computed(() => !this.isActive() && !this.monitors());

  /** Leaves out monitors that were deleted since, because they can not be saved */
  protected readonly selectedMonitorIds = computed(() => {
    const monitors = this.monitors();
    const ids = this.value().monitorIds;
    return monitors ? ids.filter((id) => monitors.some((monitor) => monitor.id === id)) : ids;
  });
  protected readonly monitorsMissing = computed(
    () => this.submitted() && !this.isActive() && !this.selectedMonitorIds().length,
  );

  private readonly schedule = computed(() => this.resolveSchedule());
  protected readonly startError = computed(() => this.errorKey(this.schedule().startError));
  protected readonly endError = computed(() => this.errorKey(this.schedule().endError));
  protected readonly startsInPast = computed(() => {
    const {startsAt} = this.schedule();
    return !!startsAt && Date.parse(startsAt) <= Date.now();
  });
  protected readonly duration = computed(() => {
    const {startsAt, endsAt} = this.schedule();
    return startsAt && endsAt ? minutesBetween(startsAt, endsAt) : undefined;
  });
  protected readonly durations = computed(() =>
    DURATIONS.map((minutes) => ({minutes, label: formatMinutes(minutes, this.locale(), 'short')})),
  );
  protected readonly durationLabel = computed(() =>
    this.isActive() ? 'maintenance.extendBy' : 'maintenance.duration',
  );

  protected readonly description = computed(() => {
    if (this.maintenanceStore.maintenance()?.state === 'COMPLETED') {
      return 'maintenance.completedHint';
    }
    if (this.isLocked()) return 'maintenance.startingHint';
    if (this.isActive()) return 'maintenance.activeDescription';
    return this.maintenanceId() ? 'maintenance.editDescription' : 'maintenance.hint';
  });
  protected readonly submitText = computed(() => {
    if (this.maintenanceId()) return 'general.save';
    return this.value().startNow ? 'maintenance.submitStart' : 'maintenance.submitSchedule';
  });
  protected readonly startText = computed(() => {
    const {startsAt} = this.schedule();
    return startsAt ? this.dateFormat().format(new Date(startsAt)) : this.startsNowText();
  });
  protected readonly summary = computed(() => {
    const {startsAt, endsAt, startError, endError} = this.schedule();
    if (startError || endError) return '';
    const format = this.dateFormat();
    if (startsAt && endsAt) {
      const duration = formatMinutes(this.duration() ?? 0, this.locale());
      return `${format.formatRange(new Date(startsAt), new Date(endsAt))} · ${duration}`;
    }
    const end = endsAt ? format.format(new Date(endsAt)) : this.openEndedText();
    return `${this.startText()} – ${end}`;
  });
  private readonly dateFormat = computed(() => {
    const options = {dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23'} as const;
    try {
      return new Intl.DateTimeFormat(this.locale(), {...options, timeZone: this.value().timeZone});
    } catch {
      return new Intl.DateTimeFormat(this.locale(), options);
    }
  });
  private readonly startsNowText = toSignal(
    this.translocoService.selectTranslate<string>('maintenance.startsNow'),
    {initialValue: ''},
  );
  private readonly openEndedText = toSignal(
    this.translocoService.selectTranslate<string>('maintenance.openEnded'),
    {initialValue: ''},
  );

  constructor() {
    this.zones.load();
    this.maintenanceStore.loadById(this.maintenanceId);
    effect((onCleanup) => {
      const teamId = this.selectedTeamStore.selectedTeamId();
      this.monitors.set(undefined);
      // The list no longer shows monitors selected for the previous team.
      if (teamId && this.monitorsTeamId && teamId !== this.monitorsTeamId) {
        this.form.controls.monitorIds.setValue([]);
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
      this.submitted.set(false);
      this.form.patchValue({
        title: maintenance.title,
        internalDescription: maintenance.internalDescription ?? '',
        publicDescription: maintenance.publicDescription ?? '',
        openEnded: !maintenance.endsAt,
        startNow: false,
        timeZone: maintenance.timeZone,
        startsAt: toDateTimeLocal(maintenance.startsAt, maintenance.timeZone),
        // After the start, because changing the start also moves the end
        endsAt: maintenance.endsAt ? toDateTimeLocal(maintenance.endsAt, maintenance.timeZone) : '',
        visibility: maintenance.visibility,
        alertBehavior: maintenance.alertBehavior,
        monitorIds: maintenance.monitors.map((monitor) => monitor.id),
        notificationEvents: maintenance.notificationEvents,
        reminderOffsetsMinutes: maintenance.reminderOffsetsMinutes,
      });
    });

    // The saved record replaces the form values, so changes made while saving would be lost.
    effect(() => {
      if (this.maintenanceStore.saving() || this.isLocked()) {
        this.form.disable();
      } else {
        this.form.enable();
      }
    });

    this.form.controls.startsAt.valueChanges
      .pipe(
        filter((startsAt) => !!startsAt),
        pairwise(),
        takeUntilDestroyed(),
      )
      .subscribe(([previous, current]) => {
        const {endsAt, timeZone} = this.form.controls;
        if (previous !== current && endsAt.value) {
          endsAt.setValue(moveEnd(previous, current, endsAt.value, timeZone.value));
        }
      });
  }

  ngOnInit() {
    if (this.maintenanceId()) return;
    const timeZone = this.form.controls.timeZone.value;
    const startsAt = currentTime(timeZone, 'hour');
    this.form.patchValue({startsAt, endsAt: this.endAfter(startsAt, 60)});
  }

  protected setDuration(minutes: number) {
    const {startNow, startsAt, endsAt, timeZone} = this.form.getRawValue();
    const now = currentTime(timeZone, 'minute');
    // Active maintenance is extended from its end, everything else lasts that long from its start
    const base = this.isActive() ? endsAt || now : startNow ? now : startsAt || now;
    this.form.controls.endsAt.setValue(this.endAfter(base, minutes));
  }

  protected toggleNotification(event: NotificationEvent) {
    const control = this.form.controls.notificationEvents;
    const selected = control.value;
    control.setValue(
      selected.includes(event) ? selected.filter((item) => item !== event) : [...selected, event],
    );
  }

  /** Empty if the start is skipped or repeated by a clock change. The start then shows an error. */
  private endAfter(start: string, minutes: number) {
    try {
      return addMinutes(start, minutes, this.form.controls.timeZone.value);
    } catch {
      return '';
    }
  }

  private resolveSchedule() {
    const maintenance = this.maintenanceStore.maintenance();
    return resolveSchedule(
      this.value(),
      maintenance && {...maintenance, active: maintenance.state === 'ACTIVE'},
    );
  }

  private errorKey(error: ReturnType<typeof resolveSchedule>['startError']) {
    if (!error) return undefined;
    // An empty field is only a mistake once the form is submitted
    if (!this.submitted() && (error === 'startRequired' || error === 'endRequired')) {
      return undefined;
    }
    return `maintenance.scheduleError.${error}`;
  }

  private showErrors() {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    afterNextRender(
      () =>
        this.host.nativeElement
          .querySelector('hlm-field-error:not([hidden])')
          ?.scrollIntoView({block: 'center', behavior: 'smooth'}),
      {injector: this.injector},
    );
  }

  protected submit() {
    const value = this.form.getRawValue();
    const id = this.maintenanceId();
    const teamId = this.selectedTeamStore.selectedTeamId();
    if (!teamId || this.maintenanceStore.saving() || this.isLocked() || this.isLoadingMonitors()) {
      return;
    }
    // Resolved again, because time has passed since the last change
    const {startsAt, endsAt, startError, endError} = this.resolveSchedule();
    const monitorIds = this.selectedMonitorIds();
    if (this.form.invalid || startError || endError || (!this.isActive() && !monitorIds.length)) {
      this.showErrors();
      return;
    }

    const details = {
      internalDescription: value.internalDescription || undefined,
      publicDescription:
        value.visibility === 'PUBLIC' ? value.publicDescription || undefined : undefined,
      endsAt,
    };
    if (id && this.isActive()) {
      this.maintenanceStore.editActive({id, body: details});
      return;
    }
    const payload = {
      ...details,
      title: value.title,
      timeZone: value.timeZone,
      visibility: value.visibility,
      alertBehavior: value.alertBehavior,
      monitorIds,
      notificationEvents: value.notificationEvents,
      reminderOffsetsMinutes: value.reminderOffsetsMinutes,
    };

    if (id) {
      if (startsAt) this.maintenanceStore.update({...payload, id, startsAt});
    } else {
      this.maintenanceStore.create({...payload, teamId, startNow: value.startNow, startsAt});
    }
  }
}
