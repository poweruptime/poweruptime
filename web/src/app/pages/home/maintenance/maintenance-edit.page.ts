import {NgTemplateOutlet} from '@angular/common';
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
  untracked,
  viewChild,
} from '@angular/core';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {Router} from '@angular/router';

import {filter, map, pairwise} from 'rxjs';

import {TranslocoPipe, TranslocoService, translate} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {toast} from '@spartan-ng/brain/sonner';
import {HlmAlertImports} from '@spartan-ng/helm/alert';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmEmptyImports} from '@spartan-ng/helm/empty';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmLabelImports} from '@spartan-ng/helm/label';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';
import {HlmToggleGroupImports} from '@spartan-ng/helm/toggle-group';

import {BackendType, Database, injectAPI} from '@app/api';
import {ShadowRender, TimezoneInput} from '@app/components';
import {Choice, ChoiceCards} from '@app/components/choice-cards';
import {Editor} from '@app/components/editor';
import {MonitorPicker} from '@app/components/monitor';
import {SaveBar} from '@app/components/settings';
import {injectFormChanges} from '@app/form';
import {InstanceAvailableTimezonesStore, SelectedTeamStore} from '@app/services';
import {injectBreadcrumbName} from '@app/services/breadcrumb.service';
import {allPages} from '@app/util';

import {DateTimeInput} from './date-time-input';
import {MaintenanceBadge} from './maintenance-badge';
import {MaintenanceOverview} from './maintenance-overview';
import {
  dateTimeFormat,
  endAfter,
  formatMinutes,
  isComputedEnd,
  minutesBetween,
  moveEnd,
  nextHour,
  resolveSchedule,
  toDateTimeLocal,
} from './maintenance-time';
import {MaintenanceUpdates} from './maintenance-updates';
import {MaintenanceStore} from './maintenance.store';
import {ReminderPicker} from './reminder-picker';

type Maintenance = BackendType['MaintenanceResponse'];
type NotificationEvent = Maintenance['notificationEvents'][number];

const DURATIONS = [30, 60, 120, 240, 480];

