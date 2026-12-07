import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { API_URL } from '../api';

/** Fetches plaque and visit statistics. */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  /** Gets the HTTP client. */
  constructor(private http: HttpClient) {}

  /** Plaque count for each borough. */
  getBoroughs() {
    return this.http.get<any[]>(API_URL + '/analytics/boroughs');
  }

  /** Plaque count for each decade erected. */
  getDecades() {
    return this.http.get<any[]>(API_URL + '/analytics/decades');
  }

  /** People count for each profession. */
  getProfessions() {
    return this.http.get<any[]>(API_URL + '/analytics/professions');
  }

  /** Average rating and visit count for each borough. */
  getRatings() {
    return this.http.get<any[]>(API_URL + '/analytics/ratings');
  }

  /** Highest-rated plaques with enough visits. */
  getTopRated(minVisits: number = 3, limit: number = 10) {
    const params = new HttpParams().set('min_visits', minVisits).set('limit', limit);
    return this.http.get<any[]>(API_URL + '/analytics/top-rated', { params });
  }

  /** Age figures for people on plaques. */
  getAges() {
    return this.http.get<any>(API_URL + '/analytics/ages');
  }
}
