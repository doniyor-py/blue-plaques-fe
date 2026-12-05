import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { LocationService } from './location-service';

const position = { coords: { latitude: 51.52, longitude: -0.12 } } as GeolocationPosition;

function geoError(code: number): GeolocationPositionError {
  return { code, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3, message: '' } as GeolocationPositionError;
}

describe('LocationService', () => {
  let service: LocationService;

  beforeEach(() => {
    service = TestBed.inject(LocationService);
  });

  describe('permission', () => {
    it('reports a granted permission', async () => {
      spyOn(navigator.permissions, 'query').and.resolveTo({ state: 'granted' } as PermissionStatus);
      expect(await service.permission()).toBe('granted');
      expect(navigator.permissions.query).toHaveBeenCalledWith({ name: 'geolocation' });
    });

    it('reports a denied permission', async () => {
      spyOn(navigator.permissions, 'query').and.resolveTo({ state: 'denied' } as PermissionStatus);
      expect(await service.permission()).toBe('denied');
    });

    it('says "prompt" when the browser cannot answer', async () => {
      spyOn(navigator.permissions, 'query').and.rejectWith(new TypeError('Not supported'));
      expect(await service.permission()).toBe('prompt');
    });

    it('says "prompt" when the browser has no permissions API', async () => {
      spyOnProperty(navigator, 'permissions').and.returnValue(undefined as unknown as Permissions);
      expect(await service.permission()).toBe('prompt');
    });
  });

  describe('locate', () => {
    it('gives the position once the user allows it', async () => {
      spyOn(navigator.geolocation, 'getCurrentPosition').and.callFake((success: PositionCallback) => success(position));
      expect(await firstValueFrom(service.locate({ maximumAge: 60000 }))).toBe(position);
      expect(navigator.geolocation.getCurrentPosition).toHaveBeenCalledWith(
        jasmine.any(Function), jasmine.any(Function), { maximumAge: 60000 });
    });

    it('fails with "denied" when the user refuses', async () => {
      spyOn(navigator.geolocation, 'getCurrentPosition').and.callFake(
        (_success: PositionCallback, failure?: PositionErrorCallback | null) => failure!(geoError(1)));
      await expectAsync(firstValueFrom(service.locate())).toBeRejectedWith('denied');
    });

    it('fails with "timeout" or "unavailable" when no position comes back', async () => {
      const getPosition = spyOn(navigator.geolocation, 'getCurrentPosition');
      getPosition.and.callFake((_success: PositionCallback, failure?: PositionErrorCallback | null) => failure!(geoError(3)));
      await expectAsync(firstValueFrom(service.locate())).toBeRejectedWith('timeout');
      getPosition.and.callFake((_success: PositionCallback, failure?: PositionErrorCallback | null) => failure!(geoError(2)));
      await expectAsync(firstValueFrom(service.locate())).toBeRejectedWith('unavailable');
    });

    it('fails with "unsupported" when the browser cannot share its location', async () => {
      spyOnProperty(navigator, 'geolocation').and.returnValue(undefined as unknown as Geolocation);
      await expectAsync(firstValueFrom(service.locate())).toBeRejectedWith('unsupported');
    });
  });
});
