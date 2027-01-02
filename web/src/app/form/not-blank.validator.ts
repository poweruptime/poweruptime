import {AbstractControl, ValidationErrors} from '@angular/forms';

/** Like `Validators.required`, but spaces alone are not enough */
export const notBlank = ({value}: AbstractControl<string | null>): ValidationErrors | null =>
  value?.trim() ? null : {required: true};
