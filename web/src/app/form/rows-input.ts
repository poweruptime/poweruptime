import {AfterContentInit, DestroyRef, Directive, Injector, inject, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {
  ControlValueAccessor,
  FormArray,
  FormGroup,
  FormSubmittedEvent,
  NgControl,
  NonNullableFormBuilder,
  ValidationErrors,
  Validator,
} from '@angular/forms';

import {filter} from 'rxjs';

/**
 * A control for a list of things with several fields. For the form around it, it is a single control with an array,
 * which is why it can be filled with `patchValue` no matter how many rows there are.
 */
@Directive()
export abstract class RowsInput<Row extends object>
  implements ControlValueAccessor, Validator, AfterContentInit
{
  protected readonly fb = inject(NonNullableFormBuilder);
  private readonly injector = inject(Injector);
  protected readonly destroyRef = inject(DestroyRef);

  private readonly array = new FormArray<FormGroup>([]);
  protected readonly rows = signal<FormGroup[]>([]);
  protected readonly isDisabled = signal(false);
  private onChange?: (value: Row[]) => void;
  protected onTouched?: () => void;

  protected abstract createRow(row?: Row): FormGroup;

  constructor() {
    this.array.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.onChange?.(this.array.getRawValue() as Row[]));
  }

  ngAfterContentInit(): void {
    // The rows are not part of the form, so they have to be told when it is time to show what is missing
    this.injector
      .get(NgControl, null, {self: true})
      ?.control?.root.events.pipe(
        filter((event) => event instanceof FormSubmittedEvent),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.array.markAllAsTouched());
  }

  protected add() {
    this.array.push(this.createRow());
    this.rows.set([...this.array.controls]);
  }

  protected remove(index: number) {
    this.array.removeAt(index);
    this.rows.set([...this.array.controls]);
  }

  validate(): ValidationErrors | null {
    return this.array.invalid ? {rows: true} : null;
  }

  writeValue(values: Row[] | null): void {
    this.array.clear({emitEvent: false});
    for (const value of values ?? []) this.array.push(this.createRow(value), {emitEvent: false});
    if (this.isDisabled()) this.array.disable({emitEvent: false});
    this.rows.set([...this.array.controls]);
  }
  registerOnChange(fn: (value: Row[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
    if (isDisabled) this.array.disable({emitEvent: false});
    else this.array.enable({emitEvent: false});
  }
}
