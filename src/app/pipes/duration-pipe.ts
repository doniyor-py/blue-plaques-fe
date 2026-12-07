import { Pipe, PipeTransform } from '@angular/core';

/** Formats minutes as minutes, hours, or both. */
@Pipe({ name: 'duration' })
export class DurationPipe implements PipeTransform {
  /** Duration text, or an empty string when there is none. */
  transform(minutes: number | null | undefined): string {
    if (minutes == null) {
      return '';
    }
    const total = Math.round(minutes);
    const hours = Math.floor(total / 60);
    const mins = total % 60;

    if (hours === 0) {
      return this.plural(mins, 'min');
    }
    if (mins === 0) {
      return this.plural(hours, 'hr');
    }
    return this.plural(hours, 'hr') + ' ' + this.plural(mins, 'min');
  }

  /** Count and word, adding an "s" unless the count is 1. */
  private plural(count: number, word: string): string {
    return count + ' ' + word + (count === 1 ? '' : 's');
  }
}
