import { Component, ElementRef, HostListener, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../services/auth-service';
import { initials } from '../../plaque-text';

/** Top bar with the main links, account menu and admin menu. */
@Component({
  selector: 'app-navigation',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navigation.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './navigation.css'
})
export class Navigation {
  /** True while the mobile menu is open. */
  menuOpen: boolean = false;
  /** True while the admin menu is open. */
  adminOpen: boolean = false;

  /**
   * Closes both menus after each page change.
   * @param authService Decides which links the user sees.
   */
  constructor(public authService: AuthService,
              private router: Router,
              private host: ElementRef) {
    this.router.events.pipe(filter(event => event instanceof NavigationEnd)).subscribe(() => {
      this.menuOpen = false;
      this.adminOpen = false;
    });
  }

  /** Initials of the logged-in user's name. */
  initials(): string {
    return initials(this.authService.getUsername());
  }

  /** Opens or closes the mobile menu. */
  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  /** Opens or closes the admin menu. */
  toggleAdmin() {
    this.adminOpen = !this.adminOpen;
  }

  /** Closes the menus on a click outside the bar. */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (!this.host.nativeElement.contains(event.target)) {
      this.menuOpen = false;
      this.adminOpen = false;
    }
  }

  /** Closes the menus when Escape is pressed. */
  @HostListener('document:keydown.escape')
  onEscape() {
    this.menuOpen = false;
    this.adminOpen = false;
  }

  /** Logs out on the server, then clears the login. */
  logout() {
    this.authService.logout().subscribe({
      next: () => this.finishLogout(),
      error: () => this.finishLogout()
    });
  }

  /** Removes the token and goes to the home page. */
  private finishLogout() {
    this.authService.removeToken();
    this.router.navigate(['/']);
  }
}
