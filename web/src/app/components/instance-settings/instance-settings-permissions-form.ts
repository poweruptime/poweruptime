import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {ReactiveFormsModule, Validators} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmLabelImports} from '@spartan-ng/helm/label';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';

import {BackendType} from '@app/api';
import {AbstractModelEditFormComponent, SaveButton, injectIsValid} from '@app/form';

@Component({
  template: `
    <form
      class="flex h-full justify-between"
      id="permissions-form"
      #formRef
      [formGroup]="form"
      (ngSubmit)="submit()"
      hlmCard>
      <div class="flex flex-col gap-6">
        <div hlmCardHeader>
          <div class="flex items-center gap-2">
            <ng-icon class="text-[length:--spacing(4)]" name="bootstrapShield" />
            <h3 hlmCardTitle>{{ 'general.permissions' | transloco }}</h3>
          </div>
          <p hlmCardDescription>Control user access and capabilities</p>
        </div>
        <div class="space-y-6" hlmCardContent>
          <div class="flex items-center justify-between space-x-2">
            <label class="flex items-center" hlmLabel for="isUserAllowedToCreateTeams">
              <hlm-switch
                class="mr-2"
                inputId="isUserAllowedToCreateTeams"
                formControlName="isUserAllowedToCreateTeams" />
              {{ 'instanceSettings.permissions.allowUsersToCreateTeams' | transloco }}
            </label>
          </div>
          <div class="grid gap-2">
            <label class="flex items-center" hlmLabel for="isUserAllowedToCreateApiTokens">
              <hlm-switch
                class="mr-2"
                inputId="isUserAllowedToCreateApiTokens"
                formControlName="isUserAllowedToCreateApiTokens" />
              {{ 'instanceSettings.permissions.allowUsersToCreateApiTokens' | transloco }}
            </label>
            <p class="text-muted-foreground text-sm">
              {{ 'instanceSettings.permissions.allowUsersToCreateApiTokensHint' | transloco }}
            </p>
          </div>
        </div>
      </div>
      <div hlmCardFooter>
        <pu-save-button [valid]="isValid()" form="permissions-form" />
      </div>
    </form>
  `,
  selector: 'pu-instance-settings-permissions-form',
  imports: [
    ReactiveFormsModule,
    SaveButton,
    TranslocoPipe,
    HlmCardImports,
    NgIcon,
    HlmLabelImports,
    HlmSwitchImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstanceSettingsPermissionsForm extends AbstractModelEditFormComponent<
  BackendType['InstanceSettingsResponse'],
  BackendType['InstanceSettingsResponse']
> {
  override disableInputFocus = true;
  override form = this.fb.nonNullable.group({
    isUserAllowedToCreateTeams: [false, [Validators.required]],
    isUserAllowedToCreateApiTokens: [false, [Validators.required]],
  });

  readonly isValid = injectIsValid(this.form);

  settings = input.required({
    transform: (it: BackendType['InstanceSettingsResponse']) => {
      this.form.patchValue(it);
      return it;
    },
  });
}
