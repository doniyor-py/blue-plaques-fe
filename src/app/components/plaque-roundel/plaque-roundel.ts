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

const COMPACT_NAME_SIZE = 0.14;
const COMPACT_TEXT_WIDTH = 0.76;
const SMALLEST_NAME_SCALE = 0.7;
const nameScales = new Map<string, number>();

@Component({
  selector: 'app-plaque-roundel',
  templateUrl: './plaque-roundel.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './plaque-roundel.css',
})
export class PlaqueRoundel implements OnChanges {
  @Input() plaque: any = null;
  @Input() compact: boolean = false;
  nameScale = signal(1);

  constructor(
    private host: ElementRef<HTMLElement>,
    private injector: Injector,
  ) {}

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

  name(): string {
    return plaqueName(this.plaque);
  }
  years(): string {
    return lifeYears(this.plaque);
  }
  role(): string {
    return roleLine(this.plaque);
  }
  colour(): string {
    return plaqueColour(this.plaque);
  }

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
