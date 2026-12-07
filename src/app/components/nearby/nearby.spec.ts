import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NavigationEnd, Router, provideRouter, withRouterConfig } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { filter, firstValueFrom } from 'rxjs';
import * as L from 'leaflet';

import { Nearby } from './nearby';
import { testProviders } from '../../testing/test-providers';
import { API_URL, ROUTING_URL } from '../../api';

describe('Nearby', () => {
  let component: Nearby;
  let fixture: ComponentFixture<Nearby>;
  let http: HttpTestingController;
  let getLocation: jasmine.Spy;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Nearby],
      providers: testProviders,
    }).compileComponents();

    fixture = TestBed.createComponent(Nearby);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    getLocation = spyOn(navigator.geolocation, 'getCurrentPosition');
  });

  afterEach(() => http.verify());

  async function openMap(state: PermissionState | 'no api'): Promise<HTMLElement> {
    if (state === 'no api') {
      spyOn(navigator.permissions, 'query').and.rejectWith(new TypeError('Not supported'));
    } else {
      spyOn(navigator.permissions, 'query').and.resolveTo({ state } as PermissionStatus);
    }
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function answerNearby() {
    http.expectOne((r) => r.url === API_URL + '/plaques/nearby').flush([]);
    fixture.detectChanges();
  }

  function nearMeButton(page: HTMLElement): HTMLButtonElement | undefined {
    return [...page.querySelectorAll('button')].find(
      (b) => b.textContent!.trim() === 'Show plaques near me',
    );
  }

  it('should create', async () => {
    await openMap('prompt');
    answerNearby();
    expect(component).toBeTruthy();
  });

  it('does not ask for the location on opening, and offers a button instead', async () => {
    const page = await openMap('prompt');
    answerNearby();
    expect(getLocation).not.toHaveBeenCalled();

    nearMeButton(page)!.click();
    expect(getLocation).toHaveBeenCalled();
  });

  it('uses the location straight away when the user already allowed it', async () => {
    const page = await openMap('granted');
    expect(getLocation).toHaveBeenCalled();
    expect(nearMeButton(page)).toBeUndefined();
  });

  it('explains how to turn location on when it is blocked', async () => {
    const page = await openMap('denied');
    answerNearby();
    expect(getLocation).not.toHaveBeenCalled();
    expect(nearMeButton(page)).toBeUndefined();
    expect(page.textContent).toContain('allow location in your browser settings');
  });

  it('offers the button when the browser cannot say', async () => {
    const page = await openMap('no api');
    answerNearby();
    expect(getLocation).not.toHaveBeenCalled();
    expect(nearMeButton(page)).toBeDefined();
  });

  it('hides the button once the location is known', async () => {
    getLocation.and.callFake((success: PositionCallback) =>
      success({ coords: { latitude: 51.5, longitude: -0.12 } } as GeolocationPosition),
    );
    const page = await openMap('prompt');
    answerNearby();

    nearMeButton(page)!.click();
    answerNearby();
    expect(nearMeButton(page)).toBeUndefined();
  });

  const near = [
    {
      _id: 'p1',
      title: 'Charles Dickens blue plaque',
      colour: 'blue',
      borough: 'Camden',
      address: '48 Doughty Street, Camden, WC1',
      category: 'literature',
      location: { type: 'Point', coordinates: [-0.12, 51.5] },
      distance_m: 400,
      walking_minutes: 6,
    },
    {
      _id: 'p2',
      title: 'Sydney Smith brown plaque',
      colour: 'brown',
      borough: 'Camden',
      location: { type: 'Point', coordinates: [-0.13, 51.51] },
      distance_m: 1600,
      walking_minutes: 20,
    },
  ];

  it('keeps the list and the markers in step, with a letter on every marker', async () => {
    const page = await openMap('prompt');
    http.expectOne((r) => r.url === API_URL + '/plaques/nearby').flush(near);
    fixture.detectChanges();

    const letters = ['p1', 'p2'].map(
      (id) => component.markersById.get(id)!.marker.getElement()!.textContent,
    );
    expect(letters).toEqual(['B', 'Br']);
    expect(page.querySelector('#row-p1')!.textContent).toContain('Charles Dickens');
    expect(page.querySelector('#row-p1')!.textContent).toContain(
      '48 Doughty Street · Camden · Writers',
    );
    expect(page.querySelector('#row-p2')!.textContent).toContain('Camden');

    (page.querySelector('#row-p2') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(page.querySelector('#row-p2')!.getAttribute('aria-current')).toBe('true');
    expect(page.querySelector('.plaque-marker.selected')!.textContent).toBe('Br');

    component.markersById.get('p1')!.marker.fire('click');
    fixture.detectChanges();
    expect(page.querySelector('#row-p1')!.classList).toContain('selected');
    expect(page.querySelector('.plaque-marker.selected')!.textContent).toBe('B');
  });

  const sameStreet = ['p1', 'p2', 'p3'].map((id, i) => ({
    _id: id,
    title: 'Plaque ' + id,
    colour: 'blue',
    borough: 'Camden',
    location: { type: 'Point', coordinates: [-0.12 + i * 0.00002, 51.5] },
    distance_m: 400,
    walking_minutes: 6,
  }));

  it('groups plaques that are close together, but leaves the "you" marker out', async () => {
    getLocation.and.callFake((success: PositionCallback) =>
      success({ coords: { latitude: 51.5, longitude: -0.12 } } as GeolocationPosition),
    );
    const page = await openMap('granted');
    http.expectOne((r) => r.url === API_URL + '/plaques/nearby').flush(sameStreet);
    fixture.detectChanges();

    expect(page.querySelector('.plaque-cluster')!.textContent).toBe('3 plaques');
    expect(page.querySelectorAll('.plaque-marker').length).toBe(0);
    expect(component.plaqueLayer.hasLayer(component.youMarker!)).toBeFalse();
    expect(component.map.hasLayer(component.youMarker!)).toBeTrue();
  });

  it('zooms in to show a plaque chosen from the list, even inside a cluster', async () => {
    const page = await openMap('prompt');
    http.expectOne((r) => r.url === API_URL + '/plaques/nearby').flush(sameStreet);
    fixture.detectChanges();
    const zoomToShow = spyOn(component.plaqueLayer, 'zoomToShowLayer');

    (page.querySelector('#row-p3') as HTMLButtonElement).click();
    expect(zoomToShow).toHaveBeenCalledOnceWith(component.markersById.get('p3')!.marker);

    component.markersById.get('p1')!.marker.fire('click');
    expect(zoomToShow).toHaveBeenCalledTimes(1);
  });

  it('shows only plaques within a 15 minute walk when that chip is on', async () => {
    getLocation.and.callFake((success: PositionCallback) =>
      success({ coords: { latitude: 51.5, longitude: -0.12 } } as GeolocationPosition),
    );
    const page = await openMap('granted');
    http.expectOne((r) => r.url === API_URL + '/plaques/nearby').flush(near);
    fixture.detectChanges();

    expect(page.textContent).toContain('Location shared');
    const chip = [...page.querySelectorAll('button')].find((b) =>
      b.textContent!.includes('Within 15 min walk'),
    )!;
    chip.click();
    fixture.detectChanges();
    expect(chip.getAttribute('aria-pressed')).toBe('true');
    expect(page.querySelectorAll('.plaque-row').length).toBe(1);
  });

  it('previews a route, and draws it only when the walk starts', async () => {
    const page = await openMap('prompt');
    http.expectOne((r) => r.url === API_URL + '/plaques/nearby').flush(near);
    component.selectPlaque(near[0]);
    component.userLocation = L.latLng(51.51, -0.13);
    component.loadRoute();
    http.expectOne(ROUTING_URL).flush({
      trip: {
        summary: { time: 360, length: 0.4 },
        legs: [
          {
            shape: '',
            maneuvers: [{ instruction: "Head north-west on St George's Road", length: 0.25 }],
          },
        ],
      },
    });
    fixture.detectChanges();

    expect(page.querySelector('.place-card')!.textContent).toContain('Route preview');
    expect(page.querySelector('.route-time')!.textContent).toContain('6 mins');
    expect(page.querySelector('.steps')!.textContent).toContain('250 m');
    expect(component.routeLayer.getLayers().length).toBe(0);

    const start = [...page.querySelectorAll('button')].find((b) =>
      b.textContent!.includes('Start walking route'),
    )!;
    component.routeLine = [
      [51.51, -0.13],
      [51.5, -0.12],
    ];
    start.click();
    fixture.detectChanges();
    expect(component.routeLayer.getLayers().length).toBe(2);
    expect(component.plaqueLayer.getLayers().length).toBe(2);
    expect(page.textContent).toContain('The route is shown on the map.');
  });

  it('gives up on a walking route after 15 seconds', fakeAsync(() => {
    component.selected = { _id: 'p1', location: { type: 'Point', coordinates: [-0.12, 51.5] } };
    component.userLocation = L.latLng(51.51, -0.13);
    component.loadRoute();
    const request = http.expectOne(ROUTING_URL);

    tick(15000);
    expect(request.cancelled).toBeTrue();
    expect(component.error).toBe('Finding a route took too long. Please try again.');
    expect(component.routeLoading).toBeFalse();
  }));
});

