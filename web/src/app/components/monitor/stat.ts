import {ChangeDetectionStrategy, Component, input} from '@angular/core';

/** One number with its label. The `hint` attribute marks the line below it */
@Component({
  template: `
    <span class="text-muted-foreground text-sm">{{ label() }}</span>
    <span class="text-2xl font-semibold tracking-tight tabular-nums"><ng-content /></span>
    <span class="text-muted-foreground line-clamp-2 text-sm"><ng-content select="[hint]" /></span>
  `,
  selector: 'pu-stat',
  host: {class: 'bg-card flex min-w-0 flex-col gap-0.5 px-5 py-4'},
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Stat {
  readonly label = input.required<string>();
}
