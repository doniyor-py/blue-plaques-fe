import { Component, AfterViewInit, OnDestroy, ViewChild, ElementRef, Injector, afterNextRender, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe, DecimalPipe, SlicePipe, TitleCasePipe } from '@angular/common';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import { Subscription, filter, timeout, TimeoutError } from 'rxjs';
import L from 'leaflet';
import 'leaflet.markercluster';
import { PlaqueService } from '../../services/plaque-service';
import { RouteService } from '../../services/route-service';
import { LocationService, LocationProblem } from '../../services/location-service';
import { decodePolyline } from '../../services/polyline';
import { DurationPipe } from '../../pipes/duration-pipe';
import { plaqueColour, street, categoryLabel } from '../../plaque-text';

/** Map centre used when the user location is unknown. */
const LONDON = L.latLng(51.5074, -0.1278);

/** Message shown for each reason a location was not found. */
const LOCATION_PROBLEMS: Record<LocationProblem, string> = {
  unsupported: 'Your browser cannot share its location.',
  denied: 'Location is turned off for this site. You can still browse the map, or allow location in your browser settings.',
  timeout: 'Finding your location took too long. Please try again.',
  unavailable: 'Your location is not available right now. You can still browse the map.'
};

/** Letter shown on the marker for each plaque colour. */
const MARKER_LETTERS: Record<string, string> = { blue: 'B', green: 'G', black: 'K', brown: 'Br' };

/** Map of nearby plaques with walking directions. */
@Component({
  selector: 'app-nearby',
  imports: [DatePipe, DecimalPipe, SlicePipe, TitleCasePipe, RouterLink, DurationPipe],
  templateUrl: './nearby.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './nearby.css'
})
export class Nearby implements AfterViewInit, OnDestroy {
  /** Element the map is drawn in. */
  @ViewChild('mapContainer') mapContainer!: ElementRef<HTMLDivElement>;

  /** The Leaflet map. */
  map!: L.Map;
  /** Plaque markers, grouped into numbered clusters when close together. */
  plaqueLayer = L.markerClusterGroup({
    showCoverageOnHover: false,
    maxClusterRadius: 40,
    iconCreateFunction: (cluster) => L.divIcon({
      className: 'plaque-cluster-icon',
      html: `<span class="plaque-cluster">${cluster.getChildCount()}`
            + '<span class="visually-hidden"> plaques</span></span>',
      iconSize: [44, 44]
    })
  });
  /** Lines of the walking route. */
  routeLayer = L.layerGroup();
  /** Each plaque marker and its plaque, keyed by plaque ID. */
  markersById = new Map<string, { marker: L.Marker; plaque: any }>();
  /** Dot marking the user's position. */
  youMarker: L.Marker | null = null;

  /** User's position, once known. */
  userLocation: L.LatLng | null = null;
  /** Centre of the last plaque search. */
  searchCentre: L.LatLng | null = null;
  /** True when the last search was around the user's position. */
  searchedFromUser: boolean = false;

  /** Plaques found by the last search. */
  plaques: any[] = [];
  /** Plaque whose card is open. */
  selected: any = null;
  /** Walking time, distance, arrival and steps to the selected plaque. */
  route: any = null;
  /** Points along the walking route. */
  routeLine: L.LatLngExpression[] = [];
  /** True while the route is drawn on the map. */
  routeShown: boolean = false;
  /** True when only plaques within a 15-minute walk are listed. */
  withinWalk: boolean = false;
  /** True while the plaque list panel is open. */
  sheetOpen: boolean = true;

  /** True while plaques are loading. */
  loading: boolean = false;
  /** True while finding the user's position. */
  locating: boolean = false;
  /** True while the route is loading. */
  routeLoading: boolean = false;
  /** True when the "Search this area" button is shown. */
  showSearchArea: boolean = false;
  /** Error shown over the map. */
  error: string = '';
  /** Browser's location permission state. */
  locationPermission: string = '';

  /** Reopens the right view when the address changes. */
  navigations?: Subscription;
  /** Loads the plaque named in the address. */
  linkRequest?: Subscription;
  /** Loads plaques for the current search. */
  nearbyRequest?: Subscription;
  /** Loads the walking route. */
  routeRequest?: Subscription;

  /** Gets the services for plaques, routes, location and the address. */
  constructor(private plaqueService: PlaqueService,
              private routeService: RouteService,
              private locationService: LocationService,
              private activatedRoute: ActivatedRoute,
              private router: Router,
              private injector: Injector) {}

