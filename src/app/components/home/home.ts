import { Component, OnInit, ElementRef, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { PlaqueService } from '../../services/plaque-service';
import { AuthService } from '../../services/auth-service';
import { PlaqueCard } from '../plaque-card/plaque-card';
import { PlaqueRoundel } from '../plaque-roundel/plaque-roundel';
import { plaqueName, street } from '../../plaque-text';

/** Inscription of the plaque shown first on the home page. */
const FEATURED_INSCRIPTION = 'Charles Dickens 1812-1870 novelist lived here';

/** Home page with a featured plaque, category links and recent plaques. */
@Component({
  selector: 'app-home',
  imports: [RouterLink, DecimalPipe, PlaqueCard, PlaqueRoundel],
  templateUrl: './home.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './home.css'
})
export class Home implements OnInit {
  /** Featured plaque roundel, scrolled into view on a new pick. */
  @ViewChild('roundel') roundel?: ElementRef<HTMLElement>;

  /** Plaque shown in the featured roundel. */
  randomPlaque: any = null;
  /** True while a random plaque is loading. */
  loading: boolean = false;
  /** Screen reader message naming the new plaque. */
  announcement: string = '';

  /** Number of plaques in the collection. */
  total: number | null = null;
  /** Number of boroughs with plaques. */
  boroughCount: number | null = null;

  /** Plaques shown as cards. */
  cards: any[] = [];
  /** True while the cards are loading. */
  cardsLoading: boolean = true;
  /** Error shown when the cards cannot load. */
  cardsError: string = '';

  /** Category shortcuts, each with an icon path. */
  chips = [
    { label: 'Writers', category: 'literature',
      icon: 'M3 13l1.5-5L10 2.5 13.5 6 8 11.5zM3 13l3.5-3.5' },
    { label: 'Scientists', category: 'science-medicine',
      icon: 'M6 2h4M7 2v4.5L3.2 12.6A1 1 0 0 0 4 14h8a1 1 0 0 0 .8-1.4L9 6.5V2' },
    { label: 'Musicians', category: 'music',
      icon: 'M6 12V3.5l7-1.5v8.5M6 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM13 10.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0z' },
    { label: 'Politicians', category: 'politics-military',
      icon: 'M2 6l6-4 6 4zM3.5 7v5M6.5 7v5M9.5 7v5M12.5 7v5M2 14h12' },
    { label: 'Artists', category: 'art-design',
      icon: 'M8 2a6 6 0 1 0 0 12c1 0 1.4-.8.9-1.5-.6-.8 0-1.8 1-1.8H12a2 2 0 0 0 2-2A6 6 0 0 0 8 2z' }
  ];

  /**
   * Gets the plaque and login services.
   * @param authService Shows different prompts to logged-in and logged-out visitors.
   */
  constructor(private plaqueService: PlaqueService,
              public authService: AuthService) {}

  /** Loads the cards, borough count and featured plaque. */
  ngOnInit() {
    this.loadCards();
    this.plaqueService.getBoroughs().subscribe({ next: (list) => this.boroughCount = list.length });
    this.plaqueService.searchPlaques({ q: FEATURED_INSCRIPTION }, 1, 1).subscribe({
      next: (response) => this.randomPlaque = this.randomPlaque || response.plaques[0] || null
    });
  }

  /** Loads four plaque cards and the total count. */
  loadCards() {
    this.cardsLoading = true;
    this.cardsError = '';
    this.plaqueService.searchPlaques({}, 1, 4).subscribe({
      next: (response) => {
        this.cards = response.plaques;
        this.total = response.total;
        this.cardsLoading = false;
      },
      error: () => {
        this.cardsError = 'Could not load the plaques. Please try again.';
        this.cardsLoading = false;
      }
    });
  }

  /** Shows a random plaque and announces its name. */
  surpriseMe() {
    this.loading = true;
    this.plaqueService.getRandomPlaque().subscribe({
      next: (response) => {
        this.randomPlaque = response;
        this.loading = false;
        this.announcement = 'Showing ' + plaqueName(response);
        this.roundel?.nativeElement.scrollIntoView({ block: 'nearest' });
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  /** Name to show for a plaque. */
  name(plaque: any): string { return plaqueName(plaque); }

  /** Street, borough and year erected, for a card. */
  place(plaque: any): string {
    const where = [street(plaque), plaque.borough].filter(part => part).join(', ');
    return plaque.erected_year ? `${where} · Erected ${plaque.erected_year}` : where;
  }
}
