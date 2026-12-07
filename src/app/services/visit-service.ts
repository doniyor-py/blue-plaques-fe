import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { API_URL } from '../api';

/** Records visits to plaques and their reviews. */
@Injectable({ providedIn: 'root' })
export class VisitService {
  /** Gets the HTTP client. */
  constructor(private http: HttpClient) {}

  /** Visits to a plaque, newest first. */
  getVisits(plaqueId: string, pageSize: number = 100) {
    const params = new HttpParams()
      .set('sort', 'date').set('order', 'desc')
      .set('pn', 1).set('ps', pageSize);
    return this.http.get<any>(API_URL + '/plaques/' + plaqueId + '/visits', { params });
  }

  /** Records a visit to a plaque. */
  checkIn(plaqueId: string) {
    return this.http.post<any>(API_URL + '/plaques/' + plaqueId + '/visits', new FormData());
  }

  /** Saves the ratings and note for a visit. */
  saveReview(plaqueId: string, visitId: string, review: any) {
    const formData = new FormData();
    formData.append('history', review.history);
    formData.append('condition', review.condition);
    formData.append('accessibility', review.accessibility);
    formData.append('note', review.note || '');
    return this.http.put<any>(API_URL + '/plaques/' + plaqueId + '/visits/' + visitId, formData);
  }

  /** Deletes a visit. */
  deleteVisit(plaqueId: string, visitId: string) {
    return this.http.delete(API_URL + '/plaques/' + plaqueId + '/visits/' + visitId);
  }
}