@Component({
  template: `
    @let maintenance = maintenanceStore.maintenance();
    @let active = isActive();

    <div class="mx-auto max-w-7xl sm:px-6 lg:px-8">
      <header class="mb-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex min-w-0 flex-wrap items-center gap-3">
            <h1 class="text-3xl font-bold tracking-tight wrap-anywhere">
              @if (maintenance && (active || !canEdit())) {
                {{ maintenance.title }}
              } @else {
                {{ (maintenanceId() ? 'maintenance.edit' : 'maintenance.create') | transloco }}
              }
            </h1>
            @if (maintenance) {
              <pu-maintenance-badge [value]="maintenance.state" />
            }
          </div>
          @if (maintenance && active && canEdit()) {
            <button
              [disabled]="maintenanceStore.saving()"
              (click)="finish(maintenance)"
              type="button"
              hlmBtn
              variant="outline">
              <ng-icon class="text-[length:--spacing(4)]" name="lucideCircleStop" />
              {{ 'maintenance.finish' | transloco }}
            </button>
          }
        </div>
        @if (description(); as description) {
          <p class="text-muted-foreground mt-2">{{ description | transloco }}</p>
        }
      </header>

      @if (maintenanceStore.error()) {
        <hlm-alert variant="destructive">
          <h4 hlmAlertTitle>{{ 'maintenance.error' | transloco }}</h4>
        </hlm-alert>
      } @else if (maintenanceId() && (!maintenance || !selectedTeamStore.selectedTeam())) {
        <div class="grid gap-6 lg:grid-cols-3">
          <hlm-skeleton class="h-96 rounded-xl lg:col-span-2" />
          <hlm-skeleton class="h-96 rounded-xl" />
        </div>
      } @else if (maintenance && !canEdit()) {
        <div class="grid items-start gap-6 lg:grid-cols-3">
          <div class="grid min-w-0 gap-6 lg:col-span-2">
            <ng-container [ngTemplateOutlet]="updates" />
            <section hlmCard>
              <div hlmCardHeader>
                <div class="flex items-center gap-2">
                  <ng-icon name="lucideWrench" />
                  <h3 hlmCardTitle>{{ 'maintenance.details' | transloco }}</h3>
                </div>
              </div>
              <div class="grid gap-6" hlmCardContent>
                @if (maintenance.publicDescription; as html) {
                  <div class="grid gap-2">
                    <h4 class="text-sm font-medium">
                      {{ 'maintenance.publicDescription' | transloco }}
                    </h4>
                    <pu-shadow-render [html]="html" />
                  </div>
                }
                @if (maintenance.internalDescription; as html) {
                  <div class="grid gap-2">
                    <h4 class="text-sm font-medium">
                      {{ 'maintenance.internalDescription' | transloco }}
                    </h4>
                    <pu-shadow-render [html]="html" />
                  </div>
                }
                @if (!maintenance.publicDescription && !maintenance.internalDescription) {
                  <div class="p-6" id="maintenance-no-details" hlmEmpty>
                    <div hlmEmptyHeader>
                      <div hlmEmptyMedia variant="icon">
                        <ng-icon class="text-[length:--spacing(6)]" name="lucideGhost" />
                      </div>
                      <div hlmEmptyTitle>{{ 'maintenance.noDetails.title' | transloco }}</div>
                      <div hlmEmptyDescription>
                        {{ 'maintenance.noDetails.description' | transloco }}
                      </div>
                    </div>
                  </div>
                }
              </div>
            </section>
          </div>
          <pu-maintenance-overview
            class="min-w-0 max-lg:row-start-1"
            [locale]="locale()"
            [maintenance]="maintenance"
            [showSchedule]="true" />
        </div>
      } @else {
        <form id="maintenance-form" [formGroup]="form" (ngSubmit)="submit()">
          <div class="grid items-start gap-6 lg:grid-cols-3">
            <div class="grid min-w-0 gap-6 lg:col-span-2">
              <!-- Publishing updates matters most while it runs -->
              @if (active) {
                <ng-container [ngTemplateOutlet]="updates" />
              }

              <section hlmCard>
                <div hlmCardHeader>
                  <div class="flex items-center gap-2">
                    <ng-icon name="lucideWrench" />
                    <h3 hlmCardTitle>{{ 'maintenance.details' | transloco }}</h3>
                  </div>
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
                  @if (!maintenanceId()) {
                    <div hlmCardAction>
                      <label hlmLabel for="maintenance-start-now">
                        {{ 'maintenance.startNow' | transloco }}
                        <hlm-switch inputId="maintenance-start-now" formControlName="startNow" />
                      </label>
                    </div>
                  }
                </div>
                <div class="grid gap-6" hlmCardContent>
                  <div class="grid items-start gap-6 md:grid-cols-2">
                    <div class="grid gap-2">
                      <label [for]="active || value().startNow ? undefined : 'starts-at'" hlmLabel>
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
                      <label [for]="value().openEnded ? undefined : 'ends-at'" hlmLabel>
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
                        <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                          <span class="text-muted-foreground text-sm" id="duration-label">
                            {{ durationLabel() | transloco }}
                          </span>
                          @if (active) {
                            <div
                              class="flex flex-wrap gap-1.5"
                              aria-labelledby="duration-label"
                              role="group">
                              @for (option of durations(); track option.minutes) {
                                <button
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
                          } @else {
                            <hlm-toggle-group
                              class="flex-wrap"
                              [disabled]="form.disabled"
                              [nullable]="false"
                              [spacing]="1.5"
                              [value]="duration()"
                              type="single"
                              variant="outline"
                              aria-labelledby="duration-label">
                              @for (option of durations(); track option.minutes) {
                                <button
                                  class="data-[state=on]:border-primary/40 dark:data-[state=on]:bg-primary/20 h-6 min-w-0 px-2 text-xs"
                                  [value]="option.minutes"
                                  (click)="setDuration(option.minutes)"
                                  type="button"
                                  hlmToggleGroupItem>
                                  {{ option.label }}
                                </button>
                              }
                            </hlm-toggle-group>
                          }
                        </div>
                      }
                      <label class="mt-4 w-fit" hlmLabel for="maintenance-open-ended">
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
                  </div>
                  <div class="grid gap-2" hlmCardContent>
                    <pu-monitor-picker
                      [invalid]="monitorsMissing()"
                      [label]="'maintenance.monitors' | transloco"
                      [teamId]="selectedTeamStore.selectedTeamId()"
                      formControlName="monitors" />
                    @if (monitorsMissing()) {
                      <hlm-field-error>
                        {{ 'maintenance.monitorsRequired' | transloco }}
                      </hlm-field-error>
                    }
                  </div>
                </section>

                <ng-container [ngTemplateOutlet]="updates" />
              }
            </div>

            <div class="grid min-w-0 gap-6">
              @if (active && maintenance) {
                <pu-maintenance-overview [locale]="locale()" [maintenance]="maintenance" />
              } @else {
                <section hlmCard>
                  <div hlmCardHeader>
                    <div class="flex items-center gap-2">
                      <ng-icon name="lucideShieldAlert" />
                      <h3 hlmCardTitle>{{ 'maintenance.behavior' | transloco }}</h3>
                    </div>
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
                          class="justify-between gap-4"
                          [for]="'notify-' + event.value"
                          hlmLabel>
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

          <pu-save-bar
            [changed]="changes.isChanged()"
            [creating]="!maintenanceId()"
            [disabled]="isLoading()"
            [saving]="maintenanceStore.saving()"
            [submitText]="submitText() | transloco"
            (discard)="discard()"
            form="maintenance-form"
            submitId="maintenance-submit">
            <div class="flex flex-wrap gap-x-3" summary>
              <span class="font-medium" id="maintenance-summary">{{ summary() }}</span>
              @if (!active) {
                <span class="text-muted-foreground">
                  {{ 'maintenance.count' | transloco: {count: value().monitors.length} }}
                </span>
              }
            </div>
          </pu-save-bar>
        </form>
      }

      <ng-template #updates>
        @if (maintenance?.visibility === 'PUBLIC' && maintenanceId(); as id) {
          <pu-maintenance-updates
            [canEdit]="isTeamAdmin()"
            [compose]="!!compose()"
            [maintenanceId]="id" />
        }
      </ng-template>
    </div>
  `,
  selector: 'pu-maintenance-edit-page',
  imports: [
    TranslocoPipe,
    TimezoneInput,
    ReactiveFormsModule,
    NgIcon,
    ChoiceCards,
    DateTimeInput,
    MonitorPicker,
    ReminderPicker,
    SaveBar,
    MaintenanceBadge,
    MaintenanceOverview,
    MaintenanceUpdates,
    NgTemplateOutlet,
    ShadowRender,
    HlmAlertImports,
    HlmButtonImports,
    HlmCardImports,
    HlmEmptyImports,
    HlmFieldImports,
    HlmInputImports,
    HlmSkeletonImports,
    HlmSwitchImports,
    HlmLabelImports,
    HlmToggleGroupImports,
    Editor,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaintenanceEditPage implements OnInit {
  readonly maintenanceId = input<string>();
  /** Query parameter to start with a new public update */
  readonly compose = input<string>();
  protected readonly maintenanceStore = inject(MaintenanceStore);
  protected readonly zones = inject(InstanceAvailableTimezonesStore);
  protected readonly selectedTeamStore = inject(SelectedTeamStore);
  private readonly api = injectAPI();
  private readonly formBuilder = inject(FormBuilder).nonNullable;
  private readonly translocoService = inject(TranslocoService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  private readonly publicUpdates = viewChild(MaintenanceUpdates);

  /** Of the team, undefined while they are loading */
  private readonly deletedMonitorIds = signal<ReadonlySet<string> | undefined>(undefined);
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
    // Has no field, see `ScheduleValue`
    computedEnd: [''],
    timeZone: [Intl.DateTimeFormat().resolvedOptions().timeZone, Validators.required],
    visibility:
      this.formBuilder.control<BackendType['CreateMaintenanceDto']['visibility']>('INTERNAL'),
    alertBehavior:
      this.formBuilder.control<BackendType['CreateMaintenanceDto']['alertBehavior']>('SUPPRESS'),
    monitors: this.formBuilder.control<BackendType['MonitorMinResponse'][]>([]),
    notificationEvents: this.formBuilder.control<NotificationEvent[]>(['STARTED', 'ENDED']),
    reminderOffsetsMinutes: this.formBuilder.control<number[]>([15]),
  });

  protected readonly changes = injectFormChanges(this.form);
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
  protected readonly isTeamAdmin = computed(
    () => this.selectedTeamStore.selectedTeam()?.role === 'ADMIN',
  );
  /** Completed windows can not be edited, and active ones only after the backend has started them */
  protected readonly canEdit = computed(() => {
    const maintenance = this.maintenanceStore.maintenance();
    if (!maintenance) return !this.maintenanceId();
    return (
      this.isTeamAdmin() &&
      maintenance.state !== 'COMPLETED' &&
      (maintenance.state !== 'ACTIVE' || !!maintenance.startedAt)
    );
  });
  /** It can't be saved without the team and without knowing which monitors were deleted */
  protected readonly isLoading = computed(
    () =>
      !this.selectedTeamStore.selectedTeamId() ||
      (this.maintenanceStore.maintenance()?.state === 'UPCOMING' && !this.deletedMonitorIds()),
  );

  protected readonly monitorsMissing = computed(
    () => this.submitted() && !this.isActive() && !this.value().monitors.length,
  );

  /** Checks the schedule again, because the end can pass without a change to the form */
  private readonly checkedAt = signal(Date.now());
  private readonly schedule = computed(() => {
    this.checkedAt();
    return resolveSchedule(this.value(), this.storedSchedule());
  });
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
    const maintenance = this.maintenanceStore.maintenance();
    if (!this.maintenanceId()) return 'maintenance.hint';
    if (!maintenance || !this.selectedTeamStore.selectedTeam()) return undefined;
    if (maintenance.state === 'COMPLETED') {
      return this.isTeamAdmin() && maintenance.visibility === 'PUBLIC'
        ? 'maintenance.completedPublicHint'
        : 'maintenance.completedHint';
    }
    if (!this.isTeamAdmin()) return 'maintenance.memberHint';
    if (!this.canEdit()) return 'maintenance.startingHint';
    return this.isActive() ? 'maintenance.activeDescription' : 'maintenance.editDescription';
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
  private readonly dateFormat = computed(() =>
    dateTimeFormat(this.locale(), this.value().timeZone),
  );
  private readonly startsNowText = toSignal(
    this.translocoService.selectTranslate<string>('maintenance.startsNow'),
    {initialValue: ''},
  );
  private readonly openEndedText = toSignal(
    this.translocoService.selectTranslate<string>('maintenance.openEnded'),
    {initialValue: ''},
  );

  constructor() {
    injectBreadcrumbName(() => this.maintenanceStore.maintenance()?.title);

    this.zones.load();
    this.maintenanceStore.loadById(this.maintenanceId);
    effect(() => {
      const teamId = this.selectedTeamStore.selectedTeamId();
      // The list no longer shows monitors selected for the previous team.
      if (teamId && this.monitorsTeamId && teamId !== this.monitorsTeamId) {
        this.form.controls.monitors.setValue([]);
      }
      this.monitorsTeamId = teamId ?? this.monitorsTeamId;
    });

    // A maintenance keeps monitors that were deleted since, but can not be saved with them
    effect((onCleanup) => {
      const teamId = this.selectedTeamStore.selectedTeamId();
      this.deletedMonitorIds.set(undefined);
      if (!teamId || !this.canEdit() || this.maintenanceStore.maintenance()?.state !== 'UPCOMING')
        return;
      const subscription = allPages((page) =>
        this.api.get('/v1/monitor', {params: {query: {teamId, page, size: 100, deleted: true}}}),
      ).subscribe({
        next: (monitors) => this.deletedMonitorIds.set(new Set(monitors.map(({id}) => id))),
        error: () => toast.error(translate('maintenance.error')),
      });
      onCleanup(() => subscription.unsubscribe());
    });
    effect(() => {
      if (!this.deletedMonitorIds()) return;
      untracked(() => {
        const maintenance = this.maintenanceStore.maintenance();
        if (!maintenance) return;
        const control = this.form.controls.monitors;
        const selected = this.withoutDeleted(control.value);
        // Removing them is not a change of the user, but what they selected in the meantime is
        this.changes.sync({monitors: this.withoutDeleted(maintenance.monitors)});
        control.setValue(selected);
      });
    });

    effect(() => {
      const maintenance = this.maintenanceStore.maintenance();
      if (!maintenance) {
        return;
      }
      untracked(() => this.show(maintenance));
    });

    // The saved record replaces the form values, so changes made while saving would be lost.
    effect(() => {
      if (this.maintenanceStore.saving()) {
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
        // The new start is not part of the value of the form yet
        const value = {...this.form.getRawValue(), startsAt: current};
        if (previous === current || !value.endsAt) return;
        const end = moveEnd(value, previous, this.storedSchedule());
        if (end) this.setEnd(end);
      });

    // A time that was typed in is not the calculated one anymore, even if it is changed back to it
    this.form.controls.endsAt.valueChanges.pipe(takeUntilDestroyed()).subscribe((endsAt) => {
      const value = {...this.form.getRawValue(), endsAt};
      if (value.computedEnd && !isComputedEnd(value)) this.form.controls.computedEnd.setValue('');
    });
  }

  ngOnInit() {
    if (this.maintenanceId()) return;
    this.form.controls.startsAt.setValue(nextHour(this.form.controls.timeZone.value));
    this.setDuration(60);
  }

  protected setDuration(minutes: number) {
    this.setEnd(endAfter(this.form.getRawValue(), minutes, this.storedSchedule()));
  }

  /** Empty without an instant. The start then shows an error. */
  private setEnd(instant?: string) {
    const timeZone = this.form.controls.timeZone.value;
    const endsAt = instant ? toDateTimeLocal(instant, timeZone) : '';
    const stored = this.storedSchedule();
    // The field keeps the saved end on its own, so that going back to it is not a change
    const isStored =
      !!instant &&
      !!stored?.endsAt &&
      timeZone === stored.timeZone &&
      endsAt === toDateTimeLocal(stored.endsAt, timeZone) &&
      Math.abs(Date.parse(instant) - Date.parse(stored.endsAt)) < 60_000;
    this.form.patchValue({
      // Before the end, which removes it if it does not match
      computedEnd: instant && !isStored ? instant : '',
      endsAt,
    });
  }

  protected toggleNotification(event: NotificationEvent) {
    const control = this.form.controls.notificationEvents;
    const selected = control.value;
    control.setValue(
      selected.includes(event)
        ? selected.filter((item) => item !== event)
        : this.inOrder([...selected, event]),
    );
  }

  /** So that switching something off and on again is not a change */
  private inOrder(events: NotificationEvent[]) {
    return this.notificationEvents
      .map(({value}) => value)
      .filter((event) => events.includes(event));
  }

  private withoutDeleted(monitors: Maintenance['monitors']) {
    const deleted = this.deletedMonitorIds();
    return deleted ? monitors.filter(({id}) => !deleted.has(id)) : monitors;
  }

  /** Replaces everything in the form with the saved values */
  private show(maintenance: Maintenance) {
    this.submitted.set(false);
    this.form.markAsUntouched();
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
      computedEnd: '',
      visibility: maintenance.visibility,
      alertBehavior: maintenance.alertBehavior,
      monitors: this.withoutDeleted(maintenance.monitors),
      notificationEvents: this.inOrder(maintenance.notificationEvents),
      reminderOffsetsMinutes: [...maintenance.reminderOffsetsMinutes].sort((a, b) => a - b),
    });
    this.changes.markSaved();
  }

  /** Goes back to the saved values, or leaves the page if there are none */
  protected discard() {
    const maintenance = this.maintenanceStore.maintenance();
    if (maintenance) this.show(maintenance);
    else
      void this.router.navigate([
        '/t',
        this.selectedTeamStore.storageSelectedTeamId(),
        'maintenance',
      ]);
  }

  protected finish({id, title}: Maintenance) {
    const hasUnsavedChanges = this.changes.isChanged() || !!this.publicUpdates()?.isChanged();
    this.maintenanceStore.finish({id, title, hasUnsavedChanges});
  }

  private storedSchedule() {
    const maintenance = this.maintenanceStore.maintenance();
    return maintenance && {...maintenance, active: maintenance.state === 'ACTIVE'};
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
    if (!teamId || this.maintenanceStore.saving() || !this.canEdit() || this.isLoading()) {
      return;
    }
    this.checkedAt.set(Date.now());
    const {startsAt, endsAt, startError, endError} = this.schedule();
    const monitorIds = value.monitors.map(({id}) => id);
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
