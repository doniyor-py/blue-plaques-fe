import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Location } from '@angular/common';

/** Site footer with page links. */
@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  templateUrl: './footer.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './footer.css'
})
export class Footer {
  /** Reads the current path to spot the map page. */
  constructor(private location: Location) {}

  /** True on the map page, where the footer is shorter. */
  isSlim(): boolean {
    return this.location.path().startsWith('/nearby');
  }
}
