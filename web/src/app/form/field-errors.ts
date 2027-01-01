import {ChangeDetectionStrategy, Component, inject, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {BrnField, BrnFieldA11yService} from '@spartan-ng/brain/field';
import {HlmFieldImports} from '@spartan-ng/helm/field';

/** Explains what is wrong with the control of the `hlm-field` around it */
@Component({
  template: `
    @let errors = field.errors();
    <hlm-field-error validator="required">
      {{ 'form.validation.required' | transloco }}
    </hlm-field-error>
    <hlm-field-error validator="email">{{ 'form.validation.email' | transloco }}</hlm-field-error>
    <hlm-field-error validator="minlength">
      {{ 'form.validation.minlength' | transloco: errors?.['minlength'] }}
    </hlm-field-error>
    <hlm-field-error validator="maxlength">
      {{ 'form.validation.maxlength' | transloco: errors?.['maxlength'] }}
    </hlm-field-error>
    <hlm-field-error validator="min">
      {{ 'form.validation.min' | transloco: errors?.['min'] }}
    </hlm-field-error>
    <hlm-field-error validator="max">
      {{ 'form.validation.max' | transloco: errors?.['max'] }}
    </hlm-field-error>
    <hlm-field-error validator="pattern">{{ pattern() | transloco }}</hlm-field-error>
  `,
  selector: 'pu-field-errors',
  host: {class: 'contents'},
  // Errors look for this service up to their host only, so without it screen readers don't connect them to the input
  viewProviders: [
    {
      provide: BrnFieldA11yService,
      useFactory: () => inject(BrnFieldA11yService, {skipSelf: true, optional: true}),
    },
  ],
  imports: [TranslocoPipe, HlmFieldImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldErrors {
  /** Translation key of the explanation for values that have the wrong form */
  readonly pattern = input('form.validation.integer');

  protected readonly field = inject(BrnField);
}
