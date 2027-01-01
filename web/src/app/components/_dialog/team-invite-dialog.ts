import {KeyValuePipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {NonNullableFormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {BrnDialogClose, BrnDialogRef, injectBrnDialogContext} from '@spartan-ng/brain/dialog';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmDialogImports} from '@spartan-ng/helm/dialog';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {HlmSpinnerImports} from '@spartan-ng/helm/spinner';

import {BackendType, Database} from '@app/api';
import {FieldErrors} from '@app/form';
import {TeamUsersStore} from '@app/services';
import {injectLabel} from '@app/util';

@Component({
  template: `
    <hlm-dialog-header>
      <h3 hlmDialogTitle>{{ 'team.invite' | transloco }}</h3>
      <p hlmDialogDescription>{{ 'team.inviteDialog.description' | transloco }}</p>
    </hlm-dialog-header>

    <form class="mt-4 grid gap-4" id="invite-form" [formGroup]="form" (ngSubmit)="submit()">
      <div class="grid gap-4" formArrayName="members">
        @for (member of form.controls.members.controls; track member; let index = $index) {
          <div class="grid gap-2" [formGroup]="member">
            <div class="flex items-start gap-2">
              <hlm-field class="min-w-0 flex-1">
                <label [class.sr-only]="index > 0" [for]="'invite-email-' + index" hlmFieldLabel>
                  {{ 'general.emailAddress' | transloco }}
                </label>
                <input
                  [id]="'invite-email-' + index"
                  autocomplete="off"
                  formControlName="email"
                  hlmInput
                  placeholder="you@example.com"
                  type="email" />
                <pu-field-errors />
              </hlm-field>
              <hlm-field class="w-32 shrink-0">
                <label [class.sr-only]="index > 0" [for]="'invite-role-' + index" hlmFieldLabel>
                  {{ 'general.role' | transloco }}
                </label>
                <hlm-select [itemToString]="roleLabel()" formControlName="role">
                  <hlm-select-trigger class="w-full" [buttonId]="'invite-role-' + index">
                    <hlm-select-value />
                  </hlm-select-trigger>
                  <hlm-select-content *hlmSelectPortal>
                    @for (role of roles; track role) {
                      <hlm-select-item [value]="role">{{ roleLabel()(role) }}</hlm-select-item>
                    }
                  </hlm-select-content>
                </hlm-select>
              </hlm-field>
              @if (form.controls.members.length > 1) {
                <button
                  [attr.aria-label]="
                    'general.removeItem' | transloco: {name: member.value.email || index + 1}
                  "
                  [class.mt-6]="index === 0"
                  (click)="removeMember(index)"
                  hlmBtn
                  size="icon"
                  type="button"
                  variant="ghost">
                  <ng-icon class="text-[length:--spacing(4)]" name="bootstrapTrash3" />
                </button>
              }
            </div>
            <!-- t(team.inviteDialog.error.mailNotFound, team.inviteDialog.error.rateLimitExceeded) -->
            <!-- t(team.inviteDialog.error.personalTeam, team.inviteDialog.error.alreadyInTeam) -->
            <!-- t(team.inviteDialog.error.unknownError) -->
            @for (error of member.errors | keyvalue; track error.key) {
              <p class="text-destructive text-sm" role="alert">
                {{ 'team.inviteDialog.error.' + error.key | transloco }}
              </p>
            }
          </div>
        }
      </div>
      <button class="w-fit" (click)="addMember()" hlmBtn size="sm" type="button" variant="outline">
        <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPlusLg" />
        {{ 'team.inviteDialog.add' | transloco }}
      </button>
      <p class="text-muted-foreground text-sm">{{ 'team.inviteDialog.roles' | transloco }}</p>
    </form>

    <hlm-dialog-footer class="mt-6">
      <button brnDialogClose hlmBtn type="button" variant="outline">
        {{ 'general.cancel' | transloco }}
      </button>
      <button
        id="invite-submit"
        [disabled]="teamUsersStore.isPending()"
        form="invite-form"
        hlmBtn
        type="submit">
        @if (teamUsersStore.isPending()) {
          <hlm-spinner />
        } @else {
          <ng-icon class="text-[length:--spacing(4)]" name="lucideSend" />
        }
        {{ 'team.send' | transloco }}
      </button>
    </hlm-dialog-footer>
  `,
  host: {class: 'sm:max-w-[520px]'},
  selector: 'pu-team-invite-dialog',
  imports: [
    ReactiveFormsModule,
    KeyValuePipe,
    TranslocoPipe,
    FieldErrors,
    NgIcon,
    BrnDialogClose,
    HlmButtonImports,
    HlmDialogImports,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
    HlmSpinnerImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamInviteDialog {
  private readonly dialogRef = inject(BrnDialogRef);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dialogContext = injectBrnDialogContext<{teamId: string}>();
  protected readonly teamUsersStore = inject(TeamUsersStore);

  protected readonly roles = ['MEMBER', 'ADMIN'] as const;
  protected readonly roleLabel = injectLabel((role: string) => `general.roles.${role}`);

  protected readonly form = this.fb.group({members: this.fb.array([this.newMember()])});

  private newMember() {
    return this.fb.group({
      role: ['MEMBER' as BackendType['InviteTeamUserDto']['role'], [Validators.required]],
      email: [
        '',
        [
          Validators.required,
          Validators.email,
          Validators.minLength(Database.MIN_MAIL_LENGTH),
          Validators.maxLength(Database.MAX_MAIL_LENGTH),
        ],
      ],
    });
  }

  protected addMember(): void {
    this.form.controls.members.push(this.newMember());
  }

  protected removeMember(index: number): void {
    this.form.controls.members.removeAt(index);
  }

  protected submit() {
    const members = this.form.controls.members;
    // What the server said about an address before must not block the next try
    for (const member of members.controls) member.updateValueAndValidity();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.teamUsersStore.invite({
      dialogRef: this.dialogRef,
      membersForm: members,
      teamId: this.dialogContext.teamId,
      members: this.form.getRawValue().members,
    });
  }
}
