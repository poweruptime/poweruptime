import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  AsyncValidatorFn,
  FormControl,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';

import {
  CdkDrag,
  CdkDragHandle,
  CdkDragPlaceholder,
  CdkDropList,
  CdkDropListGroup,
} from '@angular/cdk/drag-drop';

import {filter, map, of, take} from 'rxjs';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmEmptyImports} from '@spartan-ng/helm/empty';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';

import {BackendType, Database, injectAPI} from '@app/api';
import {ChipInput} from '@app/components/chip-input';
import {Editor} from '@app/components/editor';
import {ProfilePictureUpload} from '@app/components/profile-picture-upload';
import {FormLayout, FormSection, SaveBar} from '@app/components/settings';
import {AbstractModelEditFormComponent, FieldErrors, injectFormChanges} from '@app/form';
import {MonitorsSearchStore} from '@app/services';

import {
  GroupMonitor,
  StatusPageEditFormGroupMonitors,
} from './status-page-edit-form-group-monitors';

// i(bootstrapCardHeading)
@Component({
  template: `
    <form id="form" #formRef [formGroup]="form" (ngSubmit)="submit()">
      <pu-form-layout [label]="'form.sections' | transloco">
        <pu-form-section
          [title]="'statusPage.edit.identity.title' | transloco"
          [description]="'statusPage.edit.identity.description' | transloco"
          icon="bootstrapCardHeading">
          <div hlmFieldGroup>
            <pu-profile-picture-upload
              [disabled]="readonly()"
              [file]="statusPage()?.image"
              [label]="'statusPage.edit.image' | transloco"
              (fileId)="form.controls.imageId.setValue($event)" />

            <div class="grid items-start gap-6 sm:grid-cols-2">
              <hlm-field>
                <label for="name" hlmFieldLabel>{{ 'general.name' | transloco }}</label>
                <input
                  id="name"
                  [placeholder]="'statusPage.edit.identity.namePlaceholder' | transloco"
                  (blur)="suggestSlug()"
                  autocomplete="off"
                  formControlName="name"
                  hlmInput
                  type="text" />
                <pu-field-errors />
              </hlm-field>

              <hlm-field>
                <label for="slug" hlmFieldLabel>
                  {{ 'statusPage.edit.identity.slug' | transloco }}
                </label>
                <div hlmInputGroup>
                  <div class="text-muted-foreground" hlmInputGroupAddon>/public/s/</div>
                  <input
                    class="read-only:text-muted-foreground"
                    id="slug"
                    #slug
                    [readonly]="!isCreating()"
                    (keydown.enter)="slug.blur()"
                    autocomplete="off"
                    formControlName="slug"
                    hlmInputGroupInput
                    spellcheck="false"
                    type="text" />
                </div>
                <p hlmFieldDescription>
                  {{
                    (isCreating()
                      ? 'statusPage.edit.identity.slugHint'
                      : 'statusPage.edit.identity.slugFixed'
                    ) | transloco
                  }}
                </p>
                <pu-field-errors pattern="form.validation.slug" />
                <hlm-field-error validator="slugInUse">
                  {{ 'statusPage.edit.slugInUse' | transloco }}
                </hlm-field-error>
              </hlm-field>
            </div>
          </div>
        </pu-form-section>

        <pu-form-section
          [title]="'general.monitors' | transloco"
          [description]="'statusPage.edit.group.description' | transloco"
          icon="bootstrapActivity">
          @if (!readonly() && form.controls.groups.length > 0) {
            <button (click)="addGroup()" action hlmBtn size="sm" type="button" variant="outline">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPlusLg" />
              {{ 'statusPage.edit.group.add' | transloco }}
            </button>
          }
          <div
            class="group-list"
            [cdkDropListEnterPredicate]="isGroup"
            (cdkDropListDropped)="moveGroup($event.previousIndex, $event.currentIndex)"
            cdkDropList
            formArrayName="groups">
            <!-- In here, so that the list of the groups itself is not part of it -->
            <div class="grid grid-cols-1 gap-4" cdkDropListGroup>
              @for (group of form.controls.groups.controls; track group) {
                @let name =
                  group.controls.name.value || ('statusPage.edit.group.unnamed' | transloco);
                <section
                  class="bg-card rounded-xl border"
                  [attr.aria-label]="name"
                  [cdkDragDisabled]="readonly()"
                  [formGroup]="group"
                  cdkDrag>
                  <div
                    class="bg-muted min-h-40 rounded-xl border border-dashed"
                    *cdkDragPlaceholder></div>
                  <div class="bg-muted/40 flex items-start gap-2 rounded-t-xl border-b p-3">
                    @if (!readonly()) {
                      <button
                        class="text-muted-foreground cursor-grab touch-none"
                        [id]="'group-handle-' + $index"
                        [attr.aria-label]="'statusPage.edit.moveItem' | transloco: {name}"
                        (keydown.arrowDown)="$event.preventDefault(); moveGroup($index, $index + 1)"
                        (keydown.arrowUp)="$event.preventDefault(); moveGroup($index, $index - 1)"
                        cdkDragHandle
                        hlmBtn
                        size="icon"
                        type="button"
                        variant="ghost">
                        <ng-icon class="text-[length:--spacing(5)]" name="bootstrapGripVertical" />
                      </button>
                    }
                    <hlm-field class="max-w-md flex-1">
                      <label class="sr-only" [for]="'group-name-' + $index" hlmFieldLabel>
                        {{ 'statusPage.edit.group.name' | transloco }}
                      </label>
                      <input
                        [id]="'group-name-' + $index"
                        [placeholder]="'statusPage.edit.group.namePlaceholder' | transloco"
                        autocomplete="off"
                        formControlName="name"
                        hlmInput
                        type="text" />
                      <pu-field-errors />
                    </hlm-field>
                    @if (!readonly()) {
                      <button
                        class="ms-auto"
                        [attr.aria-label]="'general.removeItem' | transloco: {name}"
                        (click)="form.controls.groups.removeAt($index)"
                        hlmBtn
                        size="icon"
                        type="button"
                        variant="ghost">
                        <ng-icon class="text-[length:--spacing(4)]" name="bootstrapTrash3" />
                      </button>
                    }
                  </div>
                  <div class="grid grid-cols-1 gap-5 p-4">
                    <pu-status-page-edit-form-group-monitors
                      [(monitorSearch)]="monitorSearch"
                      [foundMonitors]="monitorsSearchStore.entities()"
                      [index]="$index"
                      [monitors]="monitors()"
                      [usedIds]="usedIds()"
                      (added)="addedMonitors.set([...addedMonitors(), $event])"
                      formControlName="monitorIds" />

                    @if (describedGroups().has(group)) {
                      <div class="grid gap-2">
                        <span hlmFieldTitle>{{ 'general.description' | transloco }}</span>
                        <!-- Editors are iframes, which are empty after they were moved on the page -->
                        @for (move of [moves()]; track move) {
                          <pu-editor [compact]="true" formControlName="description" />
                        }
                      </div>
                    } @else if (!readonly()) {
                      <button
                        class="text-muted-foreground w-fit"
                        (click)="describe(group)"
                        hlmBtn
                        size="sm"
                        type="button"
                        variant="ghost">
                        <ng-icon class="text-[length:--spacing(4)]" name="bootstrapTextParagraph" />
                        {{ 'statusPage.edit.group.addDescription' | transloco }}
                      </button>
                    }
                  </div>
                </section>
              } @empty {
                <div class="border border-dashed py-10" hlmEmpty>
                  <div hlmEmptyHeader>
                    <div hlmEmptyMedia variant="icon">
                      <ng-icon name="bootstrapCollection" />
                    </div>
                    <h3 hlmEmptyTitle>{{ 'statusPage.edit.group.emptyTitle' | transloco }}</h3>
                    <p hlmEmptyDescription>
                      {{ 'statusPage.edit.group.emptyDescription' | transloco }}
                    </p>
                  </div>
                  @if (!readonly()) {
                    <div hlmEmptyContent>
                      <button (click)="addGroup()" hlmBtn type="button">
                        <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPlusLg" />
                        {{ 'statusPage.edit.group.add' | transloco }}
                      </button>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
          @if (form.controls.groups.errors?.['required'] && form.controls.groups.touched) {
            <hlm-field-error class="mt-3" forceShow>
              {{ 'statusPage.edit.group.minOne' | transloco }}
            </hlm-field-error>
          }
        </pu-form-section>

        <pu-form-section
          [title]="'statusPage.edit.texts.title' | transloco"
          [description]="'statusPage.edit.texts.description' | transloco"
          icon="bootstrapTextParagraph">
          <div hlmFieldGroup>
            <div class="grid gap-2">
              <span hlmFieldTitle>{{ 'general.description' | transloco }}</span>
              <p hlmFieldDescription>{{ 'statusPage.edit.texts.descriptionHint' | transloco }}</p>
              <pu-editor [compact]="true" formControlName="description" />
            </div>
            <div class="grid gap-2">
              <span hlmFieldTitle>{{ 'general.footer' | transloco }}</span>
              <p hlmFieldDescription>{{ 'statusPage.edit.texts.footerHint' | transloco }}</p>
              <pu-editor [compact]="true" formControlName="footer" />
            </div>
          </div>
        </pu-form-section>

        <pu-form-section
          [title]="'statusPage.edit.domainNames.title' | transloco"
          [description]="'statusPage.edit.domainNames.description' | transloco"
          icon="bootstrapGlobe">
          <div class="grid max-w-xl gap-3">
            <label for="domainNames" hlmFieldLabel>{{ 'general.domainNames' | transloco }}</label>
            <pu-chip-input
              [itemValidators]="domainValidators"
              [normalize]="normalizeDomain"
              formControlName="domainNames"
              icon="bootstrapGlobe"
              inputId="domainNames"
              placeholder="status.example.com" />
            @if (form.controls.domainNames.errors?.['domainNameInUse']; as inUse) {
              <hlm-field-error forceShow>
                {{ 'statusPage.edit.domainNames.inUse' | transloco: inUse }}
              </hlm-field-error>
            }
          </div>
        </pu-form-section>

        @if (!isCreating() && !readonly()) {
          <pu-form-section
            [title]="'statusPage.edit.delete.title' | transloco"
            [navTitle]="'general.delete' | transloco"
            destructive
            icon="bootstrapTrash3">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <p class="text-muted-foreground max-w-prose">
                {{ 'statusPage.edit.delete.description' | transloco }}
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
          [submitText]="isCreating() ? ('statusPage.edit.submit' | transloco) : undefined"
          (discard)="discard.emit()" />
      }
    </form>
  `,
  styles: `
    .cdk-drag-animating,
    .group-list.cdk-drop-list-dragging section:not(.cdk-drag-placeholder) {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }
  `,
  selector: 'pu-status-page-edit-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [MonitorsSearchStore],
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    NgIcon,
    CdkDropList,
    CdkDropListGroup,
    CdkDrag,
    CdkDragHandle,
    CdkDragPlaceholder,
    ChipInput,
    Editor,
    FieldErrors,
    FormLayout,
    FormSection,
    ProfilePictureUpload,
    SaveBar,
    StatusPageEditFormGroupMonitors,
    HlmButtonImports,
    HlmEmptyImports,
    HlmFieldImports,
    HlmInputImports,
    HlmInputGroupImports,
  ],
})
export class StatusPageEditForm extends AbstractModelEditFormComponent<
  BackendType['CreateStatusPageDto'],
  BackendType['UpdateStatusPageDto']
