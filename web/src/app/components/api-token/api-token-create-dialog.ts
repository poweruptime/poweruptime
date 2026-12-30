import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {NonNullableFormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';

import {TranslocoPipe, translate} from '@jsverse/transloco';
import {tapResponse} from '@ngrx/operators';
import {BrnDialogClose, injectBrnDialogContext} from '@spartan-ng/brain/dialog';
import {toast} from '@spartan-ng/brain/sonner';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmDialogImports} from '@spartan-ng/helm/dialog';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {addDays, endOfDay, format, parseISO} from 'date-fns';

import {BackendType, Database} from '@app/api';
import {CopyIconButton} from '@app/components/copy-icon-button';
import {injectIsValid} from '@app/form';
import {ApiTokensStore, TeamsStore} from '@app/services';

export interface ApiTokenCreateDialogContext {
  apiTokensStore: InstanceType<typeof ApiTokensStore>;
  teamId: string | undefined;
}

type Scope = BackendType['ApiTokenResponse']['scopes'][number];
type Access = 'none' | 'read' | 'write';
type Expiry = '30' | '90' | '365' | 'custom' | 'never';

@Component({
  template: `
    @if (createdToken(); as token) {
      <hlm-dialog-header>
        <h3 hlmDialogTitle>{{ 'apiToken.created.title' | transloco }}</h3>
        <p hlmDialogDescription>{{ 'apiToken.created.description' | transloco }}</p>
      </hlm-dialog-header>

      <div class="bg-muted/50 mt-4 flex items-center gap-2 rounded-lg border p-3">
        <code class="min-w-0 flex-1 font-mono text-sm break-all" id="api-token-value">
          {{ token }}
        </code>
        <pu-copy-icon-button [content]="token" />
      </div>
      <p class="text-muted-foreground mt-3 text-sm">
        {{ 'apiToken.created.usage' | transloco }}
        <code class="font-mono text-xs">Authorization: Bearer &lt;token&gt;</code>
      </p>

      <hlm-dialog-footer class="mt-6">
        <button type="button" hlmBtn brnDialogClose>{{ 'general.done' | transloco }}</button>
      </hlm-dialog-footer>
    } @else {
      <hlm-dialog-header>
        <h3 hlmDialogTitle>{{ 'apiToken.create' | transloco }}</h3>
        <p hlmDialogDescription>{{ 'apiToken.description' | transloco }}</p>
      </hlm-dialog-header>

      <form class="mt-4 grid gap-4" id="api-token-form" [formGroup]="form" (ngSubmit)="submit()">
        <hlm-field>
          <label hlmFieldLabel for="api-token-name">{{ 'general.name' | transloco }}</label>
          <input
            id="api-token-name"
            [placeholder]="'apiToken.namePlaceholder' | transloco"
            hlmInput
            formControlName="name"
            autocomplete="off" />
          @let nameErrors = form.controls.name.errors;
          @if (nameErrors?.['minlength']; as minlength) {
            <hlm-field-error>
              {{ 'form.validation.minlength' | transloco: minlength }}
            </hlm-field-error>
          }
          @if (nameErrors?.['maxlength']; as maxlength) {
            <hlm-field-error>
              {{ 'form.validation.maxlength' | transloco: maxlength }}
            </hlm-field-error>
          }
        </hlm-field>

        @if (!context.teamId) {
          <hlm-field>
            <label hlmFieldLabel for="api-token-team">{{ 'general.team' | transloco }}</label>
            <hlm-select [itemToString]="teamToString" formControlName="teamId">
              <hlm-select-trigger class="w-full" buttonId="api-token-team">
                <hlm-select-value [placeholder]="'apiToken.selectTeam' | transloco" />
              </hlm-select-trigger>
              <hlm-select-content *hlmSelectPortal>
                <hlm-select-group>
                  @for (team of teamsStore.entities(); track team.id) {
                    <hlm-select-item [value]="team.id">{{ team.name }}</hlm-select-item>
                  }
                </hlm-select-group>
              </hlm-select-content>
            </hlm-select>
            <p class="text-muted-foreground text-sm">{{ 'apiToken.teamHint' | transloco }}</p>
          </hlm-field>
        }

        <fieldset class="grid gap-2" formGroupName="access">
          <legend class="mb-2 text-sm font-medium">
            {{ 'apiToken.permissions' | transloco }}
          </legend>
          @for (resource of resources; track resource.key) {
            <div class="flex items-center justify-between gap-4">
              <label class="text-sm" [for]="'api-token-' + resource.key">
                {{ 'apiToken.resource.' + resource.key | transloco }}
              </label>
              <hlm-select [itemToString]="accessToString" [formControlName]="resource.key">
                <hlm-select-trigger class="w-44" [buttonId]="'api-token-' + resource.key">
                  <hlm-select-value />
                </hlm-select-trigger>
                <hlm-select-content *hlmSelectPortal>
                  <hlm-select-group>
                    @for (access of resource.accesses; track access) {
                      <hlm-select-item [value]="access">
                        {{ accessToString(access) }}
                      </hlm-select-item>
                    }
                  </hlm-select-group>
                </hlm-select-content>
              </hlm-select>
            </div>
          }
          @if (value().access?.monitor !== 'none') {
            <p class="text-muted-foreground text-sm">{{ 'apiToken.monitorHint' | transloco }}</p>
          }
        </fieldset>

        <hlm-field>
          <label hlmFieldLabel for="api-token-expiry">{{ 'apiToken.expiresAt' | transloco }}</label>
          <hlm-select [itemToString]="expiryToString" formControlName="expiry">
            <hlm-select-trigger class="w-full" buttonId="api-token-expiry">
              <hlm-select-value />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-group>
                @for (expiry of expiries; track expiry) {
                  <hlm-select-item [value]="expiry">{{ expiryToString(expiry) }}</hlm-select-item>
                }
              </hlm-select-group>
            </hlm-select-content>
          </hlm-select>
          @if (value().expiry === 'custom') {
            <input
              [attr.aria-label]="'apiToken.expiry.custom' | transloco"
              [min]="today"
              hlmInput
              type="date"
              formControlName="customExpiry" />
          }
          @if (value().expiry === 'never') {
            <p class="text-destructive text-sm" role="alert">
              {{ 'apiToken.expiry.neverWarning' | transloco }}
            </p>
          }
        </hlm-field>
      </form>

      <hlm-dialog-footer class="mt-6">
        <button [disabled]="pending()" type="button" hlmBtn variant="outline" brnDialogClose>
          {{ 'general.cancel' | transloco }}
        </button>
        <button
          id="api-token-submit"
          [disabled]="!isValid() || !scopes().length || !hasExpiry() || pending()"
          hlmBtn
          type="submit"
          form="api-token-form">
          {{ 'apiToken.create' | transloco }}
        </button>
      </hlm-dialog-footer>
    }
  `,
  host: {
    class: 'max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-[480px]',
  },
  selector: 'pu-api-token-create-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [TeamsStore],
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    CopyIconButton,
    BrnDialogClose,
    HlmButtonImports,
    HlmDialogImports,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
  ],
})
export class ApiTokenCreateDialog {
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly context = injectBrnDialogContext<ApiTokenCreateDialogContext>();
  protected readonly teamsStore = inject(TeamsStore);

