import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { maxBytes } from '../../validators/max-bytes';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth-service';
import { passwordsMatch } from '../../validators/passwords-match';

/** Two-step password reset: email a code, then set a password. */
@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './forgot-password.css'
})
export class ForgotPassword {
  /** Which step of the reset is showing. */
  step: 'email' | 'reset' = 'email';
  /** Email address to send the code to. */
  emailForm: FormGroup;
  /** Code, new password and confirmation. */
  resetForm: FormGroup;
  /** Confirmation that the code was sent. */
  message: string = '';
  /** Error from the last request. */
  error: string = '';
  /** True while a request is running. */
  loading: boolean = false;

  /** Builds the email and reset forms. */
  constructor(private formBuilder: FormBuilder,
              private authService: AuthService,
              private router: Router) {
    this.emailForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]]
    });
    this.resetForm = this.formBuilder.group({
      code: ['', [Validators.required, Validators.pattern(/^[0-9]{6}$/)]],
      new_password: ['', [Validators.required, Validators.minLength(8), maxBytes(72)]],
      confirm_password: ['', Validators.required]
    }, { validators: passwordsMatch('new_password', 'confirm_password') });
  }

  /** Emails a reset code, then shows the reset step. */
  sendCode() {
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.error = '';
    this.authService.forgotPassword(this.emailForm.value.email).subscribe({
      next: (response) => {
        this.message = response.message;
        this.step = 'reset';
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.error || 'Could not send the code. Please try again.';
        this.loading = false;
      }
    });
  }

  /** Sets the new password, then goes to the login page. */
  resetPassword() {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.error = '';
    const { code, new_password } = this.resetForm.value;

    this.authService.resetPassword(this.emailForm.value.email, code, new_password).subscribe({
      next: () => this.router.navigate(['/login'], { queryParams: { notice: 'password-reset' } }),
      error: (err) => {
        this.error = err.error?.error || 'Could not reset your password.';
        this.loading = false;
      }
    });
  }

  /** Goes back to the email step. */
  startAgain() {
    this.step = 'email';
    this.error = '';
    this.message = '';
    this.resetForm.reset();
  }

  /** True when a touched field in the given form is invalid. */
  isInvalid(form: FormGroup, field: string): boolean {
    const control = form.get(field)!;
    return control.invalid && control.touched;
  }

  /** True when the confirmed password differs from the new one. */
  passwordsDontMatch(): boolean {
    return this.resetForm.hasError('passwordsDontMatch') && this.resetForm.get('confirm_password')!.touched;
  }
}