> {
  private readonly api = injectAPI();
  protected readonly monitorsSearchStore = inject(MonitorsSearchStore);

  /** What belongs to this page is not taken. The validators need it before the input is set. */
  private saved: {slug?: string; domainNames: string[]} = {domainNames: []};

  override form = this.fb.nonNullable.group({
    teamId: [undefined as string | undefined, [Validators.required]],
    name: [
      '',
      [
        Validators.required,
        Validators.minLength(Database.MIN_NAME_LENGTH),
        Validators.maxLength(Database.MAX_NAME_LENGTH),
      ],
    ],
    slug: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(Database.MIN_SLUG_LENGTH),
        Validators.maxLength(Database.MAX_SLUG_LENGTH),
        Validators.pattern(Database.SLUG_REGEX),
      ],
      asyncValidators: [this.asyncSlugInUseValidator()],
      updateOn: 'blur',
    }),
    description: [undefined as string | undefined],
    footer: [undefined as string | undefined],
    imageId: [null as string | null],
    groups: this.fb.nonNullable.array<ReturnType<typeof this.createGroup>>(
      [],
      [Validators.required],
    ),
    domainNames: new FormControl<string[]>([], {
      nonNullable: true,
      asyncValidators: [this.asyncDomainNameUseValidator()],
    }),
  });

  protected readonly changes = injectFormChanges(this.form);

  readonly remove = output();
  readonly isSaving = input(false, {transform: booleanAttribute});
  readonly readonly = input(false, {transform: booleanAttribute});

  readonly statusPage = input(undefined, {
    transform: (it: BackendType['StatusPageResponse'] | undefined) => {
      this.isCreating.set(!it);
      if (!it) return undefined;
      this.saved = it;

      const groups = it.groups.map((group) =>
        this.createGroup({
          name: group.name ?? '',
          description: group.description,
          monitorIds: group.monitors.map(({monitor}) => monitor.id),
        }),
      );
      this.form.controls.groups.clear();
      groups.forEach((group) => this.form.controls.groups.push(group));
      this.describedGroups.set(new Set(groups.filter((group) => group.value.description)));

      this.changes.sync({
        name: it.name,
        slug: it.slug,
        description: it.description,
        footer: it.footer,
        imageId: it.image?.fileId ?? null,
        domainNames: it.domainNames,
      });
      return it;
    },
  });

  readonly selectedTeamId = input.required({
    transform: (it?: string) => {
      if (it) this.form.controls.teamId.setValue(it);
      return it;
    },
  });

  protected readonly monitorSearch = signal('');
  protected readonly addedMonitors = signal<GroupMonitor[]>([]);
  protected readonly monitors = computed<ReadonlyMap<string, GroupMonitor>>(
    () =>
      new Map(
        [
          ...(this.statusPage()?.groups ?? []).flatMap((it) => it.monitors.map((m) => m.monitor)),
          ...this.addedMonitors(),
        ].map((it) => [it.id, it]),
      ),
  );
  private readonly groups = toSignal(
    this.form.controls.groups.valueChanges.pipe(map(() => this.form.controls.groups.getRawValue())),
  );
  protected readonly usedIds = computed<ReadonlySet<string>>(
    () =>
      new Set(
        (this.groups() ?? this.form.controls.groups.getRawValue()).flatMap((it) => it.monitorIds),
      ),
  );

  protected readonly describedGroups = signal<ReadonlySet<unknown>>(new Set());
  protected readonly moves = signal(0);
  /** Monitors are dragged as well */
  protected readonly isGroup = (drag: CdkDrag<unknown>) => typeof drag.data !== 'string';

  protected readonly domainValidators = [
    Validators.minLength(Database.MIN_DOMAIN_LENGTH),
    Validators.maxLength(Database.MAX_DOMAIN_LENGTH),
    (control: AbstractControl) =>
      Validators.pattern(Database.DOMAIN_REGEX)(control)
        ? {message: 'form.validation.domain'}
        : null,
  ];
  /** People paste the whole address */
  protected readonly normalizeDomain = (value: string) =>
    value
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

  constructor() {
    super();

    effect(() => {
      if (this.readonly() || this.statusPage()?.deleted) this.form.disable();
    });

    this.monitorsSearchStore.load(
      computed(() => ({
        ...this.monitorsSearchStore.pageable(),
        teamId: this.selectedTeamId(),
        statuses: ['UP', 'DOWN', 'MAINTENANCE', 'PAUSED', 'PENDING'] as GroupMonitor['status'][],
        search: this.monitorSearch(),
      })),
    );
  }

  override submit() {
    if (!this.form.pending) {
      super.submit();
      return;
    }
    // The address and the domain names are still being checked
    this.form.statusChanges
      .pipe(
        filter((it) => it !== 'PENDING'),
        take(1),
      )
      .subscribe(() => super.submit());
  }

  protected addGroup() {
    this.form.controls.groups.push(this.createGroup());
    const index = this.form.controls.groups.length - 1;
    setTimeout(() => document.getElementById('group-name-' + index)?.focus());
  }

  protected describe(group: unknown) {
    this.describedGroups.update((it) => new Set([...it, group]));
  }

  protected moveGroup(from: number, to: number) {
    const groups = this.form.controls.groups;
    if (to < 0 || to >= groups.length) return;
    if (from !== to) {
      const group = groups.at(from);
      groups.removeAt(from, {emitEvent: false});
      groups.insert(to, group);
    }
    this.moves.update((it) => it + 1);
    // The element was moved, which takes the focus away
    setTimeout(() => document.getElementById('group-handle-' + to)?.focus());
  }

  /** Most addresses are just the name, so nobody has to type it twice */
  protected suggestSlug() {
    const slug = this.form.controls.slug;
    if (!this.isCreating() || slug.value) return;
    slug.setValue(
      this.form.controls.name.value
        .toLowerCase()
        .replace(/ä/g, 'ae')
        .replace(/ö/g, 'oe')
        .replace(/ü/g, 'ue')
        .replace(/ß/g, 'ss')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, Database.MAX_SLUG_LENGTH),
    );
  }

  private createGroup(
    group: {name: string; description?: string; monitorIds: string[]} = {name: '', monitorIds: []},
  ) {
    return this.fb.nonNullable.group({
      name: [group.name, [Validators.maxLength(Database.MAX_NAME_LENGTH)]],
      description: [group.description],
      monitorIds: [group.monitorIds],
    });
  }

  private asyncSlugInUseValidator(): AsyncValidatorFn {
    return (control: AbstractControl) =>
      control.value === this.saved.slug
        ? of(null)
        : this.api
            .get('/v1/status-page/free/slug/{slug}', {params: {path: {slug: control.value}}})
            .pipe(map(({it: free}): ValidationErrors | null => (free ? null : {slugInUse: true})));
  }

  private asyncDomainNameUseValidator(): AsyncValidatorFn {
    return (control: AbstractControl<string[] | null>) => {
      const own = this.saved.domainNames;
      const added = (control.value ?? []).filter((it) => !own.includes(it));
      if (added.length === 0) return of(null);

      return this.api
        .get('/v1/status-page/free/domain/{domainNames}', {
          params: {path: {domainNames: added.join(',')}},
        })
        .pipe(
          map((response): ValidationErrors | null => {
            const used = added.filter((_, index) => !response[index]?.it);
            return used.length > 0 ? {domainNameInUse: {domainNames: used.join(', ')}} : null;
          }),
        );
    };
  }
}
