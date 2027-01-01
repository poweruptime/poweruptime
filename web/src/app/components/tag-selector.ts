import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import {ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR} from '@angular/forms';

import {LiveAnnouncer} from '@angular/cdk/a11y';

import {TranslocoPipe, translate} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmAutocompleteImports} from '@spartan-ng/helm/autocomplete';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmDropdownMenuImports} from '@spartan-ng/helm/dropdown-menu';
import {HlmSpinnerImports} from '@spartan-ng/helm/spinner';
import {HlmTooltipImports} from '@spartan-ng/helm/tooltip';

import {BackendType} from '@app/api';
import {Tag} from '@app/directives';

@Component({
  template: `
    <div class="grid gap-2">
      @let disabled = isDisabled();
      <div class="flex items-end gap-2">
        <hlm-autocomplete-search
          class="w-full"
          [(value)]="tagInput"
          [(search)]="searchTag"
          [disabled]="disabled">
          <hlm-autocomplete-input
            class="w-full"
            id="tags"
            [placeholder]="'tag.selector.selected' | transloco"
            (keydown.enter)="$event.preventDefault(); add(tagInput())" />
          <div *hlmAutocompletePortal hlmAutocompleteContent>
            @if (isPending()) {
              <hlm-autocomplete-status class="justify-center">
                <hlm-spinner />
                {{ 'general.loading' | transloco }}
              </hlm-autocomplete-status>
            }
            <hlm-autocomplete-empty>{{ 'tag.selector.addNew' | transloco }}</hlm-autocomplete-empty>
            <div hlmAutocompleteList>
              @for (tag of filteredTags(); track tag) {
                <hlm-autocomplete-item [value]="tag" (click)="select(tag)">
                  {{ tag.name }}
                </hlm-autocomplete-item>
              }
            </div>
          </div>
        </hlm-autocomplete-search>
        <button
          [disabled]="disabled || (tagInput()?.trim()?.length ?? 0) === 0"
          [attr.aria-label]="'tag.selector.add' | transloco"
          [hlmTooltip]="'tag.selector.add' | transloco"
          (click)="add(tagInput())"
          hlmBtn
          variant="outline"
          type="button">
          <ng-icon class="text-[length:--spacing(4)]" name="lucideCirclePlus" />
        </button>
      </div>

      <div class="flex flex-wrap gap-2">
        @for (tag of value(); track $index) {
          <span class="inline-flex items-center gap-1" [pu-tag]="tag.variant">
            <button
              class="cursor-pointer disabled:cursor-default"
              [attr.aria-label]="'tag.selector.color' | transloco: tag"
              [disabled]="disabled"
              [hlmDropdownMenuTrigger]="menu"
              type="button">
              {{ tag.name }}
            </button>
            @if (!disabled) {
              <button
                [attr.aria-label]="'tag.selector.remove' | transloco: tag"
                (click)="remove(tag)"
                hlmBtn
                size="icon-xs"
                type="button"
                variant="ghost">
                <ng-icon class="text-[length:--spacing(3)]" name="lucideX" />
              </button>
            }
          </span>

          <ng-template #menu>
            <hlm-dropdown-menu class="w-56">
              <hlm-dropdown-menu-label>{{ 'tag.color' | transloco }}</hlm-dropdown-menu-label>
              <hlm-dropdown-menu-separator />
              <hlm-dropdown-menu-group>
                @for (tagVariant of tagVariants; track tagVariant) {
                  <button
                    [checked]="tag.variant === tagVariant"
                    (triggered)="updateTagVariant(tag, tagVariant)"
                    hlmDropdownMenuCheckbox
                    type="button">
                    <hlm-dropdown-menu-checkbox-indicator />
                    <!-- t(tag.colors.RED, tag.colors.BLUE, tag.colors.GREEN, tag.colors.PINK, tag.colors.YELLOW) -->
                    {{ 'tag.colors.' + tagVariant | transloco }}
                  </button>
                }
              </hlm-dropdown-menu-group>
            </hlm-dropdown-menu>
          </ng-template>
        }
      </div>
    </div>
  `,
  selector: 'pu-tag-selector',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TagSelector),
      multi: true,
    },
  ],
  imports: [
    Tag,
    FormsModule,
    TranslocoPipe,
    HlmAutocompleteImports,
    HlmButtonImports,
    NgIcon,
    HlmTooltipImports,
    HlmDropdownMenuImports,
    HlmSpinnerImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TagSelector implements ControlValueAccessor {
  private readonly announcer = inject(LiveAnnouncer);

  tagVariants: BackendType['TagDto']['variant'][] = [
    'RED' as const,
    'BLUE' as const,
    'GREEN' as const,
    'PINK' as const,
    'YELLOW' as const,
  ];

  public readonly tags = input.required<BackendType['TagDto'][]>();
  public readonly isPending = input.required<boolean>();
  public readonly searchTag = model('');

  protected readonly tagInput = signal<string | null>(null);

  protected readonly filteredTags = computed(() => {
    const selectedTags = this.value()?.map((it) => it.name);
    return this.tags().filter((it) => !selectedTags?.includes(it.name));
  });

  protected remove(tag: BackendType['TagDto']): void {
    this.value.update((tags) => tags?.filter((it) => it.name !== tag.name) ?? null);
    void this.announcer.announce(translate('tag.selector.removed', {name: tag.name}));
  }

  protected add(tag: string | null) {
    if (!tag) {
      return;
    }

    if (tag.trim().length === 0) {
      return;
    }

    this.select({
      name: tag.trim(),
      variant: 'BLUE',
    });
  }

  protected select(tag: BackendType['TagDto']) {
    this.value.update((tags) =>
      tags?.some((it) => it.name === tag.name) ? tags : [...(tags ?? []), tag],
    );
    this.tagInput.set('');
    this.searchTag.set('');
  }

  protected updateTagVariant(
    tag: BackendType['TagDto'],
    variant: BackendType['TagDto']['variant'],
  ) {
    this.value.update((selectedTags) => {
      const index = selectedTags?.findIndex((it) => it.name === tag.name) ?? -1;

      if (index === -1 || !selectedTags) {
        return selectedTags;
      }

      const updatedTag = {
        ...selectedTags[index],
        variant: variant,
      };

      return [...selectedTags.slice(0, index), updatedTag, ...selectedTags.slice(index + 1)];
    });
  }

  protected readonly value = signal<BackendType['TagDto'][] | null>(null);
  protected readonly isDisabled = signal(false);
  protected onChange?: (it: BackendType['TagDto'][] | null) => void;

  constructor() {
    effect(() => {
      this.onChange?.(this.value());
    });
  }

  writeValue(it: BackendType['TagDto'][]): void {
    this.value.set(it);
  }
  registerOnChange(fn: (it: BackendType['TagDto'][] | null) => void): void {
    this.onChange = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }
  registerOnTouched(_: unknown): void {}
}
