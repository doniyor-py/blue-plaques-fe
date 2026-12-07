import {
  Component,
  Input,
  OnChanges,
  ElementRef,
  Injector,
  afterNextRender,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { plaqueName, lifeYears, roleLine, plaqueColour } from '../../plaque-text';

/** Name font size as a share of a card roundel's width. */
const COMPACT_NAME_SIZE = 0.14;
/** Share of a card roundel's width the name may fill. */
const COMPACT_TEXT_WIDTH = 0.76;
/** Smallest the name may shrink before it wraps instead. */
const SMALLEST_NAME_SCALE = 0.7;
/** Name scale already worked out for each name. */
const nameScales = new Map<string, number>();

/** Round plaque badge showing the name, years and role. */
@Component({
  selector: 'app-plaque-roundel',
  templateUrl: './plaque-roundel.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './plaque-roundel.css',
})
export class PlaqueRoundel implements OnChanges {
  /** Plaque to show. */
  @Input() plaque: any = null;
  /** True for the small roundel on cards. */
  @Input() compact: boolean = false;
  /** How much to shrink the name so its longest word fits. */
  nameScale = signal(1);

  /** Gets the host element and injector for measuring. */
  constructor(
    private host: ElementRef<HTMLElement>,
    private injector: Injector,
  ) {}

  /** Uses a known name scale, or measures one after render. */
  ngOnChanges() {
    if (!this.compact || !this.plaque) {
      return;
    }
    const name = this.name();
    const known = nameScales.get(name);
    this.nameScale.set(known ?? 1);
    if (known === undefined) {
      afterNextRender(() => this.fitName(name), { injector: this.injector });
    }
  }

  /** Name to show on the roundel. */
  name(): string {
    return plaqueName(this.plaque);
  }
  /** Birth and death years. */
  years(): string {
    return lifeYears(this.plaque);
  }
  /** Inscription without the name and years. */
  role(): string {
    return roleLine(this.plaque);
  }
  /** CSS colour of the plaque. */
  colour(): string {
    return plaqueColour(this.plaque);
  }

  /** Measures the widest word and stores the scale that fits. */
  private fitName(name: string) {
    const nameElement = this.host.nativeElement.querySelector('.roundel-name');
    if (!nameElement) {
      return;
    }
    const style = getComputedStyle(nameElement);
    const font = style.fontWeight + ' 100px ' + style.fontFamily;
    document.fonts
      .load(font)
      .catch(() => [])
      .then(() => document.fonts.ready)
      .then(() => {
        const context = document.createElement('canvas').getContext('2d');
        if (!context) {
          return;
        }
        context.font = font;
        const pieces = name.split(/\s+/).flatMap((word) => word.split(/(?<=-)/));
        const widest = Math.max(...pieces.map((piece) => context.measureText(piece).width)) / 100;
        const fit = Math.floor((COMPACT_TEXT_WIDTH / (COMPACT_NAME_SIZE * widest)) * 100) / 100;
        const scale = fit >= SMALLEST_NAME_SCALE ? Math.min(1, fit) : 1;
        nameScales.set(name, scale);
        if (this.compact && this.name() === name) {
          this.nameScale.set(scale);
        }
      });
  }
}
