import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PlaqueRoundel } from '../plaque-roundel/plaque-roundel';
import { plaqueName, street, categoryLabel } from '../../plaque-text';

/** Card linking to a plaque, with its roundel and rating. */
@Component({
  selector: 'app-plaque-card',
  imports: [RouterLink, DecimalPipe, PlaqueRoundel],
  templateUrl: './plaque-card.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './plaque-card.css'
})
export class PlaqueCard {
  /** Plaque to show. */
  @Input({ required: true }) plaque!: any;
  /** Shows a heart button to remove the plaque from favourites. */
  @Input() saved: boolean = false;
  /** Fires when the heart button is pressed. */
  @Output() unsave = new EventEmitter<void>();

  // small card summary: photo_thumb, rating and review_count
  /** Thumbnail URL, or null when there is no photo. */
  photo(): string | null {
    return this.plaque.photo_thumb || null;
  }

  /** Borough and category on one line. */
  meta(): string {
    return [this.plaque.borough, categoryLabel(this.plaque)].filter(part => part).join(' · ');
  }

  /** Name to show for the plaque. */
  name(): string { return plaqueName(this.plaque); }
  /** Street part of the address. */
  street(): string { return street(this.plaque); }
  /** Average rating, or null when unrated. */
  rating(): number | null { return this.plaque.rating ?? null; }
  /** Number of reviews. */
  reviews(): number { return this.plaque.review_count ?? 0; }
}
