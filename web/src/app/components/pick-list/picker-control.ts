import {Directive, signal} from '@angular/core';
import {ControlValueAccessor} from '@angular/forms';

/** The form control around a `pu-pick-list` */
@Directive()
export abstract class PickerControl<T extends {id: string}> implements ControlValueAccessor {
  protected readonly selected = signal<T[]>([]);
  protected readonly isDisabled = signal(false);
  private written: T[] = [];
  private onChange?: (it: T[]) => void;

  /** Rows have more details than the value of the form */
  protected abstract toValue(item: T): T;

  protected select(items: T[]) {
    this.selected.set(items);
    // Selecting something again that was removed before is not a change
    const ids = new Set(items.map(({id}) => id));
    const before = new Set(this.written.map(({id}) => id));
    this.onChange?.([
      ...this.written.filter(({id}) => ids.has(id)),
      ...items.filter(({id}) => !before.has(id)).map((it) => this.toValue(it)),
    ]);
  }

  writeValue(items: T[] | null): void {
    this.written = items ?? [];
    this.selected.set(this.written);
  }
  registerOnChange(fn: (it: T[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(): void {}
  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }
}
