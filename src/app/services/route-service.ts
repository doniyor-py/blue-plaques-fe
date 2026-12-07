import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ROUTING_URL } from '../api';

/** Plans walking routes with Stadia Maps. */
@Injectable({ providedIn: 'root' })
export class RouteService {
  /** Gets the HTTP client. */
  constructor(private http: HttpClient) {}

  /** Walking route between two points. */
  getWalkingRoute(fromLat: number, fromLng: number, toLat: number, toLng: number) {
    const body = {
      locations: [
        { lat: fromLat, lon: fromLng },
        { lat: toLat, lon: toLng }
      ],
      costing: 'pedestrian',
      units: 'kilometers'
    };
    return this.http.post<any>(ROUTING_URL, body);
  }
}
