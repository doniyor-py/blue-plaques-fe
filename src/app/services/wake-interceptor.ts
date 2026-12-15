import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { defer, finalize } from 'rxjs';
import { WakeService } from './wake-service';
import { API_URL } from '../api';

/** How long an API request may take before the notice shows, in milliseconds. */
export const WAKE_NOTICE_AFTER = 5000;

/** Shows the waking-up notice while an API request takes longer than five seconds. */
export const wakeInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API_URL)) {
    return next(req);
  }
  const wakeService = inject(WakeService);

  return defer(() => {
    let slow = false;
    const timer = setTimeout(() => {
      slow = true;
      wakeService.slowRequestStarted();
    }, WAKE_NOTICE_AFTER);

    return next(req).pipe(
      finalize(() => {
        clearTimeout(timer);
        if (slow) {
          wakeService.slowRequestFinished();
        }
      }),
    );
  });
};