describe('Nearby, opened again from a link', () => {
  const LONDON = L.latLng(51.5074, -0.1278);
  const dickens = {
    _id: 'p1',
    title: 'Charles Dickens blue plaque',
    colour: 'blue',
    borough: 'Camden',
    inscription: 'Charles Dickens lived here',
    location: { type: 'Point', coordinates: [-0.116, 51.524] },
    distance_m: 400,
    walking_minutes: 6,
  };
  const trip = {
    trip: {
      summary: { time: 360, length: 0.4 },
      legs: [
        { shape: '', maneuvers: [{ instruction: 'Head north on Doughty Street', length: 0.4 }] },
      ],
    },
  };

  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  let permission: jasmine.Spy;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        provideRouter(
          [{ path: 'nearby', component: Nearby }],
          withRouterConfig({ onSameUrlNavigation: 'reload' }),
        ),
        provideLocationMocks(),
      ],
    });
    harness = await RouterTestingHarness.create();
    // the app does this when it starts; the back button test needs it
    TestBed.inject(Router).setUpLocationChangeListener();
    http = TestBed.inject(HttpTestingController);
    permission = spyOn(navigator.permissions, 'query').and.resolveTo({
      state: 'prompt',
    } as PermissionStatus);
    spyOn(navigator.geolocation, 'getCurrentPosition').and.callFake((success: PositionCallback) =>
      success({ coords: { latitude: 51.52, longitude: -0.12 } } as GeolocationPosition),
    );
  });

  afterEach(() => http.verify());

  async function goTo(url: string): Promise<Nearby> {
    const map = await harness.navigateByUrl(url, Nearby);
    await new Promise((resolve) => setTimeout(resolve));
    harness.detectChanges();
    return map;
  }

  function answerNearby() {
    http.expectOne((r) => r.url === API_URL + '/plaques/nearby').flush([dickens]);
    harness.detectChanges();
  }

  function page(): HTMLElement {
    return harness.routeNativeElement as HTMLElement;
  }

  function expectDefaultView(map: Nearby, centre: L.LatLng) {
    expect(map.selected).toBeNull();
    expect(map.route).toBeNull();
    expect(map.routeLayer.getLayers().length).toBe(0);
    expect(map.sheetOpen).toBeTrue();
    expect(page().querySelector('.place-card')).toBeNull();
    expect(page().querySelector('#row-p1')!.getAttribute('aria-current')).toBeNull();
    expect(map.map.getCenter().distanceTo(centre)).toBeLessThan(25);
  }

  it('goes back to the default view when the Map link is clicked on the map', async () => {
    const map = await goTo('/nearby');
    answerNearby();

    (page().querySelector('#row-p1') as HTMLButtonElement).click();
    map.userLocation = L.latLng(51.52, -0.12);
    map.loadRoute();
    http.expectOne(ROUTING_URL).flush(trip);
    map.routeLine = [
      [51.52, -0.12],
      [51.524, -0.116],
    ];
    const zoomedToRoute = new Promise((resolve) => map.map.once('moveend', resolve));
    map.startWalking();
    await zoomedToRoute;
    harness.detectChanges();
    expect(map.routeLayer.getLayers().length).toBe(2);
    expect(map.sheetOpen).toBeFalse();

    expect(await goTo('/nearby')).toBe(map);
    answerNearby();
    expectDefaultView(map, LONDON);
  });

  it('goes back to the default view after a Directions link, and the back button returns to the route', async () => {
    const map = await goTo('/nearby?plaque=p1&directions=1');
    http.expectOne(API_URL + '/plaques/p1?view=false').flush(dickens);
    answerNearby();
    http.expectOne(ROUTING_URL).flush(trip);
    harness.detectChanges();
    expect(page().querySelector('.route-time')).toBeTruthy();

    await goTo('/nearby');
    answerNearby();
    expectDefaultView(map, LONDON);

    const wentBack = firstValueFrom(
      TestBed.inject(Router).events.pipe(filter((event) => event instanceof NavigationEnd)),
    );
    TestBed.inject(Location).back();
    await wentBack;
    http.expectOne(API_URL + '/plaques/p1?view=false').flush(dickens);
    answerNearby();
    http.expectOne(ROUTING_URL).flush(trip);
    harness.detectChanges();
    expect(map.selected._id).toBe('p1');
    expect(page().querySelector('.route-time')).toBeTruthy();
  });

  it('centres on the user when location is already allowed', async () => {
    permission.and.resolveTo({ state: 'granted' } as PermissionStatus);
    const map = await goTo('/nearby');
    answerNearby();
    map.selectPlaque(dickens);
    map.map.setView(LONDON, 12, { animate: false });

    await goTo('/nearby');
    answerNearby();
    expectDefaultView(map, L.latLng(51.52, -0.12));
    expect(page().textContent).toContain('Plaques near you');
  });

  it('ignores a plaque that was still loading when the Map link was clicked', async () => {
    const map = await goTo('/nearby?plaque=p1');
    const late = http.expectOne(API_URL + '/plaques/p1?view=false');

    await goTo('/nearby');
    answerNearby();
    expect(late.cancelled).toBeTrue();
    expectDefaultView(map, LONDON);
  });
});
