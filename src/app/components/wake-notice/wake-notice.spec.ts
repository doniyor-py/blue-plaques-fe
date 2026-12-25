import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WakeNotice } from './wake-notice';
import { WakeService } from '../../services/wake-service';

describe('WakeNotice', () => {
  let fixture: ComponentFixture<WakeNotice>;
  let wake: WakeService;

  beforeEach(() => {
    fixture = TestBed.createComponent(WakeNotice);
    wake = TestBed.inject(WakeService);
    fixture.detectChanges();
  });

  function page(): HTMLElement {
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('keeps an empty polite live region ready before anything is said', () => {
    const region = page().querySelector('[aria-live="polite"]');
    expect(region).toBeTruthy();
    expect(region!.textContent!.trim()).toBe('');
  });

  it('says the server is waking up while a request is slow, then goes away', () => {
    wake.slowRequestStarted();
    const region = page().querySelector('[aria-live="polite"]')!;
    expect(region.textContent).toContain('Waking up the server, this can take up to a minute');
    expect(region.querySelector('.app-toast.wake-notice')).toBeTruthy();
    wake.slowRequestFinished();
    expect(page().querySelector('.wake-notice')).toBeNull();
  });

  it('never goes negative when a finish is counted twice', () => {
    wake.slowRequestFinished();
    wake.slowRequestStarted();
    expect(wake.waking()).toBeTrue();
    wake.slowRequestFinished();
    expect(wake.waking()).toBeFalse();
  });
});
