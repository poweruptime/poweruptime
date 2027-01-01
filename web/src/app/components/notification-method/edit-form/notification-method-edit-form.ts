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

import {distinctUntilChanged} from 'rxjs';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';

import {BackendType, Database, NotificationMethodDataType} from '@app/api';
import {ChoiceCards} from '@app/components/choice-cards';
import {FormLayout, FormSection, SaveBar, SettingRow} from '@app/components/settings';
import {AbstractModelEditFormComponent, FieldErrors, injectFormChanges} from '@app/form';
import {NotificationMethodTemplateStore} from '@app/services';
import {injectLabel} from '@app/util';

import {MonitorSelector} from '../monitor-selector';
import {NotificationMethodEditFormData} from './notification-method-edit-form-data';
import {NotificationMethodEditFormDataService} from './notification-method-edit-form-data.service';
import {NotificationMethodEditTemplate} from './notification-method-edit-template';

/**
 * t(notificationMethod.senderHint.EMAIL, notificationMethod.senderHint.SLACK, notificationMethod.senderHint.DISCORD,
 * notificationMethod.senderHint.APPRISE)
 */
const types = (['EMAIL', 'SLACK', 'DISCORD', 'APPRISE'] satisfies NotificationMethodDataType[]).map(
  (value) => ({
    value,
    label: `notificationMethod.sender.${value}`,
    hint: `notificationMethod.senderHint.${value}`,
  }),
);

// i(bootstrapChatLeftText, bootstrapGrid, bootstrapSend)
@Component({
  template: `
    <form id="form" #formRef [formGroup]="form" (ngSubmit)="submit()">
      <pu-form-layout [label]="'form.sections' | transloco">
        @if (isCreating()) {
          <pu-form-section
            [title]="'notificationMethod.edit.type.title' | transloco"
            [navTitle]="'general.type' | transloco"
            icon="bootstrapGrid">
            <pu-choice-cards [choices]="types" [twoColumns]="true" formControlName="type" />
          </pu-form-section>
        }

        <pu-form-section
          [title]="'notificationMethod.edit.destination.title' | transloco"
          [description]="'notificationMethod.senderHint.' + type() | transloco"
          icon="bootstrapSend">
          <div hlmFieldGroup>
            <div class="grid gap-6" [class.sm:grid-cols-[minmax(0,1fr)_14rem]]="!isCreating()">
              <hlm-field>
                <label for="name" hlmFieldLabel>{{ 'general.name' | transloco }}</label>
                <input
                  id="name"
                  [placeholder]="'notificationMethod.edit.namePlaceholder' | transloco"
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
            <pu-notification-method-edit-form-data [type]="type()" />
          </div>
        </pu-form-section>

        <pu-form-section
          [title]="'general.monitors' | transloco"
          [description]="'notificationMethod.edit.monitors.description' | transloco"
          icon="bootstrapActivity">
          <div hlmFieldGroup>
            <div class="grid gap-3">
              <label for="monitors" hlmFieldLabel>
                {{ 'notificationMethod.edit.monitors.label' | transloco }}
              </label>
              <pu-monitor-selector
                [(searchMonitor)]="searchMonitors"
                [monitors]="allMonitors()"
                [isPending]="isMonitorsSearchPending()"
                formControlName="monitors" />
            </div>
            <pu-setting-row
              [label]="'notificationMethod.edit.useByDefault' | transloco"
              [hint]="'notificationMethod.edit.useByDefaultHint' | transloco"
              for="useByDefault">
              <hlm-switch inputId="useByDefault" formControlName="useByDefault" />
            </pu-setting-row>
          </div>
        </pu-form-section>

        <pu-form-section
          [title]="'notificationMethod.edit.template.title' | transloco"
          [description]="'notificationMethod.edit.template.description' | transloco"
          icon="bootstrapChatLeftText">
          <div class="grid gap-10">
            @if (notificationMethodTemplateStore.template(); as template) {
              @if (template.features?.includes('TITLE')) {
                <pu-notification-method-edit-template
                  [label]="'notificationMethod.edit.titleTemplate' | transloco"
                  [disableReset]="
                    form.controls.titleTemplate.getRawValue() === template.titleTemplate
                  "
                  (resetClick)="form.patchValue({titleTemplate: template.titleTemplate})"
                  formControlName="titleTemplate"
                  showReset />
              }
              <pu-notification-method-edit-template
                [html]="template.bodyType !== 'PLAIN'"
                [label]="'notificationMethod.edit.body' | transloco"
                [disableReset]="form.controls.bodyTemplate.getRawValue() === template.bodyTemplate"
                (resetClick)="form.patchValue({bodyTemplate: template.bodyTemplate})"
                formControlName="bodyTemplate"
                showReset />
            } @else {
              <hlm-skeleton class="h-24 w-full" />
              <hlm-skeleton class="h-64 w-full" />
            }
          </div>
        </pu-form-section>

        @if (!isCreating() && !readonly()) {
          <pu-form-section
            [title]="'notificationMethod.edit.delete.title' | transloco"
            [navTitle]="'general.delete' | transloco"
            destructive
            icon="bootstrapTrash3">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <p class="text-muted-foreground max-w-prose">
                {{ 'notificationMethod.edit.delete.description' | transloco }}
              </p>
              <button (click)="remove.emit()" hlmBtn type="button" variant="destructive">
                {{ 'general.delete' | transloco }}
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
          [submitText]="isCreating() ? ('notificationMethod.edit.submit' | transloco) : undefined"
          (discard)="discard.emit()">
          <button
            id="form-submit-test"
            [disabled]="isSaving()"
            (click)="saveAndTest()"
            hlmBtn
            type="button"
            variant="outline">
            <ng-icon class="text-[length:--spacing(4)]" name="bootstrapSendCheck" />
            {{ 'notificationMethod.edit.saveAndTest' | transloco }}
          </button>
        </pu-save-bar>
      }
    </form>
  `,
  selector: 'pu-notification-method-edit-form',
  providers: [NotificationMethodEditFormDataService, NotificationMethodTemplateStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    NgIcon,
    ChoiceCards,
    FieldErrors,
    FormLayout,
    FormSection,
    MonitorSelector,
    NotificationMethodEditFormData,
    NotificationMethodEditTemplate,
    SaveBar,
    SettingRow,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
    HlmSkeletonImports,
    HlmSwitchImports,
  ],
})
export class NotificationMethodEditForm extends AbstractModelEditFormComponent<
  BackendType['CreateNotificationMethodDto'],
  BackendType['UpdateNotificationMethodDto']
