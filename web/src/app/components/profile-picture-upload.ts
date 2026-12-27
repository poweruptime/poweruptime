import {NgOptimizedImage} from '@angular/common';
import {HttpClient} from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';

import {FileDragDropDirective} from '@dafnik/file';
import {translate} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {toast} from '@spartan-ng/brain/sonner';
import {HlmButtonImports} from '@spartan-ng/helm/button';

import {BackendType} from '@app/api';
import {BackendImagePipe} from '@app/pipes';
import {BACKEND_API_URL, isTooManyRequests} from '@app/util';

@Component({
  template: `
    @let _fileToShow = fileToShow();
    <div class="flex flex-col items-center justify-center gap-2">
      <div class="relative inline-flex">
        <div class="sr-only">
          <label for="ppUpload">{{ label() }}</label>
        </div>
        <button
          class="border-input relative size-16 overflow-hidden rounded-full border-dashed p-0"
          id="ppUpload"
          [maxSize]="maxSize"
          (click)="fileInput?.click()"
          type="button"
          hlmBtn
          fileDragDrop
          variant="outline"
          dragClass="border-[2px] bg-accent/50"
          accept="image/*">
          @if (_fileToShow; as fileToShow) {
            <img
              [ngSrc]="fileToShow.fileId | backendImage"
              width="140"
              height="140"
              alt="Preview of uploaded image" />
          } @else {
            <ng-icon class="text-[length:--spacing(4)] opacity-60" name="lucideCircleUserRound" />
          }
        </button>
        @if (_fileToShow) {
          <button
            class="border-background absolute -top-1 -right-1 size-6 rounded-full border-2"
            (click)="remove()"
            type="button"
            hlmBtn
            size="icon">
            <ng-icon class="text-[length:--spacing(3)]" name="lucideX" />
          </button>
        }
        <input
          class="hidden"
          #fileInput
          (change)="onFileSelected($event)"
          type="file"
          accept="image/*" />
      </div>
      @if (_fileToShow; as fileToShow) {
        <p class="text-muted-foreground truncate text-xs">
          {{ fileToShow.name }}
        </p>
      }
    </div>
  `,
  selector: 'pu-profile-picture-upload',
  imports: [FileDragDropDirective, HlmButtonImports, NgIcon, NgOptimizedImage, BackendImagePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePictureUpload {
  protected readonly maxSize = 5 * 1024 * 1024; // 5MB
  private readonly httpClient = inject(HttpClient);

  public readonly label = input.required();
  public readonly file = input<BackendType['FileResponse']>();

  readonly fileToShow = linkedSignal<BackendType['FileResponse'] | undefined>(this.file);

  readonly fileId = output<string | null>();

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const formData = new FormData();
      formData.append('file', input.files.item(0)!);

      this.httpClient
        .post<BackendType['FileResponse']>(`${BACKEND_API_URL}/v1/file`, formData)
        .subscribe({
          next: (file) => {
            this.fileToShow.set(file);
            this.fileId.emit(file.fileId);
          },
          error: (error) => {
            if (isTooManyRequests(error)) {
              toast.error(translate('general.tooManyRequests'));
            }
          },
        });
    }
  }

  remove() {
    this.fileToShow.set(undefined);
    this.fileId.emit(null);
  }
}
