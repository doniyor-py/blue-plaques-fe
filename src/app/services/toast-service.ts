import { Injectable, signal } from '@angular/core';

/** Button shown in a toast. */
export interface ToastAction {
  /** Button text. */
  label: string;
  /** Runs when the button is pressed. */
  run: () => void;
}

/** Message shown in a toast. */
export interface Toast {
  /** Message text. */
  text: string;
  /** Buttons shown after the message. */
  actions?: ToastAction[];
}

/** How long a toast stays, in milliseconds. */
const SHOW_FOR = 5000;      // 5 seconds, paused while the pointer or focus is on the toast

/** Shows one short message at a time. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  /** Toast on screen, or null. */
  current = signal<Toast | null>(null);
  /** Hides the toast when it runs out. */
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** Shows a toast and starts its timer. */
  show(toast: Toast) {
    this.current.set(toast);
    this.resume();
  }

  /** Hides the toast now. */
  hide() {
    this.pause();
    this.current.set(null);
  }

  /** Keeps the toast on screen. */
  pause() {
    clearTimeout(this.timer);
  }

  /** Starts the timer again. */
  resume() {
    this.pause();
    this.timer = setTimeout(() => this.current.set(null), SHOW_FOR);
  }
}
