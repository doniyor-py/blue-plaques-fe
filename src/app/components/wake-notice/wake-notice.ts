import { Component, ChangeDetectionStrategy } from '@angular/core';
import { WakeService } from '../../services/wake-service';

/** Polite notice shown while the API server wakes up. */
@Component({
  selector: 'app-wake-notice',
  templateUrl: './wake-notice.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class WakeNotice {
  /**
   * Gets the waking state to show.
   * @param wakeService Says whether an API request is slow.
   */
  constructor(public wakeService: WakeService) {}
}