> {
  private readonly notificationMethodFormDataService = inject(
    NotificationMethodEditFormDataService,
  );

  readonly notificationMethodTemplateStore = inject(NotificationMethodTemplateStore);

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
    type: ['EMAIL' as NotificationMethodDataType, [Validators.required]],
    titleTemplate: [undefined as string | undefined],
    bodyTemplate: [undefined as string | undefined],
    useByDefault: [false],
    monitors: [[] as BackendType['MonitorMinResponse'][]],
  });

  protected readonly types = types;
  protected readonly typeLabel = injectLabel((type: string) => `notificationMethod.sender.${type}`);
  protected readonly changes = injectFormChanges(this.form);
  protected readonly type = toSignal(this.form.controls.type.valueChanges, {
    initialValue: this.form.controls.type.value,
  });
  private isTest = false;

  readonly remove = output();
  readonly isSaving = input(false, {transform: booleanAttribute});
  readonly readonly = input(false, {transform: booleanAttribute});

  readonly notificationMethod = input(undefined, {
    transform: (it: BackendType['NotificationMethodResponse'] | undefined) => {
      this.isCreating.set(!it);
      if (!it) return undefined;

      this.setFormCheckerType(it.data._type);
      this.changes.sync({...it, type: it.data._type});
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

  readonly allMonitors = input.required<BackendType['MonitorMinResponse'][]>();
  readonly isMonitorsSearchPending = input.required<boolean>();
  searchMonitors = model('');

  constructor() {
    super();

    this.setFormCheckerType(this.form.controls.type.value);
    this.form.controls.type.valueChanges
      .pipe(takeUntilDestroyed(), distinctUntilChanged())
      .subscribe((type) => this.setFormCheckerType(type));

    this.notificationMethodTemplateStore.loadByType(this.type);

    effect(() => {
      const template = this.notificationMethodTemplateStore.template();
      // The texts of another sender don't fit, because each one has its own format
      if (template && template.type !== this.notificationMethod()?.data._type) {
        this.form.patchValue({
          titleTemplate: template.titleTemplate,
          bodyTemplate: template.bodyTemplate,
        });
      }
    });

    effect(() => {
      if (this.readonly() || this.notificationMethod()?.deleted) this.form.disable();
    });
  }

  protected saveAndTest() {
    this.isTest = true;
    this.submit();
    this.isTest = false;
  }

  override overrideRawValue(value: ReturnType<typeof this.form.getRawValue>): unknown {
    return {
      ...value,
      monitorIds: value.monitors.map((it) => it.id),
      testSend: this.isTest,
    };
  }

  private setFormCheckerType(type: BackendType['NotificationMethodData']['_type']) {
    // @ts-expect-error Sender Form Control
    this.form.setControl(
      'data',
      this.notificationMethodFormDataService.formSenderDataFactory(type),
    );

    // @ts-expect-error Sender Form Control
    this.form.controls['data'].patchValue({
      _type: type,
    });
  }
}
