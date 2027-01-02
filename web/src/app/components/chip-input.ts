import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  forwardRef,
  input,
  signal,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {
  ControlValueAccessor,
  FormControl,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  ValidationErrors,
  Validator,
  ValidatorFn,
} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';

/**
 * A list of short texts such as email addresses. Every text is checked before it is added, with Enter, the button or
 * by leaving the input, so that nothing that was typed gets lost when the form is saved.
 */
@Component({
  template: `
    <hlm-field>
      <div hlmInputGroup>
        <input
          [id]="inputId()"
          [formControl]="text"
          [placeholder]="placeholder()"
          [type]="type()"
          (blur)="leave()"
          (keydown.enter)="$event.preventDefault(); add()"
          autocomplete="off"
          hlmInputGroupInput />
        @if (icon(); as icon) {
          <div hlmInputGroupAddon><ng-icon [name]="icon" /></div>
        }
        <div hlmInputGroupAddon align="inline-end">
          <button
            [disabled]="text.disabled"
            (click)="add()"
            hlmInputGroupButton
            type="button"
            variant="secondary">
            {{ 'general.add' | transloco }}
          </button>
        </div>
      </div>
      @let errors = text.errors;
      @if (errors && text.touched) {
        <hlm-field-error forceShow>
          @if (errors['message']; as message) {
            {{ message | transloco }}
          } @else if (errors['email']) {
            {{ 'form.validation.email' | transloco }}
          } @else if (errors['minlength']) {
            {{ 'form.validation.minlength' | transloco: errors['minlength'] }}
          } @else if (errors['maxlength']) {
            {{ 'form.validation.maxlength' | transloco: errors['maxlength'] }}
          }
        </hlm-field-error>
      }
    </hlm-field>
    @if (values().length > 0) {
      <ul class="mt-3 flex flex-wrap gap-2">
        @for (value of values(); track value) {
          <li class="h-7 gap-1 ps-2.5 pe-1 font-normal" hlmBadge variant="secondary">
            <span class="wrap-anywhere">{{ value }}</span>
            @if (!isDisabled()) {
              <button
                class="hover:bg-foreground/10 grid size-5 cursor-pointer place-items-center rounded-full"
                [attr.aria-label]="'general.removeItem' | transloco: {name: value}"
                (click)="remove(value)"
                type="button">
                <ng-icon name="lucideX" />
              </button>
            }
          </li>
        }
      </ul>
    }
    @if (openSuggestions().length > 0) {
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <span class="text-muted-foreground text-sm">{{ 'general.suggestions' | transloco }}</span>
        @for (suggestion of openSuggestions(); track suggestion) {
          <button
            [attr.aria-label]="'general.addItem' | transloco: {name: suggestion}"
            (click)="set([...values(), suggestion])"
            hlmBtn
            size="xs"
            type="button"
            variant="outline">
            <ng-icon name="bootstrapPlusLg" />
            {{ suggestion }}
          </button>
        }
      </div>
    }
  `,
  selector: 'pu-chip-input',
  host: {class: 'block'},
  providers: [
    {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ChipInput), multi: true},
    {provide: NG_VALIDATORS, useExisting: forwardRef(() => ChipInput), multi: true},
  ],
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    NgIcon,
    HlmBadgeImports,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputGroupImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChipInput implements ControlValueAccessor, Validator, OnInit {
  /** For the `for` of a label */
  readonly inputId = input.required<string>();
  readonly type = input('text');
  readonly placeholder = input('');
  readonly icon = input<string>();
  /** For a single text. Own ones answer with `{message: 'translation.key'}`. */
  readonly itemValidators = input<ValidatorFn[]>([]);
  /** Common texts that can be added with one click */
  readonly suggestions = input<readonly string[]>([]);
  /** Brings different spellings of the same text in one form */
  readonly normalize = input<(value: string) => string>((value) => value.trim());

  protected readonly text = new FormControl('', {nonNullable: true});
  protected readonly values = signal<string[]>([]);
  protected readonly isDisabled = signal(false);
  protected readonly openSuggestions = computed(() =>
    this.isDisabled() ? [] : this.suggestions().filter((it) => !this.values().includes(it)),
  );
  private onChange?: (value: string[]) => void;
  private onTouched?: () => void;
  private onValidatorChange?: () => void;
  private isBlocking = false;

  constructor() {
    this.text.statusChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      const isBlocking = this.text.invalid && !!this.text.value;
      if (isBlocking === this.isBlocking) return;
      this.isBlocking = isBlocking;
      this.onValidatorChange?.();
    });
  }

  ngOnInit(): void {
    this.text.setValidators(this.itemValidators());
    this.text.updateValueAndValidity();
  }

  /** A text that could not be added blocks saving, otherwise it would get lost */
  validate(): ValidationErrors | null {
    return this.isBlocking ? {invalidText: true} : null;
  }
  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  protected leave() {
    this.add();
    this.onTouched?.();
  }

  protected add() {
    const value = this.normalize()(this.text.value);
    if (!value) {
      this.text.reset();
      return;
    }
    this.text.setValue(value);
    this.text.markAsTouched();
    if (this.text.invalid) return;

    if (!this.values().includes(value)) this.set([...this.values(), value]);
    this.text.reset();
  }

  protected remove(value: string) {
    this.set(this.values().filter((it) => it !== value));
  }

  protected set(values: string[]) {
    this.values.set(values);
    this.onChange?.(values);
  }

  writeValue(values: string[] | null): void {
    this.values.set(values ?? []);
  }
  registerOnChange(fn: (value: string[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
    if (isDisabled) this.text.disable();
    else this.text.enable();
  }
}
