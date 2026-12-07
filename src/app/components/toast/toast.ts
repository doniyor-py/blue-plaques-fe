import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ToastService, ToastAction } from '../../services/toast-service';

/** Shows the current toast, pausing it while hovered or focused. */
@Component({
  selector: 'app-toast',
  templateUrl: './toast.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class Toast {
  /**
   * Gets the toast to show.
   * @param toastService Holds the current toast and its timer.
   */
  constructor(public toastService: ToastService) {}

  /** Hides the toast, then runs the chosen action. */
  runAction(action: ToastAction) {
    this.toastService.hide();
    action.run();
  }
}