  protected readonly today = format(new Date(), 'yyyy-MM-dd');
  protected readonly resources = [
    {key: 'monitor', accesses: ['none', 'read', 'write']},
    {key: 'maintenance', accesses: ['none', 'read', 'write']},
    {key: 'status-page', accesses: ['none', 'read', 'write']},
    {key: 'check-result', accesses: ['none', 'read']},
    {key: 'tag', accesses: ['none', 'read']},
  ] as const;
  protected readonly expiries: Expiry[] = ['30', '90', '365', 'custom', 'never'];

  // The selects would show the plain values otherwise
  protected readonly teamToString = (id: string) => this.teamsStore.entityMap()[id]?.name ?? '';
  protected readonly accessToString = (access: Access) => translate(`apiToken.access.${access}`);
  protected readonly expiryToString = (expiry: Expiry) =>
    expiry === 'custom' || expiry === 'never'
      ? translate(`apiToken.expiry.${expiry}`)
      : translate('apiToken.expiry.days', {days: expiry});

  protected readonly pending = signal(false);
  protected readonly createdToken = signal<string | undefined>(undefined);

  protected readonly form = this.fb.group({
    name: [
      '',
      [
        Validators.required,
        Validators.minLength(Database.MIN_NAME_LENGTH),
        Validators.maxLength(Database.MAX_NAME_LENGTH),
      ],
    ],
    teamId: [this.context.teamId ?? '', [Validators.required]],
    access: this.fb.group({
      monitor: ['none' as Access],
      maintenance: ['none' as Access],
      'status-page': ['none' as Access],
      'check-result': ['none' as Access],
      tag: ['none' as Access],
    }),
    expiry: ['90' as Expiry],
    customExpiry: [''],
  });

  protected readonly isValid = injectIsValid(this.form);
  protected readonly value = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  protected readonly scopes = computed(() =>
    Object.entries(this.value().access ?? {})
      .filter(([, access]) => access !== 'none')
      .map(([resource, access]) => `${resource}:${access}` as Scope),
  );
  protected readonly hasExpiry = computed(() => {
    const {expiry, customExpiry} = this.value();
    return expiry !== 'custom' || (!!customExpiry && customExpiry >= this.today);
  });

  constructor() {
    if (!this.context.teamId) {
      this.teamsStore.load({
        page: 0,
        size: 200,
        role: 'ADMIN',
        memberOnly: true,
        sort: ['name_asc'],
      });
    }
  }

  protected submit(): void {
    if (this.pending() || !this.isValid() || !this.scopes().length || !this.hasExpiry()) {
      return;
    }

    const {name, teamId} = this.form.getRawValue();

    this.pending.set(true);
    this.context.apiTokensStore
      .create({name, teamId, scopes: this.scopes(), expiresAt: this.getExpiresAt()})
      .pipe(
        tapResponse({
          next: ({token}) => {
            this.createdToken.set(token);
            this.context.apiTokensStore.reload();
          },
          error: (error: {error?: {message?: string}}) =>
            void toast.error(translate('apiToken.createError'), {
              description: error.error?.message,
            }),
          // Also reached without a response if the MFA dialog is cancelled
          finalize: () => this.pending.set(false),
        }),
      )
      .subscribe();
  }

  private getExpiresAt(): string | undefined {
    const {expiry, customExpiry} = this.form.getRawValue();
    switch (expiry) {
      case 'never':
        return undefined;
      case 'custom':
        return endOfDay(parseISO(customExpiry)).toISOString();
      default:
        return addDays(new Date(), Number(expiry)).toISOString();
    }
  }
}
