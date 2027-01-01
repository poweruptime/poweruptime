import {Directive, input} from '@angular/core';

import {BackendType} from '@app/api';

@Directive({
  standalone: true,
  selector: '[monitor-status-color]',
  host: {
    // UP (green)
    '[class.bg-emerald-50]': 'status() === "UP"',
    '[class.text-emerald-700]': 'status() === "UP"',
    '[class.dark:bg-emerald-950]': 'status() === "UP"',
    '[class.dark:text-emerald-400]': 'status() === "UP"',
    // DOWN (red)
    '[class.bg-red-50]': 'status() === "DOWN"',
    '[class.text-red-700]': 'status() === "DOWN"',
    '[class.dark:bg-red-950]': 'status() === "DOWN"',
    '[class.dark:text-red-400]': 'status() === "DOWN"',
    // MAINTENANCE (blue)
    '[class.bg-blue-50]': 'status() === "MAINTENANCE"',
    '[class.text-blue-700]': 'status() === "MAINTENANCE"',
    '[class.dark:bg-blue-950]': 'status() === "MAINTENANCE"',
    '[class.dark:text-blue-400]': 'status() === "MAINTENANCE"',
    // PENDING (amber)
    '[class.bg-amber-50]': 'status() === "PENDING"',
    '[class.text-amber-700]': 'status() === "PENDING"',
    '[class.dark:bg-amber-950]': 'status() === "PENDING"',
    '[class.dark:text-amber-400]': 'status() === "PENDING"',
    // PAUSED (gray)
    '[class.bg-zinc-50]': 'status() === "PAUSED"',
    '[class.text-zinc-700]': 'status() === "PAUSED"',
    '[class.dark:bg-zinc-950]': 'status() === "PAUSED"',
    '[class.dark:text-zinc-400]': 'status() === "PAUSED"',
  },
})
export class MonitorStatusColor {
  status = input.required<BackendType['MonitorResponse']['status']>({
    alias: 'monitor-status-color',
  });
}
