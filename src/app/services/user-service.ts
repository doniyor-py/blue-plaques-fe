import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpContext } from '@angular/common/http';
import { API_URL } from '../api';
import { SKIP_LOGIN_REDIRECT } from './auth-interceptor';

/** Fetches and changes user accounts, favourites and visits. */
@Injectable({ providedIn: 'root' })
export class UserService {
  /** Gets the HTTP client. */
  constructor(private http: HttpClient) {}

  /** The logged-in user. */
  getMe() {
    return this.http.get<any>(API_URL + '/users/me');
  }

  /** A page of users, for admins. */
  getUsers(page: number, pageSize: number) {
    const params = new HttpParams().set('pn', page).set('ps', pageSize);
    return this.http.get<any>(API_URL + '/users', { params });
  }

  /** User's favourite plaques. */
  getFavourites() {
    return this.http.get<any[]>(API_URL + '/users/me/favourites');
  }

  /** Adds a plaque to the favourites. */
  addFavourite(plaqueId: string) {
    return this.http.post<any>(API_URL + '/users/me/favourites/' + plaqueId, {});
  }

  /** Removes a plaque from the favourites. */
  removeFavourite(plaqueId: string) {
    return this.http.delete<any>(API_URL + '/users/me/favourites/' + plaqueId);
  }
  /** Deletes a user, for admins. */
  deleteUser(username: string) {
    return this.http.delete<any>(API_URL + '/users/' + encodeURIComponent(username));
  }

  /** User's visit and review counts. */
  getStats() {
    return this.http.get<any>(API_URL + '/users/me/stats');
  }

  /** Plaques visited in each borough. */
  getProgress() {
    return this.http.get<any[]>(API_URL + '/users/me/progress');
  }

  /** A page of the user's visits. */
  getMyVisits(page: number, pageSize: number, reviewedOnly: boolean = false) {
    let params = new HttpParams().set('pn', page).set('ps', pageSize);
    if (reviewedOnly) {
      params = params.set('reviewed', 'true');
    }
    return this.http.get<any>(API_URL + '/users/me/visits', { params });
  }

  /** Changes the password without redirecting to login on a 401. */
  changePassword(oldPassword: string, newPassword: string) {
    const formData = new FormData();
    formData.append('old_password', oldPassword);
    formData.append('new_password', newPassword);
    return this.http.put<any>(API_URL + '/users/me/password', formData, {
      context: new HttpContext().set(SKIP_LOGIN_REDIRECT, true)
    });
  }

  /** Deletes the account without redirecting to login on a 401. */
  deleteAccount(password: string) {
    const formData = new FormData();
    formData.append('password', password);
    return this.http.delete<any>(API_URL + '/users/me', {
      body: formData,
      context: new HttpContext().set(SKIP_LOGIN_REDIRECT, true)
    });
  }
}
