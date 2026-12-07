import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Fails when the two password fields differ. */
export function passwordsMatch(field: string, confirmField: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const value = group.get(field)?.value;
    const confirm = group.get(confirmField)?.value;
    return value === confirm ? null : { passwordsDontMatch: true };
  };
}
