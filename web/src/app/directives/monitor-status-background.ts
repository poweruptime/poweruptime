import {Directive, input} from '@angular/core';

import {BackendType} from '@app/api';

@Directive({
  standalone: true,
  selector: '[monitor-status-background]',
  host: {
    class: 'text-white dark:text-black',
    // UP (green)
    '[class.bg-emerald-700]': 'status() === "UP"',
    '[class.dark:bg-emerald-600]': 'status() === "UP"',
    // DOWN (red)
    '[class.bg-red-600]': 'status() === "DOWN"',
    '[class.dark:bg-red-400]': 'status() === "DOWN"',
    // MAINTENANCE (blue)
    '[class.bg-blue-700]': 'status() === "MAINTENANCE"',
    '[class.dark:bg-blue-400]': 'status() === "MAINTENANCE"',
    // PENDING (amber)
    '[class.bg-amber-600]': 'status() === "PENDING"',
    '[class.dark:bg-amber-400]': 'status() === "PENDING"',
    // PAUSED (gray)
    '[class.bg-zinc-500]': 'status() === "PAUSED"',
    '[class.dark:bg-zinc-400]': 'status() === "PAUSED"',
  },
})
export class MonitorStatusBackground {
  status = input.required<BackendType['MonitorResponse']['status']>({
    alias: 'monitor-status-background',
  });
}
