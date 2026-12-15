import { Injectable, signal } from '@angular/core';

/** Tracks slow API requests while the sleeping API server wakes up. */
@Injectable({ providedIn: 'root' })
export class WakeService {
  /** True while any API request has run for more than five seconds. */
  waking = signal(false);
  /** Number of slow requests still running. */
  private slowRequests = 0;

  /** Counts a request that has passed five seconds, and shows the notice. */
  slowRequestStarted() {
    this.slowRequests++;
    this.waking.set(true);
  }

  /** Counts a slow request as finished; hides the notice when none are left. */
  slowRequestFinished() {
    this.slowRequests = Math.max(0, this.slowRequests - 1);
    this.waking.set(this.slowRequests > 0);
  }
}
