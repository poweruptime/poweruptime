import {DatePipe, NgOptimizedImage} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';

import {GlobalMetadata, NgxMetaService} from '@davidlj95/ngx-meta/core';
import {OpenGraphMetadata} from '@davidlj95/ngx-meta/open-graph';
import {TranslocoPipe, TranslocoService} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmCardImports} from '@spartan-ng/helm/card';

import {RefreshInComponent, ShadowRender} from '@app/components';
import {MaintenanceTimeline} from '@app/components/maintenance-timeline';
import {StatusPageMonitorList} from '@app/components/status-page';
import {MonitorStatusText} from '@app/directives';
import {BackendImagePipe} from '@app/pipes';
import {PublicStatusPageStore} from '@app/services';

@Component({
  template: `
    <div class="flex flex-col gap-6">
      @let _preview = preview();
      @if (publicStatusPageStore.isFulfilled()) {
        @if (publicStatusPageStore.statusPage(); as statusPage) {
          <div class="flex items-center gap-4">
            @if (statusPage.image; as image) {
              <img
                class="rounded-xl"
                [ngSrc]="image.fileId | backendImage"
                [alt]="statusPage.name + ' Logo'"
                width="75"
                height="75"
                priority />
            }
            @if (_preview) {
              <h2 class="text-4xl font-bold">{{ statusPage.name }}</h2>
            } @else {
              <h1 class="text-4xl font-bold">{{ statusPage.name }}</h1>
            }
          </div>

          <section hlmCard>
            <div class="inline-flex items-center gap-2" hlmCardContent>
              @if (publicStatusPageStore.status() === 'UP') {
                <ng-icon
                  class="text-[length:--spacing(8)]"
                  [monitor-status-text]="'UP'"
                  name="bootstrapCheckCircleFill" />
                <span class="text-xl">{{ 'statusPage.public.operational' | transloco }}</span>
              } @else if (publicStatusPageStore.status() === 'MAINTENANCE') {
                <ng-icon
                  [monitor-status-text]="'MAINTENANCE'"
                  hlm
                  size="lg"
                  name="lucideCalendarClock" />
                <span class="text-xl">{{ 'maintenance.progress' | transloco }}</span>
              } @else {
                <ng-icon
                  class="text-[length:--spacing(8)]"
                  [monitor-status-text]="'DOWN'"
                  name="bootstrapExclamationCircleFill" />
                <span class="text-xl">{{ 'statusPage.public.issues' | transloco }}</span>
              }
            </div>
          </section>

          @if (statusPage.description; as it) {
            <pu-shadow-render [html]="it" />
          }

          @let activeMaintenances = statusPage.activeMaintenances ?? [];
          @let upcomingMaintenances = statusPage.upcomingMaintenances ?? [];
          @let completedMaintenances = statusPage.completedMaintenances ?? [];

          @if (activeMaintenances.length > 0 || upcomingMaintenances.length > 0) {
            <div class="grid gap-4">
              @if (activeMaintenances.length > 0) {
                <section hlmCard>
                  <div class="grid gap-3" hlmCardContent>
                    <h2 class="text-xl font-medium">{{ 'maintenance.activeTitle' | transloco }}</h2>
                    @for (maintenance of activeMaintenances; track maintenance.id) {
                      <div class="grid gap-1 border-t pt-3 first:border-t-0 first:pt-0">
                        <h3 class="font-medium">{{ maintenance.title }}</h3>
                        <p class="text-muted-foreground text-sm">
                          {{ maintenance.startsAt | date: 'medium' }} -
                          {{
                            maintenance.endsAt
                              ? (maintenance.endsAt | date: 'medium')
                              : ('maintenance.openEnded' | transloco)
                          }}
                        </p>
                        <pu-maintenance-timeline
                          [description]="maintenance.description"
                          [updates]="maintenance.updates" />
                      </div>
                    }
                  </div>
                </section>
              }

              @if (upcomingMaintenances.length > 0) {
                <section hlmCard>
                  <div class="grid gap-3" hlmCardContent>
                    <h2 class="text-xl font-medium">
                      {{ 'maintenance.upcomingTitle' | transloco }}
                    </h2>
                    @for (maintenance of upcomingMaintenances; track maintenance.id) {
                      <div class="grid gap-1 border-t pt-3 first:border-t-0 first:pt-0">
                        <h3 class="font-medium">{{ maintenance.title }}</h3>
                        <p class="text-muted-foreground text-sm">
                          {{ maintenance.startsAt | date: 'medium' }} -
                          {{
                            maintenance.endsAt
                              ? (maintenance.endsAt | date: 'medium')
                              : ('maintenance.openEnded' | transloco)
                          }}
                        </p>
                        <pu-maintenance-timeline
                          [description]="maintenance.description"
                          [updates]="maintenance.updates" />
                      </div>
                    }
                  </div>
                </section>
              }
            </div>
          }

          <div class="flex flex-col gap-10">
            @for (group of statusPage.groups; track group.id) {
              <div class="flex flex-col gap-2">
                <h2 class="text-xl">{{ group.name }}</h2>

                @if (group.description; as description) {
                  <pu-shadow-render [html]="description" />
                }

                <section hlmCard>
                  <div hlmCardContent>
                    <pu-status-page-monitor-list [monitors]="group.monitors" />
                  </div>
                </section>
              </div>
            }
          </div>

          @if (statusPage.footer; as it) {
            <pu-shadow-render class="mt-20" [html]="it" />
          }

          @if (completedMaintenances.length > 0) {
            <section hlmCard>
              <div class="grid gap-3" hlmCardContent>
                <h2 class="text-xl font-medium">{{ 'maintenance.completedTitle' | transloco }}</h2>
                @for (maintenance of completedMaintenances; track maintenance.id) {
                  <div class="grid gap-1 border-t pt-3 first:border-t-0 first:pt-0">
                    <h3 class="font-medium">{{ maintenance.title }}</h3>
                    <p class="text-muted-foreground text-sm">
                      {{ maintenance.startsAt | date: 'medium' }} -
                      {{
                        maintenance.endsAt
                          ? (maintenance.endsAt | date: 'medium')
                          : ('maintenance.openEnded' | transloco)
                      }}
                    </p>
                    <pu-maintenance-timeline
                      [description]="maintenance.description"
                      [updates]="maintenance.updates" />
                  </div>
                }
              </div>
            </section>
          }
        }

        @if (!_preview) {
          <refresh-in />
        }
      } @else if (publicStatusPageStore.isPending() && !_preview) {
        <refresh-in />
      } @else if (publicStatusPageStore.error()?.httpCode === 404) {
        <h1 class="mt-24 text-center text-4xl">{{ 'statusPage.public.notFound' | transloco }}</h1>
      }
    </div>
  `,
  selector: 'pu-public-status-page-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RefreshInComponent,
    StatusPageMonitorList,
    MaintenanceTimeline,
    ShadowRender,
    TranslocoPipe,
    HlmCardImports,
    NgIcon,
    MonitorStatusText,
    NgOptimizedImage,
    BackendImagePipe,
    DatePipe,
  ],
})
export class PublicStatusPagePage {
  private readonly ngxMetaService = inject(NgxMetaService);
  private readonly translocoService = inject(TranslocoService);
  private readonly document = inject(DOCUMENT);
  private readonly host = this.document.location.host;
  private readonly origin = this.document.location.origin;

