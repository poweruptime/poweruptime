import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {BadgeVariants, HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmTooltipImports} from '@spartan-ng/helm/tooltip';

import type {BackendType} from '@app/api';

type Maintenance = BackendType['MaintenanceResponse'];
type BadgeValue = Maintenance['state'] | Maintenance['visibility'] | Maintenance['alertBehavior'];

// i(lucideWrench, lucideCalendarClock, lucideCircleCheck, lucideLock, bootstrapGlobe)
// i(lucideCirclePause, lucideInfo, lucideBellRing)
const BADGES: Record<
  BadgeValue,
  {icon: string; label: string; variant: BadgeVariants['variant']; hint?: string}
> = {
  ACTIVE: {icon: 'lucideWrench', label: 'maintenance.active', variant: 'default'},
  UPCOMING: {icon: 'lucideCalendarClock', label: 'maintenance.upcoming', variant: 'secondary'},
  COMPLETED: {icon: 'lucideCircleCheck', label: 'maintenance.completed', variant: 'outline'},
  INTERNAL: {
    icon: 'lucideLock',
    label: 'maintenance.badge.INTERNAL',
    variant: 'outline',
    hint: 'maintenance.visibilityHint.INTERNAL',
  },
  PUBLIC: {
    icon: 'bootstrapGlobe',
    label: 'maintenance.badge.PUBLIC',
    variant: 'outline',
    hint: 'maintenance.visibilityHint.PUBLIC',
  },
  SUPPRESS: {
    icon: 'lucideCirclePause',
    label: 'maintenance.badge.SUPPRESS',
    variant: 'outline',
    hint: 'maintenance.behaviorHint.SUPPRESS',
  },
  DOWNGRADE: {
    icon: 'lucideInfo',
    label: 'maintenance.badge.DOWNGRADE',
    variant: 'outline',
    hint: 'maintenance.behaviorHint.DOWNGRADE',
  },
  ALLOW: {
    icon: 'lucideBellRing',
    label: 'maintenance.badge.ALLOW',
    variant: 'outline',
    hint: 'maintenance.behaviorHint.ALLOW',
  },
};

/** Shows the state, visibility or alert behavior of a maintenance */
@Component({
  template: `
    @let it = badge();
    <span
      [hlmTooltip]="it.hint ? (it.hint | transloco) : ''"
      [tooltipDisabled]="!it.hint"
      [variant]="it.variant"
      hlmBadge>
      <ng-icon [name]="it.icon" />
      {{ it.label | transloco }}
    </span>
  `,
  selector: 'pu-maintenance-badge',
  host: {class: 'inline-flex'},
  imports: [TranslocoPipe, NgIcon, HlmBadgeImports, HlmTooltipImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaintenanceBadge {
  readonly value = input.required<BadgeValue>();

  protected readonly badge = computed(() => BADGES[this.value()]);
}
