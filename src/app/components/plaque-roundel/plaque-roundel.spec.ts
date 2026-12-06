import { TestBed } from '@angular/core/testing';

import { PlaqueRoundel } from './plaque-roundel';

describe('PlaqueRoundel', () => {
  it('should show the name, years and role in the plaque colour', () => {
    const fixture = TestBed.createComponent(PlaqueRoundel);
    fixture.componentInstance.plaque = {
      colour: 'brown', inscription: 'Sydney Smith 1771-1845 author and wit lived here',
      people: [{ name: 'Sydney Smith', born: 1771, died: 1845 }]
    };
    fixture.detectChanges();
    const roundel = fixture.nativeElement as HTMLElement;
    expect(roundel.querySelector('.roundel-name')?.textContent).toContain('Sydney Smith');
    expect(roundel.querySelector('.roundel-years')?.textContent).toContain('1771–1845');
    expect(roundel.querySelector('.roundel-role')?.textContent).toContain('author and wit lived here');
    expect((roundel.querySelector('.big-roundel') as HTMLElement).style.getPropertyValue('--disc')).toBe('var(--marker-brown)');
  });

  it('should show only the name when compact', () => {
    const fixture = TestBed.createComponent(PlaqueRoundel);
    fixture.componentInstance.plaque = {
      colour: 'green', inscription: 'Sydney Smith 1771-1845 author and wit lived here',
      people: [{ name: 'Sydney Smith', born: 1771, died: 1845 }]
    };
    fixture.componentInstance.compact = true;
    fixture.detectChanges();
    const roundel = fixture.nativeElement as HTMLElement;
    expect(roundel.querySelector('.roundel-name')?.textContent).toContain('Sydney Smith');
    expect(roundel.querySelector('.roundel-years')).toBeNull();
    expect(roundel.querySelector('.roundel-role')).toBeNull();
    expect((roundel.querySelector('.big-roundel') as HTMLElement).style.getPropertyValue('--disc')).toBe('var(--green-900)');
  });

  it('should take its size from --roundel-size when the page sets it', () => {
    const fixture = TestBed.createComponent(PlaqueRoundel);
    const host = fixture.nativeElement as HTMLElement;
    host.style.setProperty('--roundel-size', '100px');
    fixture.detectChanges();
    expect(getComputedStyle(host.querySelector('.big-roundel')!).width).toBe('100px');
  });

  it('should be an empty disc while there is no plaque', () => {
    const fixture = TestBed.createComponent(PlaqueRoundel);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.roundel-name')).toBeNull();
  });
});