  readonly publicStatusPageStore = inject(PublicStatusPageStore);

  statusPageSlug = input<string>();

  preview = input(false, {transform: booleanAttribute});

  constructor() {
    this.publicStatusPageStore.loadBySlug(
      computed(() => ({
        slug: this.statusPageSlug(),
        domain: this.host,
      })),
    );

    effect(() => {
      const statusPage = this.publicStatusPageStore.statusPage();

      // The preview is part of another page
      if (!statusPage || this.preview()) {
        return;
      }

      const status = this.publicStatusPageStore.status();

      const description = {
        UP: 'All services operational',
        MAINTENANCE: 'Scheduled maintenance in progress',
        DOWN: 'Some services experience issues',
      }[status];

      this.ngxMetaService.set({
        // It removes the language of the page otherwise
        locale: this.translocoService.getActiveLang(),
        title: `${statusPage.name} - poweruptime`,
        description,
        openGraph: {
          description,
          type: 'website',
          siteName: 'poweruptime',
          url: this.document.location.href,
          title: statusPage.name,
          image: {
            url: `${this.origin}/bff/v1/og/status-page?slug=${statusPage.slug}`,
            alt: `Image showing the name, description and the ${status} status`,
            type: 'image/png',
          },
        },
      } satisfies GlobalMetadata & OpenGraphMetadata);
    });
  }

  public reload() {
    this.publicStatusPageStore.loadBySlug({
      slug: this.statusPageSlug(),
      domain: this.host,
    });
  }
}
