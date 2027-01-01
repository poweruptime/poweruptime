import {ChangeDetectionStrategy, Component, input, output} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';

import {CopyIconButton} from '../../copy-icon-button';

@Component({
  template: `
    @let text =
      backupCodes().join(
        '
'
      );
    <h3 class="font-medium">{{ 'mfa.backupCodes.title' | transloco }}</h3>
    <p class="text-muted-foreground mt-1 max-w-prose">
      {{ 'mfa.backupCodes.description' | transloco }}
    </p>
    <ul class="bg-muted/50 my-4 grid max-w-md gap-2 rounded-lg border p-4 font-mono sm:grid-cols-3">
      @for (backupCode of backupCodes(); track $index) {
        <li>{{ backupCode }}</li>
      }
    </ul>
    <div class="flex flex-wrap items-center gap-2">
      <button (click)="done.emit()" hlmBtn type="button">
        {{ 'mfa.backupCodes.done' | transloco }}
      </button>
      <button (click)="download(text)" hlmBtn type="button" variant="outline">
        <ng-icon class="text-[length:--spacing(4)]" name="bootstrapDownload" />
        {{ 'general.download' | transloco }}
      </button>
      <pu-copy-icon-button [content]="text" />
    </div>
  `,
  selector: 'pu-mfa-backup-codes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CopyIconButton, TranslocoPipe, HlmButtonImports, NgIcon],
})
export class MFABackupCodes {
  backupCodes = input.required<string[]>();

  done = output();

  download(content: string): void {
    const blob = new Blob([content], {type: 'text/plain'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'poweruptime-backup-codes.txt';
    link.click();

    URL.revokeObjectURL(url);
  }
}
