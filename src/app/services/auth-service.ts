import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { API_URL } from '../api';

/** Logs users in and out and reads the saved login token. */
@Injectable({ providedIn: 'root' })
export class AuthService {

  /** Gets the HTTP client. */
  constructor(private http: HttpClient) {}

  /** Logs in with a username and password. */
  login(username: string, password: string) {
    const bytes = new TextEncoder().encode(username + ':' + password);
    const headers = new HttpHeaders({
      Authorization: 'Basic ' + btoa(String.fromCharCode(...bytes))
    });
    return this.http.get<any>(API_URL + '/login', { headers });
  }

  /** Saves the login token in the browser. */
  saveToken(token: string) {
    localStorage.setItem('token', token);
  }

  /** Saved login token, if any. */
  getToken() {
    return localStorage.getItem('token');
  }

  /** Removes the saved login token. */
  removeToken() {
    localStorage.removeItem('token');
  }

  /** Decoded contents of the login token, or null. */
  private getPayload(): any {
    const token = this.getToken();
    if (!token) { return null; }
    try {
      const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(part));
    } catch {
      return null;
    }
  }

  /** True when there is a token that has not expired. */
  isLoggedIn(): boolean {
    const payload = this.getPayload();
    return payload !== null && payload.exp * 1000 > Date.now();
  }

  /** Username from the login token. */
  getUsername(): string {
    return this.isLoggedIn() ? this.getPayload().username : '';
  }

  /** True when the logged-in user is an admin. */
  isAdmin(): boolean {
    return this.isLoggedIn() && this.getPayload().admin === true;
  }

  /** Tells the API the user is logging out. */
  logout() {
    return this.http.get<any>(API_URL + '/logout');
  }

  /** Creates an account and emails a code. */
  register(username: string, email: string, password: string, captchaToken: string, acceptTerms: boolean) {
    const formData = new FormData();
    formData.append('username', username);
    formData.append('email', email);
    formData.append('password', password);
    formData.append('captcha_token', captchaToken);
    formData.append('accept_terms', acceptTerms ? 'true' : 'false');
    return this.http.post<any>(API_URL + '/register', formData);
  }

  /** Confirms the account with the emailed code. */
  verifyRegistration(email: string, code: string) {
    const formData = new FormData();
    formData.append('email', email);
    formData.append('code', code);
    return this.http.post<any>(API_URL + '/register/verify', formData);
  }


  /** Emails a password reset code. */
  forgotPassword(email: string) {
    const formData = new FormData();
    formData.append('email', email);
    return this.http.post<any>(API_URL + '/password/forgot', formData);
  }

  /** Sets a new password using the emailed code. */
  resetPassword(email: string, code: string, newPassword: string) {
    const formData = new FormData();
    formData.append('email', email);
    formData.append('code', code);
    formData.append('new_password', newPassword);
    return this.http.post<any>(API_URL + '/password/reset', formData);
  }


  /** Logs in with a Google credential. */
  loginWithGoogle(credential: string) {
    const formData = new FormData();
    formData.append('credential', credential);
    formData.append('accept_terms', 'true');
    return this.http.post<any>(API_URL + '/login/google', formData);
  }


}
