import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

/** Reason the user's location could not be found. */
export type LocationProblem = 'unsupported' | 'denied' | 'timeout' | 'unavailable';

/** Finds the user's location and checks the permission for it. */
@Injectable({ providedIn: 'root' })
export class LocationService {
  // 'prompt' when the browser cannot say
  /** Browser's location permission state. */
  async permission(): Promise<PermissionState> {
    try {
      const status = await navigator.permissions.query({ name: 'geolocation' });
      return status.state;
    } catch {
      return 'prompt';
    }
  }

  // fails with a LocationProblem
  /** User's position, once. */
  locate(options: PositionOptions = {}): Observable<GeolocationPosition> {
    return new Observable(subscriber => {
      if (!navigator.geolocation) {
        subscriber.error('unsupported');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        position => {
          subscriber.next(position);
          subscriber.complete();
        },
        error => subscriber.error(this.problem(error)),
        options
      );
    });
  }

  /** Turns a browser location error into a reason. */
  private problem(error: GeolocationPositionError): LocationProblem {
    if (error.code === error.PERMISSION_DENIED) { return 'denied'; }
    if (error.code === error.TIMEOUT) { return 'timeout'; }
    return 'unavailable';
  }
}
