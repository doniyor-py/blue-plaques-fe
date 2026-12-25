import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { wakeInterceptor, WAKE_NOTICE_AFTER } from './wake-interceptor';
import { WakeService } from './wake-service';
import { API_URL, ROUTING_URL } from '../api';
import { appConfig } from '../app.config';

describe('wakeInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let wake: WakeService;

  function setUp(providers: any[]) {
    TestBed.configureTestingModule({ providers: [...providers, provideHttpClientTesting()] });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    wake = TestBed.inject(WakeService);
  }

  describe('on its own', () => {
    beforeEach(() => setUp([provideHttpClient(withXhr(), withInterceptors([wakeInterceptor]))]));
    afterEach(() => backend.verify());

    it('waits five seconds before saying anything', () => {
      expect(WAKE_NOTICE_AFTER).toBe(5000);
    });

    it('stays quiet when the API answers within five seconds', fakeAsync(() => {
      http.get(API_URL + '/plaques').subscribe();
      tick(4999);
      expect(wake.waking()).toBeFalse();
      backend.expectOne(API_URL + '/plaques').flush({});
      tick(10000);
      expect(wake.waking()).toBeFalse();
    }));

    it('shows the notice after five seconds and hides it when the answer arrives', fakeAsync(() => {
      http.get(API_URL + '/plaques').subscribe();
      tick(5000);
      expect(wake.waking()).toBeTrue();
      backend.expectOne(API_URL + '/plaques').flush({});
      expect(wake.waking()).toBeFalse();
    }));

    it('hides the notice when the slow request fails', fakeAsync(() => {
      const failed = jasmine.createSpy('failed');
      http.get(API_URL + '/plaques').subscribe({ error: failed });
      tick(5000);
      expect(wake.waking()).toBeTrue();
      backend
        .expectOne(API_URL + '/plaques')
        .flush('Bad gateway', { status: 502, statusText: 'Bad Gateway' });
      expect(wake.waking()).toBeFalse();
      expect(failed).toHaveBeenCalled();
    }));

    it('hides the notice when the slow request is cancelled', fakeAsync(() => {
      const subscription = http.get(API_URL + '/plaques').subscribe();
      tick(5000);
      expect(wake.waking()).toBeTrue();
      subscription.unsubscribe();
      expect(wake.waking()).toBeFalse();
      backend.expectOne(API_URL + '/plaques');
    }));

    it('stays until every slow request has finished', fakeAsync(() => {
      http.get(API_URL + '/plaques').subscribe();
      http.get(API_URL + '/plaques/boroughs').subscribe();
      tick(5000);
      backend.expectOne(API_URL + '/plaques').flush({});
      expect(wake.waking()).toBeTrue();
      backend.expectOne(API_URL + '/plaques/boroughs').flush([]);
      expect(wake.waking()).toBeFalse();
    }));

    it('ignores slow requests to other websites', fakeAsync(() => {
      http.post(ROUTING_URL, {}).subscribe();
      tick(10000);
      expect(wake.waking()).toBeFalse();
      backend.expectOne(ROUTING_URL).flush({});
    }));
  });

  it('is switched on for the whole app', fakeAsync(() => {
    setUp(appConfig.providers);
    http.get(API_URL + '/plaques').subscribe();
    tick(5000);
    expect(wake.waking()).toBeTrue();
    backend.expectOne(API_URL + '/plaques').flush({});
    expect(wake.waking()).toBeFalse();
    backend.verify();
  }));
});
