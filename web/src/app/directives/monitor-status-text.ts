import {Directive, input} from '@angular/core';

import {BackendType} from '@app/api';

@Directive({
  standalone: true,
  selector: '[monitor-status-text]',
  host: {
    // UP (green)
    '[class.text-emerald-700]': 'status() === "UP"',
    '[class.dark:text-emerald-400]': 'status() === "UP"',
    // DOWN (red)
    '[class.text-red-700]': 'status() === "DOWN"',
    '[class.dark:text-red-400]': 'status() === "DOWN"',
    // MAINTENANCE (blue)
    '[class.text-blue-700]': 'status() === "MAINTENANCE"',
    '[class.dark:text-blue-400]': 'status() === "MAINTENANCE"',
    // PENDING (amber)
    '[class.text-amber-700]': 'status() === "PENDING"',
    '[class.dark:text-amber-400]': 'status() === "PENDING"',
    // PAUSED (gray)
    '[class.text-zinc-700]': 'status() === "PAUSED"',
    '[class.dark:text-zinc-400]': 'status() === "PAUSED"',
  },
})
export class MonitorStatusText {
  status = input.required<BackendType['MonitorResponse']['status']>({
    alias: 'monitor-status-text',
  });
}
