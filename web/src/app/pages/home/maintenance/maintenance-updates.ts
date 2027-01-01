import {NgTemplateOutlet} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import {FormControl, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmSpinnerImports} from '@spartan-ng/helm/spinner';
import {HlmTooltipImports} from '@spartan-ng/helm/tooltip';

import type {BackendType} from '@app/api';
import {Editor} from '@app/components/editor';
import {MaintenanceTimeline} from '@app/components/maintenance-timeline';
import {injectFormChanges} from '@app/form';

import {MaintenanceStore} from './maintenance.store';

/** Publishes, edits and deletes the updates on the status page. They are saved apart from the form. */
@Component({
  template: `
    <section id="maintenance-updates" hlmCard>
      <div hlmCardHeader>
        <div class="flex items-center gap-2">
          <ng-icon name="lucideMegaphone" />
          <h3 hlmCardTitle>{{ 'maintenance.updates' | transloco }}</h3>
        </div>
        <p hlmCardDescription>{{ 'maintenance.updatesDescription' | transloco }}</p>
        @if (canEdit() && !draft()) {
          <div hlmCardAction>
            <button (click)="open()" type="button" hlmBtn size="sm" variant="outline">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPlusCircle" />
              {{ 'maintenance.addUpdate' | transloco }}
            </button>
          </div>
        }
      </div>
      <div class="grid gap-4" hlmCardContent>
        <ng-template #composer>
          <div class="grid gap-3" [attr.aria-label]="composerLabel() | transloco" role="group">
            <pu-editor [compact]="true" [formControl]="body" />
            <div class="flex flex-wrap gap-2">
              <button
                [disabled]="body.invalid || store.savingUpdate()"
                (click)="save()"
                type="button"
                hlmBtn
                size="sm">
                @if (store.savingUpdate()) {
                  <hlm-spinner />
                }
                {{ (draft()?.updateId ? 'general.save' : 'maintenance.publish') | transloco }}
              </button>
              <button
                [disabled]="store.savingUpdate()"
                (click)="close()"
                type="button"
                hlmBtn
                size="sm"
                variant="outline">
                {{ 'general.cancel' | transloco }}
              </button>
            </div>
          </div>
        </ng-template>

        <ng-template #actions let-update>
          @if (draft()?.updateId === update.id) {
            <ng-container [ngTemplateOutlet]="composer" />
          } @else if (!draft()) {
            <div class="mt-1 -ml-2 flex gap-1">
              <button
                [attr.aria-label]="'general.edit' | transloco"
                [hlmTooltip]="'general.edit' | transloco"
                (click)="open(update)"
                type="button"
                hlmBtn
                size="icon-sm"
                variant="ghost">
                <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPencilSquare" />
              </button>
              <button
                [attr.aria-label]="'general.delete' | transloco"
                [hlmTooltip]="'general.delete' | transloco"
                (click)="store.deleteUpdate({id: maintenanceId(), updateId: update.id})"
                type="button"
                hlmBtn
                size="icon-sm"
                variant="ghost">
                <ng-icon class="text-[length:--spacing(4)]" name="bootstrapTrashFill" />
              </button>
            </div>
          }
        </ng-template>

        @if (draft() && !draft()?.updateId) {
          <ng-container [ngTemplateOutlet]="composer" />
        }
        @if (store.updates().length) {
          <pu-maintenance-timeline
            [actions]="canEdit() ? actions : undefined"
            [updates]="store.updates()"
            hideTitle />
        } @else if (!draft()) {
          <p class="text-muted-foreground text-sm">{{ 'maintenance.updatesEmpty' | transloco }}</p>
        }
      </div>
    </section>
  `,
  selector: 'pu-maintenance-updates',
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    TranslocoPipe,
    NgIcon,
    Editor,
    MaintenanceTimeline,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    HlmTooltipImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaintenanceUpdates {
  protected readonly store = inject(MaintenanceStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly maintenanceId = input.required<string>();
  readonly canEdit = input(false);
  /** Starts with a new update, for links that lead here to write one */
  readonly compose = input(false);

  protected readonly draft = signal<{updateId?: string} | undefined>(undefined);
  protected readonly body = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  private readonly changes = injectFormChanges(new FormGroup({body: this.body}));
  /** An update that was written but not published */
  readonly isChanged = this.changes.isChanged;

  constructor() {
    afterNextRender(() => {
      if (!this.compose() || !this.canEdit()) return;
      this.open();
      this.host.nativeElement.scrollIntoView({block: 'start'});
    });

    // Text typed while a save is pending would be lost when the editor closes
    effect(() => {
      if (this.store.savingUpdate()) this.body.disable();
      else this.body.enable();
    });
  }

  protected composerLabel() {
    return this.draft()?.updateId ? 'maintenance.editUpdate' : 'maintenance.addUpdate';
  }

  protected open(update?: BackendType['MaintenanceUpdateRecord']) {
    this.body.reset(update?.body ?? '');
    this.changes.markSaved();
    this.draft.set({updateId: update?.id});
  }

  protected close() {
    this.body.reset();
    this.changes.markSaved();
    this.draft.set(undefined);
  }

  protected save() {
    const draft = this.draft();
    const body = this.body.value?.trim();
    if (!draft || !body) return;
    this.store.saveUpdate({
      id: this.maintenanceId(),
      updateId: draft.updateId,
      body,
      onSaved: () => {
        if (this.draft() === draft) this.close();
      },
    });
  }
}
