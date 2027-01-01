import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  model,
  viewChild,
} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';

@Component({
  template: `
    @let _label = label() | transloco;
    <div hlmInputGroup>
      <div hlmInputGroupAddon>
        <ng-icon class="text-[length:--spacing(4)]" name="bootstrapSearch" />
      </div>
      <input
        #search
        [attr.aria-label]="_label"
        [placeholder]="_label"
        [value]="text()"
        (input)="value.set(search.value)"
        hlmInputGroupInput />
      @if (text()) {
        <button (click)="value.set('')" hlmInputGroupButton type="button">
          <ng-icon class="text-[length:--spacing(4)]" name="bootstrapXLg" />
          <span class="sr-only">{{ 'general.clear' | transloco }}</span>
        </button>
      }
    </div>
  `,
  selector: 'pu-search-input',
  host: {class: 'block w-full sm:w-72'},
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, TranslocoPipe, HlmInputGroupImports],
})
export class SearchInput {
  readonly value = model.required<string | null>();
  /** Translation key */
  readonly label = input('general.search');

  protected readonly text = computed(() => this.value() ?? '');

  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('search');

  focus() {
    this.input().nativeElement.focus();
  }
}
