import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {ReactiveFormsModule, Validators} from '@angular/forms';
import {RouterLink} from '@angular/router';

import {CdkTextareaAutosize} from '@angular/cdk/text-field';

import {distinctUntilChanged, map} from 'rxjs';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';
import {HlmTextareaImports} from '@spartan-ng/helm/textarea';

import {BackendType, Database, MonitorDataType} from '@app/api';
import {ChoiceCards} from '@app/components/choice-cards';
import {FormLayout, FormSection, SaveBar, SettingRow} from '@app/components/settings';
import {AbstractModelEditFormComponent, FieldErrors, injectFormChanges} from '@app/form';
import {NANO_ID_SMALL_LENGTH, injectLabel, nanoid} from '@app/util';

import {TagSelector} from '../../tag-selector';
import {NotificationMethodPicker} from '../notification-method-picker';
import {MonitorEditFormData} from './monitor-edit-form-data';
import {MonitorEditFormDataService} from './monitor-edit-form-data.service';
import {MonitorEditFormHttpSections} from './monitor-edit-form-http-sections';
import {
  TestIntervalUnits,
  getTestInterval,
  getTestIntervalSeconds,
  testIntervalDaysValidators,
  testIntervalHoursValidators,
  testIntervalMinutesValidators,
  testIntervalSecondsValidators,
} from './test-interval';

/**
 * The most common types first.
 * t(monitor.typeHint.HTTP, monitor.typeHint.TCP, monitor.typeHint.ICMP, monitor.typeHint.SSL_CERTIFICATE,
 * monitor.typeHint.DNS, monitor.typeHint.DOMAIN_EXPIRY, monitor.typeHint.PUSH, monitor.typeHint.SMTP,
 * monitor.typeHint.WEBSOCKET, monitor.typeHint.GRPC, monitor.typeHint.POSTGRESQL, monitor.typeHint.MYSQL,
 * monitor.typeHint.REDIS, monitor.typeHint.RABBITMQ, monitor.typeHint.MQTT)
 */
const types = (
  [
    'HTTP',
    'TCP',
    'ICMP',
    'SSL_CERTIFICATE',
    'DNS',
    'DOMAIN_EXPIRY',
    'PUSH',
    'SMTP',
    'WEBSOCKET',
    'GRPC',
    'POSTGRESQL',
    'MYSQL',
    'REDIS',
    'RABBITMQ',
    'MQTT',
  ] satisfies MonitorDataType[]
).map((value) => ({
  value,
  label: `monitor.checker.${value}`,
  hint: `monitor.typeHint.${value}`,
}));

