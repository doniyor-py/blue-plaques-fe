import { Component, AfterViewInit, OnDestroy, NgZone, ChangeDetectionStrategy } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { maxBytes } from '../../validators/max-bytes';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth-service';
import { TURNSTILE_SITE_KEY } from '../../api';
import { ScriptLoader, TURNSTILE_SCRIPT } from '../../services/script-loader';
import { GoogleButton } from '../google-button/google-button';
import { passwordsMatch } from '../../validators/passwords-match';

/** Cloudflare Turnstile, added by its script. */
declare const turnstile: any;

/** Two-step sign-up: account details, then the emailed code. */
@Component({
  selector: 'app-signup',
  imports: [ReactiveFormsModule, RouterLink, GoogleButton],
  templateUrl: './signup.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './signup.css'
})
export class Signup implements AfterViewInit, OnDestroy {
  /** Which step of sign-up is showing. */
  step: 'details' | 'code' = 'details';
  /** Username, email, password and terms. */
  detailsForm: FormGroup;
  /** Six-digit code from the email. */
  codeForm: FormGroup;
  /** Token from a passed human check. */
  captchaToken: string = '';
  /** ID of the drawn Turnstile widget. */
  widgetId: any = null;
  /** True when the password is shown as plain text. */
  showPassword: boolean = false;
  /** Error from the last step. */
  error: string = '';
  /** Confirmation that the code was sent. */
  message: string = '';
  /** True while a request is running. */
  loading: boolean = false;

  /** Builds the details and code forms. */
  constructor(private formBuilder: FormBuilder,
              private authService: AuthService,
              private router: Router,
              private zone: NgZone,
              private scriptLoader: ScriptLoader) {
    this.detailsForm = this.formBuilder.group({
      username: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9_]{3,20}$/)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8), maxBytes(72)]],
      confirm_password: ['', Validators.required],
      accept_terms: [false, Validators.requiredTrue]
    }, { validators: passwordsMatch('password', 'confirm_password') });
    this.codeForm = this.formBuilder.group({
      code: ['', [Validators.required, Validators.pattern(/^[0-9]{6}$/)]]
    });
  }

  /** Loads Turnstile, then draws the human check. */
  ngAfterViewInit() {
    this.scriptLoader.load(TURNSTILE_SCRIPT)
      .then(() => this.renderCaptcha())
      .catch(() => this.error = 'The human check could not load. Please check your connection and refresh the page.');
  }

  /** Removes the human check. */
  ngOnDestroy() {
    this.removeCaptcha();
  }

  /** Draws the human check and keeps its token. */
  renderCaptcha() {
    if (typeof turnstile === 'undefined' || !document.getElementById('turnstile-box')) {
      return;
    }
    this.widgetId = turnstile.render('#turnstile-box', {
      sitekey: TURNSTILE_SITE_KEY,
      callback: (token: string) => this.zone.run(() => this.captchaToken = token),
      'expired-callback': () => this.zone.run(() => this.captchaToken = '')
    });
  }

  /** Removes the human check and clears its token. */
  removeCaptcha() {
    if (this.widgetId !== null && typeof turnstile !== 'undefined') {
      turnstile.remove(this.widgetId);
      this.widgetId = null;
    }
    this.captchaToken = '';
  }

  /** True when the password is over 72 bytes. */
  passwordTooLong(): boolean {
    return this.detailsForm.get('password')!.hasError('maxBytes');
  }

  /** Number of characters typed in the password. */
  passwordLength(): number {
    return (this.detailsForm.value.password || '').length;
  }

  /** Sends the details, then asks for the emailed code. */
  onRegister() {
    this.error = '';
    if (this.detailsForm.invalid) {
      this.detailsForm.markAllAsTouched();
      return;
    }
    if (!this.captchaToken) {
      this.error = 'Please complete the human check.';
      return;
    }
    this.loading = true;
    const { username, email, password, accept_terms } = this.detailsForm.value;

    this.authService.register(username, email, password, this.captchaToken, accept_terms).subscribe({
      next: () => {
        this.removeCaptcha();
        this.step = 'code';
        this.message = 'We have emailed a 6-digit code to ' + email + '. It expires in 10 minutes.';
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.error || 'Could not sign up. Please try again.';
        this.loading = false;
        turnstile.reset(this.widgetId);
        this.captchaToken = '';
      }
    });
  }

  /** Checks the code, then goes to the login page. */
  onVerify() {
    this.error = '';
    if (this.codeForm.invalid) {
      this.codeForm.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.authService.verifyRegistration(this.detailsForm.value.email, this.codeForm.value.code).subscribe({
      next: () => this.router.navigate(['/login'], { queryParams: { notice: 'registered' } }),
      error: (err) => {
        this.error = err.error?.error || 'Could not check the code.';
        this.loading = false;
      }
    });
  }

  /** Goes back to the details step. */
  startAgain() {
    this.step = 'details';
    this.error = '';
    this.message = '';
    this.codeForm.reset();
    setTimeout(() => this.renderCaptcha());
  }

  /** True when the confirmed password differs. */
  passwordsDontMatch(): boolean {
    return this.detailsForm.hasError('passwordsDontMatch') && this.detailsForm.get('confirm_password')!.touched;
  }

  /** True when a touched field in the given form is invalid. */
  isInvalid(form: FormGroup, field: string): boolean {
    const control = form.get(field)!;
    return control.invalid && control.touched;
  }
}
