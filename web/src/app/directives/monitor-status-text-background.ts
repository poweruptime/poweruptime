import {Directive, input} from '@angular/core';

import {BackendType} from '@app/api';

import {MonitorStatusColor} from './monitor-status-color';
import {MonitorStatusText} from './monitor-status-text';

@Directive({
  standalone: true,
  selector: '[monitor-status-text-background]',
  host: {
    class: 'border border-1 font-medium',
    // UP (green)
    '[class.border-emerald-200]': 'status() === "UP"',
    '[class.dark:border-emerald-800]': 'status() === "UP"',
    // DOWN (red)
    '[class.border-red-200]': 'status() === "DOWN"',
    '[class.dark:border-red-800]': 'status() === "DOWN"',
    // MAINTENANCE (blue)
    '[class.border-blue-200]': 'status() === "MAINTENANCE"',
    '[class.dark:border-blue-800]': 'status() === "MAINTENANCE"',
    // PENDING (amber)
    '[class.border-amber-200]': 'status() === "PENDING"',
    '[class.dark:border-amber-800]': 'status() === "PENDING"',
    // PAUSED (gray)
    '[class.border-zinc-200]': 'status() === "PAUSED"',
    '[class.dark:border-zinc-800]': 'status() === "PAUSED"',
  },
  hostDirectives: [
    {
      directive: MonitorStatusText,
      inputs: ['monitor-status-text: monitor-status-text-background'],
    },
    {
      directive: MonitorStatusColor,
      inputs: ['monitor-status-color: monitor-status-text-background'],
    },
  ],
})
export class MonitorStatusTextBackground {
  status = input.required<BackendType['MonitorResponse']['status']>({
    alias: 'monitor-status-text-background',
  });
}