// i(bootstrapGrid, bootstrapTags)
@Component({
  template: `
    <form id="form" #formRef [formGroup]="form" (ngSubmit)="submit()">
      <pu-form-layout [label]="'form.sections' | transloco">
        @if (isCreating()) {
          <pu-form-section
            [title]="'monitor.edit.type.title' | transloco"
            [description]="'monitor.edit.type.description' | transloco"
            [navTitle]="'general.type' | transloco"
            icon="bootstrapGrid">
            <pu-choice-cards [choices]="types" [twoColumns]="true" formControlName="type" />
          </pu-form-section>
        }

        <pu-form-section
          [title]="'monitor.edit.target.title' | transloco"
          [description]="'monitor.typeHint.' + type() | transloco"
          icon="bootstrapCrosshair">
          <div hlmFieldGroup>
            <div class="grid gap-6" [class.sm:grid-cols-[minmax(0,1fr)_14rem]]="!isCreating()">
              <hlm-field>
                <label for="name" hlmFieldLabel>{{ 'general.name' | transloco }}</label>
                <input
                  id="name"
                  [placeholder]="'monitor.edit.namePlaceholder' | transloco"
                  autocomplete="off"
                  formControlName="name"
                  hlmInput
                  type="text" />
                <pu-field-errors />
              </hlm-field>
              @if (!isCreating()) {
                <hlm-field>
                  <label for="type" hlmFieldLabel>{{ 'general.type' | transloco }}</label>
                  <hlm-select [itemToString]="typeLabel()" formControlName="type">
                    <hlm-select-trigger class="w-full" buttonId="type">
                      <hlm-select-value />
                    </hlm-select-trigger>
                    <hlm-select-content *hlmSelectPortal>
                      @for (type of types; track type.value) {
                        <hlm-select-item [value]="type.value">
                          {{ type.label | transloco }}
                        </hlm-select-item>
                      }
                    </hlm-select-content>
                  </hlm-select>
                </hlm-field>
              }
            </div>
            <pu-monitor-edit-form-data [type]="type()" />
          </div>
        </pu-form-section>

        <pu-form-section
          [title]="'monitor.edit.schedule.title' | transloco"
          [description]="'monitor.edit.schedule.description' | transloco"
          icon="bootstrapClock">
          <div hlmFieldGroup>
            <div class="grid gap-6 sm:grid-cols-2">
              <hlm-field>
                <label for="testInterval" hlmFieldLabel>
                  {{ 'monitor.edit.interval' | transloco }}
                </label>
                <div class="flex gap-2">
                  <input
                    class="min-w-0 flex-1"
                    id="testInterval"
                    formControlName="testInterval"
                    hlmInput
                    step="1"
                    type="number" />
                  <label class="sr-only" for="testIntervalUnit">
                    {{ 'monitor.edit.intervalUnit' | transloco }}
                  </label>
                  <hlm-select [itemToString]="unitLabel()" formControlName="testIntervalUnit">
                    <hlm-select-trigger class="w-32" buttonId="testIntervalUnit">
                      <hlm-select-value />
                    </hlm-select-trigger>
                    <hlm-select-content *hlmSelectPortal>
                      @for (unit of units; track unit) {
                        <hlm-select-item [value]="unit">{{ unitLabel()(unit) }}</hlm-select-item>
                      }
                    </hlm-select-content>
                  </hlm-select>
                </div>
                <pu-field-errors />
              </hlm-field>
              <hlm-field>
                <label for="retries" hlmFieldLabel>{{ 'monitor.edit.retries' | transloco }}</label>
                <input
                  id="retries"
                  formControlName="retries"
                  hlmInput
                  placeholder="1"
                  step="1"
                  type="number" />
                <p hlmFieldDescription>{{ 'monitor.edit.retriesHint' | transloco }}</p>
                <pu-field-errors />
              </hlm-field>
            </div>
            <pu-setting-row
              [label]="'monitor.edit.upsideDown' | transloco"
              [hint]="'monitor.edit.upsideDownHint' | transloco"
              for="upsideDown">
              <hlm-switch inputId="upsideDown" formControlName="upsideDown" />
            </pu-setting-row>
          </div>
        </pu-form-section>

        <pu-form-section
          [title]="'general.notifications' | transloco"
          [description]="'monitor.edit.notifications.description' | transloco"
          icon="bootstrapBell">
          @if (!readonly()) {
            <a
              [routerLink]="['/t', selectedTeamId(), 'notification-methods', 'new']"
              action
              hlmBtn
              size="sm"
              target="_blank"
              variant="outline">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPlusLg" />
              {{ 'notificationMethod.edit.create' | transloco }}
            </a>
          }
          <div hlmFieldGroup>
            <div class="grid gap-3">
              <span hlmFieldTitle>{{ 'general.notificationMethods' | transloco }}</span>
              <pu-notification-method-picker
                [label]="'general.notificationMethods' | transloco"
                [teamId]="selectedTeamId()"
                formControlName="notificationMethods" />
              @if (selectedMethods().length === 0) {
                <p class="text-muted-foreground flex items-center gap-2 text-sm">
                  <ng-icon name="bootstrapBellSlash" />
                  {{ 'monitor.edit.notifications.none' | transloco }}
                </p>
              }
            </div>
            <hlm-field class="max-w-xs">
              <label for="resendAfter" hlmFieldLabel>
                {{ 'monitor.edit.resendAfter' | transloco }}
              </label>
              <div hlmInputGroup>
                <input
                  id="resendAfter"
                  formControlName="resendAfter"
                  hlmInputGroupInput
                  step="1"
                  type="number" />
                <div hlmInputGroupAddon align="inline-end">
                  {{ 'monitor.edit.failedChecks' | transloco }}
                </div>
              </div>
              <p hlmFieldDescription>{{ 'monitor.edit.resendAfterHint' | transloco }}</p>
              <pu-field-errors />
            </hlm-field>
          </div>
        </pu-form-section>

        @if (type() === 'HTTP') {
          <pu-monitor-edit-form-http-sections />
        }

        <pu-form-section
          [title]="'monitor.edit.organize.title' | transloco"
          [description]="'monitor.edit.organize.description' | transloco"
          icon="bootstrapTags">
          <div hlmFieldGroup>
            <div class="grid gap-3">
              <label for="tags" hlmFieldLabel>{{ 'general.tags' | transloco }}</label>
              <pu-tag-selector
                [(searchTag)]="searchTag"
                [tags]="allTags()"
                [isPending]="isTagsSearchPending()"
                formControlName="tags" />
            </div>
            <hlm-field>
              <label for="description" hlmFieldLabel>{{ 'general.description' | transloco }}</label>
              <textarea
                id="description"
                [placeholder]="'monitor.edit.descriptionPlaceholder' | transloco"
                cdkTextareaAutosize
                cdkAutosizeMinRows="3"
                cdkAutosizeMaxRows="12"
                formControlName="description"
                hlmTextarea></textarea>
            </hlm-field>
          </div>
        </pu-form-section>

        @if (!isCreating() && !readonly()) {
          <pu-form-section
            [title]="'monitor.edit.delete.title' | transloco"
            destructive
            icon="bootstrapTrash3">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <p class="text-muted-foreground max-w-prose">
                {{ 'monitor.edit.delete.description' | transloco }}
              </p>
              <button (click)="remove.emit()" hlmBtn type="button" variant="destructive">
                {{ 'monitor.edit.delete.title' | transloco }}
              </button>
            </div>
          </pu-form-section>
        }
      </pu-form-layout>
      @if (!readonly()) {
        <pu-save-bar
          [changed]="changes.isChanged()"
          [creating]="isCreating()"
          [saving]="isSaving()"
          [submitText]="isCreating() ? ('monitor.edit.submit' | transloco) : undefined"
          (discard)="discard.emit()" />
      }
    </form>
  `,
  selector: 'pu-monitor-edit-form',
  providers: [MonitorEditFormDataService],
  imports: [
    ReactiveFormsModule,
    RouterLink,
    CdkTextareaAutosize,
    TranslocoPipe,
    NgIcon,
    ChoiceCards,
    FieldErrors,
    FormLayout,
    FormSection,
    MonitorEditFormData,
    MonitorEditFormHttpSections,
    NotificationMethodPicker,
    SaveBar,
    SettingRow,
    TagSelector,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
    HlmInputGroupImports,
    HlmSelectImports,
    HlmSwitchImports,
    HlmTextareaImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorEditForm extends AbstractModelEditFormComponent<
  BackendType['CreateMonitorDto'],
  BackendType['UpdateMonitorDto']
> {
  protected readonly types = types;
  protected readonly typeLabel = injectLabel((type: string) => `monitor.checker.${type}`);
  /** t(monitor.edit.units.seconds, monitor.edit.units.minutes, monitor.edit.units.hours, monitor.edit.units.days) */
  protected readonly units: TestIntervalUnits[] = ['seconds', 'minutes', 'hours', 'days'];
  protected readonly unitLabel = injectLabel((unit: string) => `monitor.edit.units.${unit}`);

  private readonly monitorEditFormDataService = inject(MonitorEditFormDataService);

  override form = this.fb.nonNullable.group({
    id: [undefined as string | undefined],
    teamId: [undefined as string | undefined, [Validators.required]],
    name: [
      '',
      [
        Validators.required,
        Validators.minLength(Database.MIN_NAME_LENGTH),
        Validators.maxLength(Database.MAX_NAME_LENGTH),
      ],
    ],
    description: [undefined as string | undefined],
    type: ['HTTP' as MonitorDataType, [Validators.required]],
    testIntervalUnit: ['minutes' as TestIntervalUnits, [Validators.required]],
    testInterval: [
      1,
      [
        Validators.required,
        Validators.pattern(Database.INTEGER_REGEX),
        ...testIntervalMinutesValidators,
      ],
    ],
    retries: [
      undefined as number | undefined,
      [Validators.pattern(Database.INTEGER_REGEX), Validators.min(1)],
    ],
    resendAfter: [
      undefined as number | undefined,
      [Validators.pattern(Database.INTEGER_REGEX), Validators.min(1)],
    ],
    upsideDown: [false],
    notificationMethods: [[] as BackendType['NotificationMethodMinResponse'][]],
    tags: [[] as BackendType['TagDto'][]],
  });

  protected readonly changes = injectFormChanges(this.form);
  protected readonly type = toSignal(this.form.controls.type.valueChanges, {
    initialValue: this.form.controls.type.value,
  });
  protected readonly selectedMethods = toSignal(
    this.form.controls.notificationMethods.valueChanges.pipe(map((it) => it ?? [])),
    {initialValue: []},
  );
  private serverType?: MonitorDataType;

  readonly remove = output();
  readonly isSaving = input(false, {transform: booleanAttribute});
  readonly readonly = input(false, {transform: booleanAttribute});

  monitor = input(undefined, {
    transform: (it: BackendType['MonitorMaxResponse'] | undefined) => {
      this.isCreating.set(!it);
      // Keeps an existing one, otherwise the address of a push monitor would change with every update from the server
      const {pushId} = this.monitorEditFormDataService.pushDataFormGroup.controls;
      if (!pushId.value) pushId.setValue(nanoid(NANO_ID_SMALL_LENGTH));

      if (!it) {
        return undefined;
      }

      // Every status change brings the monitor again, which must not undo what the user has chosen
      if (this.serverType !== it.data._type) {
        this.serverType = it.data._type;
        // Puts the right form in place, so that the data below has somewhere to go
        this.form.controls.type.setValue(it.data._type);
      }

      this.changes.sync({
        id: it.id,
        name: it.name,
        description: it.description,
        type: it.data._type,
        ...getTestInterval(it.testIntervalSeconds),
        retries: it.retries ?? null,
        resendAfter: it.resendAfter ?? null,
        upsideDown: it.upsideDown,
        notificationMethods: it.notificationMethods,
        tags: it.tags,
        ...(this.form.controls.type.value === it.data._type ? {data: it.data} : {}),
      });

      return it;
    },
  });

  selectedTeamId = input.required({
    transform: (it?: string) => {
      if (it) {
        this.lumber.log('selectedTeamId', 'set selected team', it);
        this.form.controls.teamId.setValue(it);
      }
      return it;
    },
  });

  readonly defaultNotificationMethods = input.required({
    transform: (it: BackendType['NotificationMethodResponse'][]) => {
      if (this.isCreating()) {
        this.form.controls.notificationMethods.patchValue(it);
      }
      return it;
    },
  });

  readonly allTags = input.required<BackendType['TagDto'][]>();
  readonly isTagsSearchPending = input.required<boolean>();
  searchTag = model('');

  constructor() {
    super();

    this.setFormCheckerType(this.form.controls.type.value);
    this.form.controls.type.valueChanges
      .pipe(takeUntilDestroyed(), distinctUntilChanged())
      .subscribe((type) => this.setFormCheckerType(type));

    effect(() => {
      if (this.readonly() || this.monitor()?.deleted) this.form.disable();
    });

    this.form.controls.testIntervalUnit.valueChanges
      .pipe(takeUntilDestroyed(), distinctUntilChanged())
      .subscribe((it) => this.setTestIntervalValidators(it));
  }

  override overrideRawValue(value: ReturnType<typeof this.form.getRawValue>): unknown {
    return {
      ...value,
      notificationMethodIds: value.notificationMethods.map((it) => it.id),
      testIntervalSeconds: getTestIntervalSeconds(value.testInterval, value.testIntervalUnit),
    };
  }

  private setFormCheckerType(type: MonitorDataType) {
    // @ts-expect-error Checker Form Control
    this.form.setControl('data', this.monitorEditFormDataService.formCheckerFactory(type));

    // @ts-expect-error Checker Form Control
    this.form.controls['data'].patchValue({
      _type: type,
    });
  }

  private setTestIntervalValidators(it: TestIntervalUnits) {
    this.form.controls.testInterval.removeValidators(testIntervalSecondsValidators);
    this.form.controls.testInterval.removeValidators(testIntervalMinutesValidators);
    this.form.controls.testInterval.removeValidators(testIntervalHoursValidators);
    this.form.controls.testInterval.removeValidators(testIntervalDaysValidators);

    switch (it) {
      case 'days':
        this.form.controls.testInterval.addValidators(testIntervalDaysValidators);
        break;
      case 'hours':
        this.form.controls.testInterval.addValidators(testIntervalHoursValidators);
        break;
      case 'minutes':
        this.form.controls.testInterval.addValidators(testIntervalMinutesValidators);
        break;
      case 'seconds':
      default:
        this.form.controls.testInterval.addValidators(testIntervalSecondsValidators);
        break;
    }

    this.form.controls.testInterval.updateValueAndValidity();
    this.form.updateValueAndValidity();
  }
}
