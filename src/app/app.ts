import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Location } from '@angular/common';
import { Navigation } from './components/navigation/navigation';
import { Footer } from './components/footer/footer';
import { Toast } from './components/toast/toast';
import { WakeNotice } from './components/wake-notice/wake-notice';

/** Root shell holding the navigation, current page, footer, toasts and waking-up notice. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navigation, Footer, Toast, WakeNotice],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.css',
})
export class App {
  /** Reads the current path to spot the map page. */
  constructor(private location: Location) {}

  /** True on the full-screen map page. */
  isMapPage(): boolean {
    return this.location.path().startsWith('/nearby');
  }

  /** Moves keyboard focus to the main content. */
  skipToMain(event: Event) {
    event.preventDefault();
    document.getElementById('main-content')?.focus();
  }
}
