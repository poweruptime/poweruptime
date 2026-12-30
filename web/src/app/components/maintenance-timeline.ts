import {DatePipe, NgTemplateOutlet} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  booleanAttribute,
  input,
} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';

import type {BackendType} from '@app/api';

import {ShadowRender} from './shadow-render.component';

@Component({
  selector: 'pu-maintenance-timeline',
  imports: [DatePipe, NgTemplateOutlet, TranslocoPipe, ShadowRender],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (description(); as html) {
      <pu-shadow-render [html]="html" />
    }
    @if (updates().length) {
      @if (!hideTitle()) {
        <h4 class="mt-3 text-sm font-medium">{{ 'maintenance.updates' | transloco }}</h4>
      }
      <ol class="ms-1 mt-2 grid gap-4 border-s ps-4">
        @for (update of updates(); track update.id) {
          <li class="relative">
            <span class="bg-primary absolute -start-[1.3rem] top-2 size-2 rounded-full"></span>
            <time class="text-muted-foreground text-sm" [attr.datetime]="update.publishedAt">
              {{ update.publishedAt | date: 'medium' }}
            </time>
            <pu-shadow-render [html]="update.body" />
            <ng-container
              [ngTemplateOutlet]="actions() ?? null"
              [ngTemplateOutletContext]="{$implicit: update}" />
          </li>
        }
      </ol>
    }
  `,
})
export class MaintenanceTimeline {
  readonly actions = input<TemplateRef<{$implicit: BackendType['MaintenanceUpdateRecord']}>>();
  readonly description = input<string>();
  readonly hideTitle = input(false, {transform: booleanAttribute});
  readonly updates = input.required<BackendType['PublicMaintenanceResponse']['updates']>();
}
