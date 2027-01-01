import {DatePipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  input,
  signal,
  viewChild,
} from '@angular/core';

import {HlmTooltipImports} from '@spartan-ng/helm/tooltip';
import {linkedQueryParam, paramToNumber} from 'ngxtension/linked-query-param';
import {RepeatPipe} from 'ngxtension/repeat-pipe';

import {
  HeatmapDotBackgroundPipe,
  HeatmapDotNumberPipe,
  HeatmapXAxisFormattingPipe,
} from '@app/pipes';

import {BackendType} from '../api';

@Component({
  template: `
    @let _selected = selected();
    <div class="flex flex-row gap-2 overflow-x-auto pt-0.5 pb-8" #days>
      <div
        class="text-xxs bg-card after:from-card sticky start-0 z-10 -mb-8 flex flex-col gap-3 pr-2 pb-8 after:absolute after:inset-y-0 after:start-full after:w-3 after:bg-linear-to-r">
        <div class="heatmap-x-axis-label">Mon</div>
        <div class="heatmap-x-axis-label">Tue</div>
        <div class="heatmap-x-axis-label">Wed</div>
        <div class="heatmap-x-axis-label">Thu</div>
        <div class="heatmap-x-axis-label">Fri</div>
        <div class="heatmap-x-axis-label">Sat</div>
        <div class="heatmap-x-axis-label">Sun</div>
      </div>
      @for (entry of entries(); track entry.name; let index = $index) {
        @let _firstWeekNotFull = index === 0 && entry.series.length < 7;
        <div class="relative flex flex-col gap-2" [class.justify-end]="_firstWeekNotFull">
          @for (day of entry.series; track day.date) {
            @let number = day.value | heatmapDotNumber;
            @if (!_selected || _selected <= number) {
              <div
                class="heatmap-dot hover:scale-125"
                [class.animate-pulse]="
                  (day.date | date: 'yyyy-MM-dd') === (currentDate() | date: 'yyyy-MM-dd')
                "
                [style.background-color]="number | heatmapDotBackground"
                [hlmTooltip]="tooltip"></div>
            } @else {
              <div
                class="heatmap-dot border border-solid border-slate-900 hover:scale-125 dark:border-slate-700"
                [hlmTooltip]="tooltip"></div>
            }

            <ng-template #tooltip>
              <div class="flex flex-col">
                <span>{{ day.date | date: 'E, dd.MM.yyyy' }}</span>
                <span class="text-center font-bold">{{ day.value }}</span>
              </div>
            </ng-template>
          }

          @let xAxis = entry.name | heatmapXAxisFormatting;
          @if (xAxis !== '') {
            <span class="absolute -bottom-5 left-0">
              <span class="text-xxs whitespace-nowrap">
                {{ xAxis | date: 'MMM, yy' : 'en-US' }}
              </span>
            </span>
          }
        </div>
      }
    </div>
    <div class="flex flex-wrap gap-x-4 gap-y-2">
      @for (i of 11 | repeat; track i; let first = $first; let last = $last) {
        <div class="heatmap-legend-text flex h-3 items-center gap-1.5 whitespace-nowrap">
          @let number = i + '0' | heatmapDotNumber;
          <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -->
          <div
            class="heatmap-dot"
            [class.scale-125]="_selected === number"
            [style.background-color]="number | heatmapDotBackground"
            (keydown)="_selected === number ? selected.set(null) : selected.set(number)"
            (click)="_selected === number ? selected.set(null) : selected.set(number)"></div>
          @if (first) {
            <span>0%</span>
          } @else if (last) {
            <span>100%</span>
          } @else {
            <span>> {{ i }}0%</span>
          }
        </div>
      }
    </div>
  `,
  styles: `
    @reference "#styles.css";
    .heatmap-x-axis-label {
      @apply h-2 w-6;
    }

    .text-xxs {
      font-size: 0.7rem /* 12px */;
      line-height: 0.9rem /* 16px */;
    }

    .heatmap-dot {
      @apply h-3 w-3 cursor-pointer rounded-sm;
    }

    .heatmap-legend-text {
      font-size: 0.65rem;
      line-height: 0.9rem;
    }
  `,
  selector: 'pu-heatmap',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    HeatmapDotBackgroundPipe,
    HeatmapXAxisFormattingPipe,
    RepeatPipe,
    HeatmapDotNumberPipe,
    HlmTooltipImports,
  ],
})
export class Heatmap {
  currentDate = signal(new Date());

  entries = input.required<BackendType['DayUptimeStatistics'][]>();

  selected = linkedQueryParam('heatmap', {
    parse: paramToNumber(),
    queryParamsHandling: 'merge',
  });

  private readonly days = viewChild.required<ElementRef<HTMLElement>>('days');

  constructor() {
    // The latest days are the interesting ones, and they are at the end
    afterRenderEffect(() => {
      this.entries();
      const days = this.days().nativeElement;
      days.scrollLeft = days.scrollWidth;
    });
  }
}
