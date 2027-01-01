import {Directive, booleanAttribute, input} from '@angular/core';

import {BackendType} from '@app/api';

@Directive({
  standalone: true,
  selector: '[pu-tag]',
  host: {
    class:
      'inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium text-foreground ring-1 ring-inset ring-border transform transition duration-150 ease-in-out before:size-2 before:shrink-0 before:rounded-full',
    // Only the dot has the color, so that a red tag does not look like a monitor that is down
    '[class.hover:scale-105]': 'clickable()',

    '[class.before:bg-red-500]': 'variant() === "RED"',
    '[class.before:bg-blue-500]': 'variant() === "BLUE"',
    '[class.before:bg-green-500]': 'variant() === "GREEN"',
    '[class.before:bg-pink-500]': 'variant() === "PINK"',
    '[class.before:bg-yellow-500]': 'variant() === "YELLOW"',
  },
})
export class Tag {
  variant = input.required<BackendType['TagDto']['variant']>({
    alias: 'pu-tag',
  });
  clickable = input(false, {transform: booleanAttribute});
}
