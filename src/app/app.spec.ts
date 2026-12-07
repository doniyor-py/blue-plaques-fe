import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from './app';
import { appConfig } from './app.config';
import { testProviders } from './testing/test-providers';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: testProviders,
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should have a skip link, the navigation bar, a main area and a footer', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('a.skip-link')?.textContent).toContain('Skip to main content');
    expect(page.querySelector('app-navigation')).toBeTruthy();
    expect(page.querySelector('main#main-content')).toBeTruthy();
    expect(page.querySelector('app-footer footer')).toBeTruthy();
  });

  it('should never let the page scroll sideways', () => {
    expect(['clip', 'hidden']).toContain(getComputedStyle(document.documentElement).overflowX);
    expect(['clip', 'hidden']).toContain(getComputedStyle(document.body).overflowX);
  });

  it('should let a link to the page that is already open reach that page', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: appConfig.providers });
    expect(TestBed.inject(Router).onSameUrlNavigation).toBe('reload');
  });
});
