import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { UserService } from '../../services/user-service';
import { ConfirmService } from '../../services/confirm-service';

/** Admin page listing users, with a delete button for each. */
@Component({
  selector: 'app-admin-users',
  imports: [],
  templateUrl: './admin-users.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './admin-users.css'
})
export class AdminUsers implements OnInit {
  /** Users shown on the current page. */
  users: any[] = [];
  /** Number of users in total. */
  total: number = 0;
  /** Current page number. */
  page: number = 1;
  /** Number of pages of users. */
  pages: number = 1;
  /** Users per page. */
  pageSize: number = 20;
  /** True while users are loading. */
  loading: boolean = true;
  /** Confirmation after a user is deleted. */
  message: string = '';
  /** Error shown when the users cannot load. */
  loadError: string = '';
  /** Error from the last delete attempt. */
  actionError: string = '';
  /** Username being deleted, or null. */
  deleting: string | null = null;

  /** Gets the user and confirm services. */
  constructor(private userService: UserService,
              private confirmService: ConfirmService) {}

  /** Loads the first page of users. */
  ngOnInit() {
    this.loadUsers();
  }

  /** Fetches the current page of users. */
  loadUsers() {
    this.loading = true;
    this.loadError = '';
    this.userService.getUsers(this.page, this.pageSize).subscribe({
      next: (response) => {
        this.users = response.users;
        this.total = response.total;
        this.pages = response.pages;
        this.loading = false;
      },
      error: (err) => {
        this.loadError = err.error?.error || 'Could not load users.';
        this.loading = false;
      }
    });
  }

  /** Deletes a user after the admin confirms, then reloads. */
  deleteUser(user: any) {
    this.confirmService.ask({
      title: 'Delete ' + user.username + '?',
      message: 'Their visits, reviews and photos will be deleted too. This cannot be undone.',
      confirmText: 'Delete user'
    }).subscribe(yes => {
      if (!yes) { return; }
      this.message = '';
      this.actionError = '';
      this.deleting = user.username;
      this.userService.deleteUser(user.username).subscribe({
        next: () => {
          this.deleting = null;
          this.message = user.username + ' was deleted.';
          if (this.users.length === 1 && this.page > 1) {
            this.page--;
          }
          this.loadUsers();
        },
        error: (err) => {
          this.deleting = null;
          this.actionError = err.error?.error || 'Could not delete ' + user.username + '.';
        }
      });
    });
  }

  /** Goes back one page. */
  previousPage() {
    if (this.page > 1) { this.page--; this.loadUsers(); }
  }

  /** Goes forward one page. */
  nextPage() {
    if (this.page < this.pages) { this.page++; this.loadUsers(); }
  }
}
