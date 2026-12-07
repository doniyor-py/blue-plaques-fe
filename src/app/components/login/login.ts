import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth-service';
import { GoogleButton } from '../google-button/google-button';

/** Login page with a password form and Google sign-in. */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, GoogleButton],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './login.css'
})
export class Login {
  /** Username and password. */
  loginForm: FormGroup;
  /** Error from the last login attempt. */
  error: string = '';
  /** True while logging in. */
  loading: boolean = false;
  /** Message carried over from another page. */
  notice: string = '';
  /** True when the password is shown as plain text. */
  showPassword: boolean = false;

  /** Messages for each notice in the address. */
  notices: Record<string, string> = {
    'registered': 'Account created. You can now log in.',
    'password-changed': 'Password changed. Please log in with your new password.',
    'password-reset': 'Password reset. You can now log in with your new password.',
    'account-deleted': 'Your account has been deleted. Sorry to see you go!',
    'session-expired': 'Your session has expired. Please log in again.'
  };

  /** Builds the form and reads any notice from the address. */
  constructor(private formBuilder: FormBuilder,
              private authService: AuthService,
              private route: ActivatedRoute,
              private router: Router) {
    this.loginForm = this.formBuilder.group({
      username: ['', Validators.required],
      password: ['', Validators.required]
    });
    const key = this.route.snapshot.queryParamMap.get('notice');
    this.notice = key ? (this.notices[key] || '') : '';
  }

  /** Logs in, saves the token and returns to the last page. */
  onSubmit() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.error = '';
    const { username, password } = this.loginForm.value;

    this.authService.login(username, password).subscribe({
      next: (response) => {
        this.authService.saveToken(response.token);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err) => {
        this.error = err.error?.error || 'Could not log in. Is the API running?';
        this.loading = false;
      }
    });
  }

  /** True when a touched field is invalid. */
  isInvalid(field: string): boolean {
    const control = this.loginForm.get(field)!;
    return control.invalid && control.touched;
  }
}
