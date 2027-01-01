import {DatePipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';

import {PageHeader, SettingsCard} from '@app/components/settings';
import {InfoStore} from '@app/services';
import {environment} from '@app/util';

interface Entry {
  /** Translation key */
  label: string;
  value?: string;
  date?: string;
  isEnabled?: boolean;
  href?: string;
}

/** Everything here comes from the environment of the server and can't be changed in the browser */
@Component({
  template: `
    <pu-page-header
      [title]="'instanceSettings.info' | transloco"
      [description]="'instanceSettings.system.description' | transloco" />

    @if (groups(); as groups) {
      <div class="grid items-start gap-6 @4xl:grid-cols-2">
        @for (group of groups; track group.title) {
          <pu-settings-card [title]="group.title | transloco" [icon]="group.icon">
            <dl class="-my-2 divide-y">
              @for (entry of group.entries; track entry.label) {
                <div class="flex items-center justify-between gap-4 py-2.5">
                  <dt class="text-muted-foreground">{{ entry.label | transloco }}</dt>
                  <dd class="min-w-0 text-end font-medium wrap-anywhere">
                    @if (entry.date; as date) {
                      <span class="tabular-nums">{{ date | date: 'yyyy.MM.dd HH:mm:ss ZZ' }}</span>
                    } @else if (entry.isEnabled !== undefined) {
                      <span class="inline-flex items-center gap-2">
                        <span
                          class="size-2 rounded-full"
                          [class]="
                            entry.isEnabled ? 'bg-emerald-500' : 'bg-muted-foreground/40'
                          "></span>
                        {{ (entry.isEnabled ? 'general.on' : 'general.off') | transloco }}
                        @if (entry.isEnabled && entry.href) {
                          <a
                            class="underline underline-offset-4"
                            [href]="entry.href"
                            target="_blank"
                            rel="noopener">
                            {{ 'general.open' | transloco }}
                          </a>
                        }
                      </span>
                    } @else {
                      <span class="font-mono text-sm">{{ entry.value || '–' }}</span>
                    }
                  </dd>
                </div>
              }
            </dl>
          </pu-settings-card>
        }

        <pu-settings-card
          [title]="'instanceSettings.system.oauth' | transloco"
          icon="bootstrapPersonCircle">
          <ul class="-my-2 divide-y">
            @for (provider of infoStore.oauth2Providers(); track provider.registrationId) {
              <li class="py-2.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-medium">{{ provider.clientName }}</span>
                  <span hlmBadge variant="secondary">{{ provider.registrationId }}</span>
                </div>
                <p class="text-muted-foreground mt-1 font-mono text-xs break-all">
                  {{ provider.clientId }}
                </p>
              </li>
            } @empty {
              <li class="text-muted-foreground py-2.5">
                {{ 'instanceSettings.system.oauthEmpty' | transloco }}
              </li>
            }
          </ul>
          <a
            class="mt-4"
            hlmBtn
            variant="outline"
            size="sm"
            target="_blank"
            rel="noopener"
            href="https://github.com/poweruptime/poweruptime/blob/main/infrastructure/README.md#oauth2-guide">
            {{ 'instanceSettings.system.oauthGuide' | transloco }}
            <ng-icon class="text-[length:--spacing(3.5)]" name="bootstrapBoxArrowUpRight" />
          </a>
        </pu-settings-card>
      </div>
    } @else {
      <div class="grid gap-6 @4xl:grid-cols-2">
        @for (i of [1, 2, 3, 4]; track i) {
          <hlm-skeleton class="h-64 w-full rounded-xl" />
        }
      </div>
    }
  `,
  selector: 'pu-instance-settings-info-page',
  host: {class: 'block @container'},
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    TranslocoPipe,
    NgIcon,
    PageHeader,
    SettingsCard,
    HlmBadgeImports,
    HlmButtonImports,
    HlmSkeletonImports,
  ],
})
export class InstanceSettingsInfoPage {
  protected readonly infoStore = inject(InfoStore);

  /**
   * t(instanceSettings.system.server, instanceSettings.system.host, general.port, instanceSettings.system.logLevel,
   * instanceSettings.system.startedAt, instanceSettings.system.serverTime, instanceSettings.system.runtime,
   * instanceSettings.system.java, instanceSettings.system.os, instanceSettings.system.osVersion, instanceSettings.system.arch,
   * instanceSettings.system.mail, instanceSettings.system.mailEnabled, instanceSettings.system.mailHost,
   * instanceSettings.system.mailPort, instanceSettings.system.features, instanceSettings.system.push,
   * instanceSettings.system.swagger, instanceSettings.system.tempNotifications, instanceSettings.system.rateLimit,
   * instanceSettings.system.rateLimitDuration, instanceSettings.system.rateLimitTries)
   * i(bootstrapServer, bootstrapDisplay, bootstrapEnvelope, bootstrapStars)
   */
  protected readonly groups = computed(
    (): {title: string; icon: string; entries: Entry[]}[] | undefined => {
      const it = this.infoStore.environment();
      if (!it) return undefined;

      const time = this.infoStore.time();
      const isOn = (value: string) => value.toLowerCase() === 'true';
      const system = (key: string) => `instanceSettings.system.${key}`;
      return [
        {
          title: system('server'),
          icon: 'bootstrapServer',
          entries: [
            {label: system('host'), value: this.infoStore.host()},
            ...(environment.isBetaOrDevChannel
              ? [{label: 'general.port', value: `${it.port}`}]
              : []),
            {label: system('logLevel'), value: it.logLevel},
            {label: system('startedAt'), date: time?.serverStartTime},
            {label: system('serverTime'), date: time?.serverTime},
          ],
        },
        {
          title: system('runtime'),
          icon: 'bootstrapDisplay',
          entries: [
            {label: system('java'), value: it.javaRuntimeVersion},
            {label: system('os'), value: it.osName},
            {label: system('osVersion'), value: it.osVersion},
            {label: system('arch'), value: it.osArch},
          ],
        },
        {
          title: system('mail'),
          icon: 'bootstrapEnvelope',
          entries: [
            {label: system('mailEnabled'), isEnabled: isOn(it.mailEnabled)},
            {label: system('mailHost'), value: it.mailHost},
            {label: system('mailPort'), value: `${it.mailPort}`},
          ],
        },
        {
          title: system('features'),
          icon: 'bootstrapStars',
          entries: [
            {label: system('push'), isEnabled: isOn(it.pushEnabled)},
            {
              label: system('swagger'),
              isEnabled: isOn(it.swaggerEnabled),
              href: '/api/swagger/docs',
            },
            {
              label: system('tempNotifications'),
              isEnabled: isOn(it.tempNotificationsEnabled),
              href: '/api/v1/public/temp-notification',
            },
            {label: system('rateLimit'), isEnabled: isOn(it.rateLimitEnabled)},
            {label: system('rateLimitDuration'), value: `${it.rateLimitDurationInSeconds} s`},
            {label: system('rateLimitTries'), value: `${it.rateLimitTries}`},
          ],
        },
      ];
    },
  );

  constructor() {
    this.infoStore.loadHost();
    this.infoStore.loadEnvironment();
    this.infoStore.loadOAuth2Providers();
    this.infoStore.loadTime();
  }
}
