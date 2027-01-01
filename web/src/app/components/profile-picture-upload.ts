import {NgOptimizedImage} from '@angular/common';
import {HttpClient} from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';

import {FileDragDropDirective} from '@dafnik/file';
import {TranslocoPipe, translate} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {toast} from '@spartan-ng/brain/sonner';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmSpinnerImports} from '@spartan-ng/helm/spinner';

import {BackendType} from '@app/api';
import {BackendImagePipe} from '@app/pipes';
import {BACKEND_API_URL, isTooManyRequests} from '@app/util';

const MAX_SIZE = 5 * 1024 * 1024;

/** Uploads an image right away and tells its id. It is used once the form around it is saved. */
@Component({
  template: `
    <hlm-field
      [disabled]="disabled()"
      (onFileAdded)="upload($any($event[0]).file)"
      fileDragDrop
      dragClass="ring-ring ring-2 ring-offset-4 ring-offset-card rounded-lg">
      <span [id]="id + '-label'" hlmFieldTitle>{{ label() }}</span>
      <div class="flex items-center gap-4">
        <div
          class="bg-muted text-muted-foreground grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border">
          @if (isUploading()) {
            <hlm-spinner />
          } @else if (fileToShow(); as file) {
            <img
              class="size-full object-cover"
              [ngSrc]="file.fileId | backendImage"
              [alt]="'general.image.preview' | transloco"
              width="140"
              height="140" />
          } @else {
            <ng-icon class="text-[length:--spacing(6)]" name="lucideImage" />
          }
        </div>
        <div class="grid gap-1.5">
          <div class="flex flex-wrap gap-2">
            <button
              [attr.aria-describedby]="id + '-label'"
              [disabled]="disabled() || isUploading()"
              (click)="fileInput.click()"
              hlmBtn
              size="sm"
              type="button"
              variant="outline">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapUpload" />
              {{ (fileToShow() ? 'general.image.replace' : 'general.image.upload') | transloco }}
            </button>
            @if (fileToShow()) {
              <button
                [attr.aria-describedby]="id + '-label'"
                [disabled]="disabled() || isUploading()"
                (click)="remove()"
                hlmBtn
                size="sm"
                type="button"
                variant="ghost">
                {{ 'general.image.remove' | transloco }}
              </button>
            }
          </div>
          <p hlmFieldDescription>{{ 'general.image.hint' | transloco }}</p>
        </div>
        <input
          class="hidden"
          #fileInput
          [id]="id"
          [attr.aria-labelledby]="id + '-label'"
          (change)="onFileSelected(fileInput)"
          type="file"
          accept="image/*" />
      </div>
    </hlm-field>
  `,
  selector: 'pu-profile-picture-upload',
  imports: [
    FileDragDropDirective,
    TranslocoPipe,
    HlmButtonImports,
    HlmFieldImports,
    HlmSpinnerImports,
    NgIcon,
    NgOptimizedImage,
    BackendImagePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePictureUpload {
  private static nextId = 0;
  private readonly httpClient = inject(HttpClient);

  readonly label = input.required<string>();
  readonly file = input<BackendType['FileResponse']>();
  readonly disabled = input(false, {transform: booleanAttribute});

  readonly fileId = output<string | null>();

  protected readonly id = `picture-${ProfilePictureUpload.nextId++}`;
  protected readonly fileToShow = linkedSignal<BackendType['FileResponse'] | undefined>(this.file);
  protected readonly isUploading = signal(false);

  protected onFileSelected(input: HTMLInputElement): void {
    const file = input.files?.item(0);
    // Otherwise the same file can't be chosen again
    input.value = '';
    if (file) this.upload(file);
  }

  protected upload(file: File): void {
    if (!file.type.startsWith('image/')) {
      toast.error(translate('general.image.noImage'));
      return;
    }
    if (file.size > MAX_SIZE) {
      toast.error(translate('general.image.tooBig'));
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    this.isUploading.set(true);
    this.httpClient
      .post<BackendType['FileResponse']>(`${BACKEND_API_URL}/v1/file`, formData)
      .subscribe({
        next: (it) => {
          this.isUploading.set(false);
          this.fileToShow.set(it);
          this.fileId.emit(it.fileId);
        },
        error: (error) => {
          this.isUploading.set(false);
          toast.error(
            translate(isTooManyRequests(error) ? 'general.tooManyRequests' : 'general.image.error'),
          );
        },
      });
  }

  protected remove() {
    this.fileToShow.set(undefined);
    this.fileId.emit(null);
  }

  /** Back to the saved image */
  reset() {
    this.fileToShow.set(this.file());
  }
}
