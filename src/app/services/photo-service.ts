import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_URL } from '../api';

/** Lists, uploads and deletes plaque photos. */
@Injectable({ providedIn: 'root' })
export class PhotoService {
  /** Gets the HTTP client. */
  constructor(private http: HttpClient) {}

  /** Photos of a plaque. */
  getPhotos(plaqueId: string) {
    return this.http.get<any[]>(API_URL + '/plaques/' + plaqueId + '/photos');
  }

  /** Uploads a photo with its caption. */
  uploadPhoto(plaqueId: string, file: File, caption: string) {
    const formData = new FormData();
    formData.append('photo', file);
    formData.append('caption', caption);
    return this.http.post<any>(API_URL + '/plaques/' + plaqueId + '/photos', formData);
  }

  /** Deletes a photo. */
  deletePhoto(plaqueId: string, photoId: string) {
    return this.http.delete<any>(API_URL + '/plaques/' + plaqueId + '/photos/' + photoId);
  }
}
