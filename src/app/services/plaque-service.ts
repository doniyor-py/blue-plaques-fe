import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, shareReplay, tap } from 'rxjs';
import { API_URL } from '../api';

/** Loads, searches and edits plaques. */
@Injectable({
  providedIn: 'root'
})
export class PlaqueService {
  /** Borough and colour lists, fetched once and shared. */
  private savedLists = new Map<string, Observable<string[]>>();

  /** Gets the HTTP client. */
  constructor(private http: HttpClient) {}

  /** One plaque; pass false to skip counting a view. */
  getPlaque(id: string, countView: boolean = true) {
    const params = countView ? new HttpParams() : new HttpParams().set('view', 'false');
    return this.http.get<any>(API_URL + '/plaques/' + id, { params });
  }

  /** A random plaque. */
  getRandomPlaque() {
    return this.http.get<any>(API_URL + '/plaques/random');
  }

  /** A page of plaques matching the filters. */
  searchPlaques(filters: any, page: number, pageSize: number) {
  let params = new HttpParams().set('pn', page).set('ps', pageSize);
  for (const key of Object.keys(filters)) {
    if (filters[key]) {
      params = params.set(key, filters[key]);
    }
  }
  return this.http.get<any>(API_URL + '/plaques/search', { params });
  }

  /** Boroughs that have plaques. */
  getBoroughs() {
    return this.getSavedList('/boroughs');
  }

  /** Plaque colours in use. */
  getColours() {
    return this.getSavedList('/colours');
  }

  /** Fetches a list once; tries again after an error. */
  private getSavedList(path: string): Observable<string[]> {
    if (!this.savedLists.has(path)) {
      const request = this.http.get<string[]>(API_URL + path).pipe(
        tap({ error: () => this.savedLists.delete(path) }),
        shareReplay(1)
      );
      this.savedLists.set(path, request);
    }
    return this.savedLists.get(path)!;
  }

  /** Adds a plaque. */
  createPlaque(plaque: any) {
    return this.http.post<any>(API_URL + '/plaques', this.toFormData(plaque));
  }

  /** Saves changes to a plaque. */
  updatePlaque(id: string, plaque: any) {
    return this.http.put<any>(API_URL + '/plaques/' + id, this.toFormData(plaque));
  }

  /** Deletes a plaque. */
  deletePlaque(id: string) {
    return this.http.delete<any>(API_URL + '/plaques/' + id);
  }

  /** Plaque fields as form data, leaving out null values. */
  private toFormData(plaque: any): FormData {
    const formData = new FormData();
    for (const key of Object.keys(plaque)) {
      if (plaque[key] !== null && plaque[key] !== undefined) {
        formData.append(key, plaque[key]);
      }
    }
    return formData;
  }

  /** Plaques within a radius of a point. */
  getNearby(lat: number, lng: number, radius: number, limit: number = 20) {
    const params = new HttpParams()
      .set('lat', lat).set('lng', lng).set('radius', radius).set('limit', limit);
    return this.http.get<any[]>(API_URL + '/plaques/nearby', { params });
  }



}
