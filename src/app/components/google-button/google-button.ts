import { Component, AfterViewInit, OnDestroy, ViewChild, ElementRef, NgZone, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth-service';
import { GOOGLE_CLIENT_ID } from '../../api';
import { ScriptLoader, GOOGLE_SCRIPT } from '../../services/script-loader';

/** Google Identity Services, added by its script. */
declare const google: any;

/** Google's "Continue with Google" button, sized to fit its box. */
@Component({
  selector: 'app-google-button',
  imports: [RouterLink],
  templateUrl: './google-button.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './google-button.css'
})
export class GoogleButton implements AfterViewInit, OnDestroy {
  /** Box the Google button is drawn into. */
  @ViewChild('buttonBox') buttonBox!: ElementRef<HTMLDivElement>;

  /** True while signing in with Google. */
  loading: boolean = false;
  /** Error shown when Google sign-in fails. */
  error: string = '';
  /** Set once the component is gone, so the button is not drawn. */
  private destroyed: boolean = false;
  /** Width the button was last drawn at. */
  private lastWidth: number = 0;
  /** Watches the box so the button can be redrawn. */
  private resizeObserver: ResizeObserver | null = null;
  /** Delays redrawing until resizing settles. */
  private resizeTimer: any = null;

  /** Gets the services needed to sign in. */
  constructor(private authService: AuthService,
              private router: Router,
              private route: ActivatedRoute,
              private zone: NgZone,
              private scriptLoader: ScriptLoader) {}

  /** Loads Google's script, then draws the button. */
  ngAfterViewInit() {
    this.scriptLoader.load(GOOGLE_SCRIPT)
      .then(() => this.renderButton())
      .catch(() => this.error = 'Google sign-in could not load. You can still use the form below.');
  }

  /** Stops watching for resizes. */
  ngOnDestroy() {
    this.destroyed = true;
    this.resizeObserver?.disconnect();
    clearTimeout(this.resizeTimer);
  }

  /** Sets up Google sign-in, draws the button and redraws on resize. */
  renderButton() {
    if (this.destroyed) { return; }
    google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (response: any) => this.zone.run(() => this.signIn(response.credential))
    });
    this.drawButton();

    this.resizeObserver = new ResizeObserver(() => {
      clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => this.drawButton(), 150);
    });
    this.resizeObserver.observe(this.buttonBox.nativeElement);
  }

  /** Draws the button at the box width, between 200 and 400 pixels. */
  drawButton() {
    const box = this.buttonBox.nativeElement;
    const width = Math.max(200, Math.min(box.offsetWidth, 400));
    if (width === this.lastWidth) { return; }
    this.lastWidth = width;
    box.innerHTML = '';
    google.accounts.id.renderButton(box, {
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      width: width
    });
  }

  /** Logs in with the Google credential, then returns to the last page. */
  signIn(credential: string) {
    this.loading = true;
    this.error = '';
    this.authService.loginWithGoogle(credential).subscribe({
      next: (response) => {
        this.authService.saveToken(response.token);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err) => {
        this.error = err.error?.error || 'Google sign-in failed. Please try again.';
        this.loading = false;
      }
    });
  }
}
