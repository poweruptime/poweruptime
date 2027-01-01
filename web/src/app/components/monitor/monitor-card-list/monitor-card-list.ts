import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {outputFromObservable} from '@angular/core/rxjs-interop';

import {
  CdkFixedSizeVirtualScroll,
  CdkVirtualForOf,
  CdkVirtualScrollViewport,
} from '@angular/cdk/scrolling';

import {Subject, throttleTime} from 'rxjs';

import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';
import {RepeatPipe} from 'ngxtension/repeat-pipe';

import type {BackendType} from '@app/api';
import {LastCheckResultsStore} from '@app/services';

import {MonitorCard} from './monitor-card';

@Component({
  template: `
    <cdk-virtual-scroll-viewport
      class="scroll-fade no-scrollbar h-full"
      (scrolledIndexChange)="triggerNextPage()"
      minBufferPx="1500"
      maxBufferPx="1500"
      itemSize="106">
      <pu-monitor-card
        *cdkVirtualFor="let monitor of entities(); trackBy: trackById"
        [monitor]="monitor"
        [showTeam]="showTeam()"
        style="width: 21rem; min-width: 21rem; padding-left: 2px; padding-right: 2px; padding-top: 2px" />

      @if (isPending()) {
        @for (i of 8 | repeat; track i) {
          <div class="px-0.5 pt-0.5" style="height: 106px">
            <hlm-skeleton class="h-[98px] w-full rounded-xl" />
          </div>
        }
      }
    </cdk-virtual-scroll-viewport>
  `,
  styles: `
    :host {
      height: 100%;
    }

    cdk-virtual-scroll-viewport {
      width: 21rem;
      min-width: 21rem;

      pu-monitor-card {
        display: block;
        height: 106px;
      }
    }
  `,
  selector: 'pu-monitor-card-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MonitorCard,
    RepeatPipe,
    CdkVirtualScrollViewport,
    CdkFixedSizeVirtualScroll,
    CdkVirtualForOf,
    HlmSkeletonImports,
  ],
})
export class MonitorCardList {
  protected readonly checkResultsStore = inject(LastCheckResultsStore);

  entities = input.required<BackendType['MonitorResponse'][]>();

  isPending = input.required<boolean>();

  readonly showTeam = input(false);

  private nextPage$ = new Subject<void>();
  protected nextPage = outputFromObservable(this.nextPage$.pipe(throttleTime(150)));

  private viewport = viewChild.required(CdkVirtualScrollViewport);

  protected triggerNextPage() {
    if (
      //note: scrolled container size must be greater than 0, we have to scroll from the top and bottom must have an offset smaller than 50 to trigger
      this.viewport().measureRenderedContentSize() > 0 &&
      this.viewport().measureScrollOffset('top') !== 0 &&
      this.viewport().measureScrollOffset('bottom') < 800
    ) {
      this.nextPage$.next();
    }
  }

  protected trackById(_: number, it: {id: unknown}) {
    return it?.id;
  }

  constructor() {
    this.checkResultsStore.watch(computed(() => this.entities().map((it) => it.id)));
  }
}
