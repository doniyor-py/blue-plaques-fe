import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { DecimalPipe, SlicePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AnalyticsService } from '../../services/analytics-service';

/** Charts and tables of plaque and visit statistics. */
@Component({
  selector: 'app-insights',
  imports: [DecimalPipe, SlicePipe, RouterLink],
  templateUrl: './insights.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './insights.css'
})
export class Insights implements OnInit {
  /** Plaque count for each borough. */
  boroughs: any[] = [];
  /** Plaque count for each decade erected. */
  decades: any[] = [];
  /** People count for each profession. */
  professions: any[] = [];
  /** Average rating and visit count for each borough. */
  ratings: any[] = [];
  /** Highest-rated plaques. */
  topRated: any[] = [];
  /** Age figures for people on plaques. */
  ages: any = null;

  /** Number of plaques counted. */
  totalPlaques: number = 0;
  /** Number of visits counted. */
  totalVisits: number = 0;
  /** Largest borough count, for scaling bars. */
  maxBorough: number = 1;
  /** Largest decade count, for scaling bars. */
  maxDecade: number = 1;
  /** Largest profession count, for scaling bars. */
  maxProfession: number = 1;

  /** True when every borough is listed. */
  showAllBoroughs: boolean = false;
  /** True when every borough rating is listed. */
  showAllRatings: boolean = false;
  /** True when the decades show as a table. */
  showDecadeTable: boolean = false;
  /** True while the statistics are loading. */
  loading: boolean = true;
  /** Error shown when the statistics cannot load. */
  error: string = '';

  /** Readable label for each profession key. */
  roleLabels: Record<string, string> = {
    'literature': 'Literature',
    'art-design': 'Art & design',
    'film-tv-theatre': 'Film, TV & theatre',
    'music': 'Music',
    'politics-military': 'Politics & military',
    'science-medicine': 'Science & medicine',
    'royalty': 'Royalty',
    'sport': 'Sport',
    'other': 'Other'
  };

  /** Gets the analytics service. */
  constructor(private analyticsService: AnalyticsService) {}

  /** Loads every statistic at once and works out totals and maximums. */
  ngOnInit() {
    forkJoin({
      boroughs: this.analyticsService.getBoroughs(),
      decades: this.analyticsService.getDecades(),
      professions: this.analyticsService.getProfessions(),
      ratings: this.analyticsService.getRatings(),
      topRated: this.analyticsService.getTopRated(3, 10),
      ages: this.analyticsService.getAges()
    }).subscribe({
      next: (data) => {
        this.boroughs = data.boroughs.filter(b => b.borough);
        this.decades = data.decades;
        this.professions = data.professions;
        this.ratings = data.ratings.filter(r => r.borough);
        this.topRated = data.topRated;
        this.ages = data.ages;

        this.totalPlaques = this.boroughs.reduce((sum, b) => sum + b.plaques, 0);
        this.totalVisits = this.ratings.reduce((sum, r) => sum + r.visits, 0);
        this.maxBorough = Math.max(1, ...this.boroughs.map(b => b.plaques));
        this.maxDecade = Math.max(1, ...this.decades.map(d => d.plaques));
        this.maxProfession = Math.max(1, ...this.professions.map(p => p.people));
        this.loading = false;
      },
      error: () => {
        this.error = 'Could not load the statistics. Is the API running?';
        this.loading = false;
      }
    });
  }

  /** Top ten boroughs, or all of them. */
  visibleBoroughs(): any[] {
    return this.showAllBoroughs ? this.boroughs : this.boroughs.slice(0, 10);
  }

  /** Top eight borough ratings, or all of them. */
  visibleRatings(): any[] {
    return this.showAllRatings ? this.ratings : this.ratings.slice(0, 8);
  }

  /** CSS width for a bar, scaled to the largest value. */
  barWidth(value: number, max: number): string {
    return 'calc((100% - 3.5rem) * ' + (value / max).toFixed(4) + ')';
  }

  /** Value as a percentage of the maximum. */
  percentOf(value: number, max: number): number {
    return max > 0 ? (value / max) * 100 : 0;
  }

  /** Thins out decade labels so they do not overlap. */
  showDecadeLabel(index: number): boolean {
    const every = this.decades.length > 20 ? 3 : this.decades.length > 12 ? 2 : 1;
    return index % every === 0;
  }

  /** Readable label for a profession key. */
  roleLabel(role: string): string {
    return this.roleLabels[role] || role;
  }
}
