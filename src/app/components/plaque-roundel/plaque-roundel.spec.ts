import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PlaqueRoundel } from './plaque-roundel';

function cardRoundel(name: string, compact: boolean) {
  const fixture = TestBed.createComponent(PlaqueRoundel);
  const host = fixture.nativeElement as HTMLElement;
  host.style.setProperty('--roundel-size', '88px');
  fixture.componentRef.setInput('plaque', { colour: 'blue', people: [{ name }] });
  fixture.componentRef.setInput('compact', compact);
  fixture.detectChanges();
  (host.querySelector('.big-roundel') as HTMLElement).style.boxSizing = 'border-box';
  return fixture;
}

async function settle(fixture: ComponentFixture<PlaqueRoundel>) {
  await fixture.whenStable();
  await document.fonts.ready;
  await new Promise((resolve) => setTimeout(resolve));
  fixture.detectChanges();
}

function nameScale(fixture: ComponentFixture<PlaqueRoundel>): string {
  return (
    (fixture.nativeElement as HTMLElement).querySelector('.big-roundel') as HTMLElement
  ).style.getPropertyValue('--name-scale');
}

describe('PlaqueRoundel', () => {
  it('should show the name, years and role in the plaque colour', () => {
    const fixture = TestBed.createComponent(PlaqueRoundel);
    fixture.componentInstance.plaque = {
      colour: 'brown',
      inscription: 'Sydney Smith 1771-1845 author and wit lived here',
      people: [{ name: 'Sydney Smith', born: 1771, died: 1845 }],
    };
    fixture.detectChanges();
    const roundel = fixture.nativeElement as HTMLElement;
    expect(roundel.querySelector('.roundel-name')?.textContent).toContain('Sydney Smith');
    expect(roundel.querySelector('.roundel-years')?.textContent).toContain('1771–1845');
    expect(roundel.querySelector('.roundel-role')?.textContent).toContain(
      'author and wit lived here',
    );
    expect(
      (roundel.querySelector('.big-roundel') as HTMLElement).style.getPropertyValue('--disc'),
    ).toBe('var(--marker-brown)');
  });

  it('should show only the name when compact', () => {
    const fixture = TestBed.createComponent(PlaqueRoundel);
    fixture.componentInstance.plaque = {
      colour: 'green',
      inscription: 'Sydney Smith 1771-1845 author and wit lived here',
      people: [{ name: 'Sydney Smith', born: 1771, died: 1845 }],
    };
    fixture.componentInstance.compact = true;
    fixture.detectChanges();
    const roundel = fixture.nativeElement as HTMLElement;
    expect(roundel.querySelector('.roundel-name')?.textContent).toContain('Sydney Smith');
    expect(roundel.querySelector('.roundel-years')).toBeNull();
    expect(roundel.querySelector('.roundel-role')).toBeNull();
    expect(
      (roundel.querySelector('.big-roundel') as HTMLElement).style.getPropertyValue('--disc'),
    ).toBe('var(--green-900)');
  });

  it('should take its size from --roundel-size when the page sets it', () => {
    const fixture = TestBed.createComponent(PlaqueRoundel);
    const host = fixture.nativeElement as HTMLElement;
    host.style.setProperty('--roundel-size', '100px');
    fixture.detectChanges();
    expect(getComputedStyle(host.querySelector('.big-roundel')!).width).toBe('100px');
  });

  it('should keep a short name at full size in the card roundel', async () => {
    const fixture = cardRoundel('Sydney Smith', true);
    await settle(fixture);
    expect(nameScale(fixture)).toBe('1');
  });

  it('should shrink a long name in the card roundel until its longest word fits on one line', async () => {
    const fixture = cardRoundel('Thomas Gainsborough', true);
    await settle(fixture);
    expect(parseFloat(nameScale(fixture))).toBeLessThan(1);
    expect(parseFloat(nameScale(fixture))).toBeGreaterThanOrEqual(0.7);
    const text = (fixture.nativeElement as HTMLElement).querySelector('.roundel-name')!
      .firstChild as Text;
    const start = text.data.indexOf('Gainsborough');
    const word = document.createRange();
    word.setStart(text, start);
    word.setEnd(text, start + 'Gainsborough'.length);
    expect(word.getClientRects().length).toBe(1);
  });

  it('should keep a name at full size when its longest word would not fit even at the smallest scale', async () => {
    const fixture = cardRoundel('Hubert Wolfeschlegelsteinhausenbergerdorff', true);
    await settle(fixture);
    expect(nameScale(fixture)).toBe('1');
  });

  it('should still scale a long name when a font in the list fails to load', async () => {
    const escaped: unknown[] = [];
    const record = (event: PromiseRejectionEvent) => escaped.push(event.reason);
    window.addEventListener('unhandledrejection', record);
    const logged = spyOn(console, 'error');
    const load = spyOn(document.fonts, 'load').and.callFake(() =>
      Promise.reject(new DOMException('A network error occurred.', 'NetworkError')),
    );
    try {
      const fixture = cardRoundel('Thomas Gainsborough', true);
      fixture.componentInstance.nameScale.set(1);
      fixture.componentInstance['fitName']('Thomas Gainsborough');
      await settle(fixture);
      expect(load).toHaveBeenCalled();
      expect(parseFloat(nameScale(fixture))).toBeLessThan(1);
      expect(escaped).toEqual([]);
      expect(logged).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('unhandledrejection', record);
    }
  });

  it('should never scale the name in the full-size roundel', async () => {
    const fixture = cardRoundel('Thomas Gainsborough', false);
    await settle(fixture);
    expect(nameScale(fixture)).toBe('');
  });

  it('should be an empty disc while there is no plaque', () => {
    const fixture = TestBed.createComponent(PlaqueRoundel);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.roundel-name')).toBeNull();
  });
});