  /** Creates the map, then shows what the address asks for. */
  ngAfterViewInit() {
    this.map = L.map(this.mapContainer.nativeElement, { zoomControl: false }).setView(LONDON, 15);
    L.control.zoom({ position: 'bottomright' }).addTo(this.map);
    L.tileLayer('https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png', {
      maxZoom: 20,
      attribution: '&copy; <a href="https://stadiamaps.com/">Stadia Maps</a> &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(this.map);
    this.plaqueLayer.addTo(this.map);
    this.routeLayer.addTo(this.map);
    this.map.on('moveend', () => this.onMapMoved());

    // this page stays open when the Map link, the back button or a Directions link points at it again
    this.navigations = this.router.events.pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => this.openFromUrl());
    setTimeout(() => this.openFromUrl());
  }

  /** Opens the plaque named in the address, or the default view. */
  openFromUrl() {
    this.resetView();
    const params = this.activatedRoute.snapshot.queryParamMap;
    const plaqueId = params.get('plaque');
    if (plaqueId) {
      this.openPlaqueFromLink(plaqueId, params.get('directions') === '1');
    } else {
      this.startWithoutPrompt();
    }
  }

  /** Closes any plaque and route and clears the search. */
  resetView() {
    this.linkRequest?.unsubscribe();
    this.closePlaque();
    this.withinWalk = false;
    this.error = '';
    this.searchCentre = null;
    this.showSearchArea = false;
    this.toggleSheet(true);
  }

  /** Starts at the user if location is allowed, otherwise London. */
  async startWithoutPrompt() {
    this.locationPermission = await this.locationService.permission();
    if (this.locationPermission === 'granted') {
      this.getUserLocation(() => this.showArea(this.userLocation!, 16), () => this.showArea(LONDON, 15));
    } else {
      this.showArea(LONDON, 15);
    }
  }

  /** Stops listening to the address and removes the map. */
  ngOnDestroy() {
    this.navigations?.unsubscribe();
    this.map?.remove();
  }

  // ---------- the user's location ----------

  /** True when the browser has not yet been asked for location. */
  askingForLocation(): boolean {
    return this.locationPermission === 'prompt' && !this.userLocation;
  }

  /** Centres the map on the user's position. */
  locateMe() {
    this.getUserLocation(
      () => this.showArea(this.userLocation!, 16),
      () => {
        if (!this.searchCentre) { this.searchHere(); }
      }
    );
  }

  /** Finds the user's position, then runs the matching callback. */
  getUserLocation(onSuccess: () => void, onFail?: () => void) {
    this.locating = true;
    this.error = '';
    this.locationService.locate({ enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }).subscribe({
      next: (position) => {
        this.locating = false;
        this.setUserLocation(L.latLng(position.coords.latitude, position.coords.longitude));
        onSuccess();
      },
      error: (problem: LocationProblem) => {
        this.locating = false;
        this.error = LOCATION_PROBLEMS[problem];
        if (problem === 'denied') { this.locationPermission = 'denied'; }
        onFail?.();
      }
    });
  }

  /** Stores the position and moves the "you are here" dot. */
  setUserLocation(latlng: L.LatLng) {
    this.userLocation = latlng;
    if (this.youMarker) {
      this.youMarker.setLatLng(latlng);
    } else {
      this.youMarker = L.marker(latlng, {
        icon: L.divIcon({ className: 'you-dot', iconSize: [18, 18] }),
        keyboard: false,
        zIndexOffset: 1000
      }).bindTooltip('You are here').addTo(this.map);
    }
  }

  // ---------- plaques on the map ----------

  // without animation, so searchHere reads the new centre rather than the one the map is leaving
  /** Moves the map without animation, then searches there. */
  showArea(centre: L.LatLngExpression, zoom: number) {
    this.map.setView(centre, zoom, { animate: false });
    this.searchHere();
  }

  /** Loads plaques around the map centre. */
  searchHere() {
    const centre = this.map.getCenter();
    this.searchCentre = centre;
    this.searchedFromUser = this.userLocation !== null && centre.distanceTo(this.userLocation) < 50;
    this.showSearchArea = false;
    this.loading = true;

    this.nearbyRequest?.unsubscribe();
    this.nearbyRequest = this.plaqueService.getNearby(centre.lat, centre.lng, this.visibleRadius(), 50).subscribe({
      next: (response) => {
        this.plaques = response;
        this.drawMarkers();
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.error || 'Could not load plaques.';
        this.loading = false;
      }
    });
  }

  /** Search radius in metres for the visible map, 300 to 5000. */
  visibleRadius(): number {
    const metres = this.map.getCenter().distanceTo(this.map.getBounds().getNorthEast());
    return Math.min(Math.max(Math.round(metres), 300), 5000);
  }

  /** Offers "Search this area" once the map moves far enough. */
  onMapMoved() {
    if (!this.searchCentre || this.route) { return; }
    const moved = this.map.getCenter().distanceTo(this.searchCentre);
    this.showSearchArea = moved > this.visibleRadius() * 0.4;
  }

  /** Replaces the markers with the latest plaques. */
  drawMarkers() {
    this.plaqueLayer.clearLayers();
    this.markersById.clear();
    for (const plaque of this.plaques) {
      this.addMarker(plaque);
    }
    if (this.selected && !this.markersById.has(this.selected._id)) {
      this.addMarker(this.selected);
    }
    this.plaqueLayer.addLayers([...this.markersById.values()].map(({ marker }) => marker));
    this.updateHighlight();
  }

  /** Creates a clickable marker for a plaque. */
  addMarker(plaque: any) {
    const [lng, lat] = plaque.location.coordinates;        // GeoJSON order: [lng, lat]
    const marker = L.marker([lat, lng], { icon: this.markerIcon(plaque, false), title: this.titleOf(plaque) })
      .bindTooltip(this.textElement(this.titleOf(plaque)))
      .on('click', () => this.selectPlaque(plaque, true));
    this.markersById.set(plaque._id, { marker: marker, plaque: plaque });
  }


  /** Coloured marker icon, larger when selected. */
  markerIcon(plaque: any, isSelected: boolean): L.DivIcon {
    const size = isSelected ? 40 : 28;
    return L.divIcon({
      className: 'plaque-marker-icon',
      html: `<span class="plaque-marker${isSelected ? ' selected' : ''}" style="background:${this.colourOf(plaque)}">`
            + `${this.letterOf(plaque)}</span>`,
      iconSize: [size, size]
    });
  }

  /** Enlarges the selected marker and brings it to the front. */
  updateHighlight() {
    this.markersById.forEach(({ marker, plaque }, id) => {
      const isSelected = this.selected?._id === id;
      marker.setIcon(this.markerIcon(plaque, isSelected));
      marker.setZIndexOffset(isSelected ? 1000 : 0);
    });
  }

  // "Within 15 min walk" only makes sense when the distances are from the user
  /** Plaques to list, after the walking time filter. */
  visiblePlaques(): any[] {
    if (!this.withinWalk || !this.searchedFromUser) { return this.plaques; }
    return this.plaques.filter(plaque => plaque.walking_minutes <= 15);
  }

  /** Opens or closes the plaque list panel. */
  toggleSheet(open: boolean = !this.sheetOpen) {
    this.sheetOpen = open;
    afterNextRender(() => this.map.invalidateSize(), { injector: this.injector });
  }

  // ---------- the plaque card ----------

  /** Opens the card for a plaque and highlights its marker. */
  selectPlaque(plaque: any, fromMarker: boolean = false) {
    this.selected = plaque;
    this.clearRoute();
    this.updateHighlight();
    this.toggleSheet(true);
    if (fromMarker) {
      afterNextRender(() => document.getElementById('row-' + plaque._id)?.scrollIntoView({ block: 'nearest' }),
                      { injector: this.injector });
    } else {
      this.plaqueLayer.zoomToShowLayer(this.markersById.get(plaque._id)!.marker);
    }
  }

  /** Closes the plaque card and any route. */
  closePlaque() {
    this.selected = null;
    this.clearRoute();
    this.updateHighlight();
  }

  /** Opens a linked plaque, with directions if asked. */
  openPlaqueFromLink(id: string, withDirections: boolean) {
    this.linkRequest = this.plaqueService.getPlaque(id, false).subscribe({
      next: (plaque) => {
        const [lng, lat] = plaque.location.coordinates;
        this.selected = plaque;
        this.showArea([lat, lng], 16);
        if (withDirections) { this.startDirections(); }
      },
      error: () => {
        this.error = 'Could not find that plaque.';
        this.locateMe();
      }
    });
  }

  // ---------- directions ----------

  /** Finds the user if needed, then loads the route. */
  startDirections() {
    if (!this.selected) { return; }
    if (this.userLocation) {
      this.loadRoute();
    } else {
      this.getUserLocation(() => this.loadRoute());
    }
  }

  /** Loads the walking route to the selected plaque. */
  loadRoute() {
    if (!this.selected) { return; }
    const [lng, lat] = this.selected.location.coordinates;
    this.routeLoading = true;
    this.error = '';

    const request = this.routeService.getWalkingRoute(this.userLocation!.lat, this.userLocation!.lng, lat, lng)
      .pipe(timeout(15000));
    this.routeRequest = request.subscribe({
      next: (response) => {
        const leg = response.trip.legs[0];
        const seconds = response.trip.summary.time;
        this.route = {
          minutes: Math.max(1, Math.round(seconds / 60)),
          distanceKm: response.trip.summary.length,
          arrival: new Date(Date.now() + seconds * 1000),
          steps: leg.maneuvers.map((step: any) => ({ text: step.instruction, km: step.length }))
        };
        this.showSearchArea = false;
        this.routeLine = decodePolyline(leg.shape, 6);
        this.routeLoading = false;
      },
      error: (err) => {
        this.error = err instanceof TimeoutError
          ? 'Finding a route took too long. Please try again.'
          : err.error?.error || 'Could not find a walking route.';
        this.routeLoading = false;
      }
    });
  }

  /** Draws the route on the map and zooms to fit it. */
  startWalking() {
    this.routeLayer.clearLayers();
    L.polyline(this.routeLine, { className: 'route-casing', weight: 9 }).addTo(this.routeLayer);
    const path = L.polyline(this.routeLine, { className: 'route-line', weight: 5 }).addTo(this.routeLayer);
    this.map.fitBounds(path.getBounds(), { padding: [60, 60] });
    this.routeShown = true;
    this.toggleSheet(false);
  }

  /** Cancels and removes any walking route. */
  clearRoute() {
    this.routeRequest?.unsubscribe();
    this.routeLoading = false;
    this.routeLayer.clearLayers();
    this.route = null;
    this.routeLine = [];
    this.routeShown = false;
  }

  /** Google Maps link for walking directions to a plaque. */
  googleMapsUrl(plaque: any): string {
    const [lng, lat] = plaque.location.coordinates;
    let url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`;
    if (this.userLocation) {
      url += `&origin=${this.userLocation.lat.toFixed(6)},${this.userLocation.lng.toFixed(6)}`;
    }
    return url;
  }

  /** Metres from the user to a plaque, or null. */
  distanceFromUser(plaque: any): number | null {
    if (!this.userLocation) { return null; }
    const [lng, lat] = plaque.location.coordinates;
    return Math.round(this.userLocation.distanceTo([lat, lng]));
  }

  // ---------- small helpers ----------

  /** Plaque title, or its shortened inscription. */
  titleOf(plaque: any): string {
    if (plaque.title) { return plaque.title; }
    const text = plaque.inscription || 'Plaque';
    return text.length > 60 ? text.slice(0, 60) + '…' : text;
  }

  // "Charles Dickens blue plaque" -> "Charles Dickens"
  /** Plaque title without the colour and "plaque". */
  nameOf(plaque: any): string {
    const title = this.titleOf(plaque);
    const suffix = ' ' + plaque.colour + ' plaque';
    return title.toLowerCase().endsWith(suffix) ? title.slice(0, -suffix.length) : title;
  }

  /** CSS colour for a plaque marker. */
  colourOf(plaque: any): string {
    return plaqueColour(plaque);
  }

  // "48 Doughty Street · Camden · Writers"
  /** Street, borough and category on one line. */
  placeLine(plaque: any): string {
    return [street(plaque), plaque.borough, categoryLabel(plaque)].filter(part => part).join(' · ');
  }

  // "40 m" close by, "1.4 km" further away
  /** Distance in metres or kilometres for display. */
  distanceText(metres: number): string {
    return metres < 1000 ? Math.round(metres / 10) * 10 + ' m' : (metres / 1000).toFixed(1) + ' km';
  }

  /** Marker letter for the plaque colour. */
  letterOf(plaque: any): string {
    return MARKER_LETTERS[plaque.colour] || 'O';
  }

  /** Span holding plain text, for marker tooltips. */
  textElement(text: string): HTMLElement {
    const span = document.createElement('span');
    span.textContent = text;
    return span;
  }
}
