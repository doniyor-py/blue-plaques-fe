import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SlicePipe, DatePipe, DecimalPipe } from '@angular/common';
import { forkJoin } from 'rxjs';
import { UserService } from '../../services/user-service';
import { PlaqueCard } from '../plaque-card/plaque-card';
import { plaqueName, plaqueColour, initials } from '../../plaque-text';

/** User's profile: stats, borough progress, visits and favourites. */
@Component({
  selector: 'app-profile',
  imports: [RouterLink, SlicePipe, DatePipe, DecimalPipe, PlaqueCard],
  templateUrl: './profile.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './profile.css'
})
export class Profile implements OnInit {
  /** Logged-in user. */
  user: any = null;
  /** User's visit and review counts. */
  stats: any = null;
  /** Plaques visited in each borough. */
  progress: any[] = [];
  /** Plaques the user has saved. */
  favourites: any[] = [];
  /** Number of plaques visited in all boroughs. */
  plaquesVisited: number = 0;
  /** True when every visited borough is listed. */
  showAllBoroughs: boolean = false;
  /** True while the profile loads. */
  loading: boolean = true;
  /** Error from loading the profile or removing a favourite. */
  error: string = '';

  /** User's visits loaded so far. */
  myVisits: any[] = [];
  /** Number of the user's visits. */
  myVisitsTotal: number = 0;
  /** Last page of visits loaded. */
  myVisitsPage: number = 1;
  /** Number of pages of visits. */
  myVisitsPages: number = 0;
  /** True when only reviewed visits are listed. */
  reviewedOnly: boolean = false;
  /** True while visits are loading. */
  visitsLoading: boolean = false;
  /** Error shown when visits cannot load. */
  visitsError: string = '';
  /** Error shown when favourites cannot load. */
  favouritesError: string = '';
  /** Visits loaded per page. */
  pageSize: number = 5;

  /** Gets the user service. */
  constructor(private userService: UserService) {}

  /** Loads the user, stats, progress, favourites and visits. */
  ngOnInit() {
    forkJoin({
      user: this.userService.getMe(),
      stats: this.userService.getStats(),
      progress: this.userService.getProgress()
    }).subscribe({
      next: ({ user, stats, progress }) => {
        this.user = user;
        this.stats = stats;
        this.progress = progress;
        this.plaquesVisited = progress.reduce((sum, borough) => sum + borough.visited, 0);
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.error || 'Could not load your profile.';
        this.loading = false;
      }
    });
    this.loadFavourites();
    this.loadMyVisits(1);
  }

  /** Loads a page of visits, adding to the list after page one. */
  loadMyVisits(page: number) {
    this.visitsLoading = true;
    this.visitsError = '';
    this.userService.getMyVisits(page, this.pageSize, this.reviewedOnly).subscribe({
      next: (response) => {
        this.myVisits = page === 1 ? response.visits : [...this.myVisits, ...response.visits];
        this.myVisitsTotal = response.total;
        this.myVisitsPage = response.page;
        this.myVisitsPages = response.pages;
        this.visitsLoading = false;
      },
      error: () => {
        this.visitsError = 'Could not load your visits. Please try again later.';
        this.visitsLoading = false;
      }
    });
  }

  /** Switches between all visits and reviewed ones. */
  showReviewedOnly(value: boolean) {
    if (this.reviewedOnly === value) { return; }
    this.reviewedOnly = value;
    this.loadMyVisits(1);
  }

  /** Average of the three ratings of a visit. */
  overall(visit: any): number {
    const r = visit.ratings;
    return (r.history + r.condition + r.accessibility) / 3;
  }

  /** Loads the user's favourite plaques. */
  loadFavourites() {
    this.favouritesError = '';
    this.userService.getFavourites().subscribe({
      next: (response) => this.favourites = response,
      error: () => this.favouritesError = 'Could not load your favourites. Please try again later.'
    });
  }

  /** Removes a favourite at once; puts it back on failure. */
  removeFavourite(plaque: any) {
    const position = this.favourites.indexOf(plaque);
    this.favourites = this.favourites.filter(f => f._id !== plaque._id);
    this.userService.removeFavourite(plaque._id).subscribe({
      error: (err) => {
        this.favourites = [...this.favourites.slice(0, position), plaque, ...this.favourites.slice(position)];
        this.error = err.error?.error || 'Could not remove the favourite.';
      }
    });
  }

  /** Initials of the user's name. */
  initials(): string { return initials(this.user.username); }
  /** Name to show for a plaque. */
  nameOf(plaque: any): string { return plaqueName(plaque); }
  /** CSS colour of a plaque. */
  colourOf(plaque: any): string { return plaqueColour(plaque); }

  /** Boroughs with at least one visit. */
  visitedBoroughs(): any[] {
    return this.progress.filter(b => b.visited > 0);
  }

  /** Top five visited boroughs, or all of them. */
  visibleBoroughs(): any[] {
    return this.showAllBoroughs ? this.visitedBoroughs() : this.visitedBoroughs().slice(0, 5);
  }

  /** Bar width percentage, at least 2 when visited. */
  barWidth(borough: any): number {
    return borough.visited > 0 ? Math.max(borough.percent, 2) : 0;
  }
}
