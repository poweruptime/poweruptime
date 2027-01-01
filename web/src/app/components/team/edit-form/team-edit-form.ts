import {ChangeDetectionStrategy, Component, booleanAttribute, input} from '@angular/core';
import {ReactiveFormsModule, Validators} from '@angular/forms';
import {RouterLink} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmSpinnerImports} from '@spartan-ng/helm/spinner';

import {BackendType, Database} from '@app/api';
import {CardSaveFooter, SettingsCard} from '@app/components/settings';
import {
  AbstractModelEditFormComponent,
  FieldErrors,
  injectFormChanges,
  injectIsValid,
} from '@app/form';

import {ProfilePictureUpload} from '../../profile-picture-upload';

/** Name and picture of a team, also used to create one */
@Component({
  template: `
    <form id="form" #formRef [formGroup]="form" (ngSubmit)="submit()">
      <pu-settings-card
        [title]="'team.identity.title' | transloco"
        [description]="'team.identity.description' | transloco"
        icon="bootstrapPeople">
        <div class="max-w-md" hlmFieldGroup>
          <pu-profile-picture-upload
            [disabled]="readonly()"
            [file]="team()?.image"
            [label]="'general.image.picture' | transloco"
            (fileId)="form.controls.imageId.setValue($event)" />

          <hlm-field>
            <label for="name" hlmFieldLabel>{{ 'general.name' | transloco }}</label>
            <input
              id="name"
              [placeholder]="'team.identity.placeholder' | transloco"
              autocomplete="off"
              formControlName="name"
              hlmInput
              type="text" />
            <pu-field-errors />
          </hlm-field>
        </div>
        <ng-container ngProjectAs="[footer]">
          @if (isCreating()) {
            <div class="bg-muted/40 flex flex-wrap items-center gap-2 border-t px-6 py-3">
              <button id="form-submit" [disabled]="isSaving()" hlmBtn type="submit">
                @if (isSaving()) {
                  <hlm-spinner />
                }
                {{ 'team.create.submit' | transloco }}
              </button>
              <a hlmBtn routerLink="/t" variant="ghost">{{ 'general.cancel' | transloco }}</a>
            </div>
          } @else if (!readonly()) {
            <pu-card-save-footer
              [changed]="changes.isChanged()"
              [disabled]="!isValid() || isSaving()" />
          }
        </ng-container>
      </pu-settings-card>
    </form>
  `,
  selector: 'pu-team-edit-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TranslocoPipe,
    FieldErrors,
    SettingsCard,
    CardSaveFooter,
    ProfilePictureUpload,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
    HlmSpinnerImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamEditForm extends AbstractModelEditFormComponent<
  BackendType['CreateTeamDto'],
  BackendType['UpdateTeamDto']
> {
  override form = this.fb.nonNullable.group({
    id: [undefined as string | undefined],
    name: [
      '',
      [
        Validators.required,
        Validators.minLength(Database.MIN_NAME_LENGTH),
        Validators.maxLength(Database.MAX_NAME_LENGTH),
      ],
    ],
    imageId: [null as string | null],
  });

  protected readonly isValid = injectIsValid(this.form);
  protected readonly changes = injectFormChanges(this.form);

  readonly isSaving = input(false, {transform: booleanAttribute});
  readonly readonly = input(false, {
    transform: (it: boolean) => {
      this.formDisabled = it;
      return it;
    },
  });

  readonly team = input(undefined, {
    transform: (it: BackendType['TeamResponse'] | undefined) => {
      this.isCreating.set(!it);
      if (it) this.changes.sync({id: it.id, name: it.name, imageId: it.image?.fileId ?? null});
      return it;
    },
  });
}
