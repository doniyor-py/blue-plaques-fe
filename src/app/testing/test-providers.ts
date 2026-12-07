import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

/** HTTP client with a fake back end and an empty router. */
export const testProviders = [
  provideHttpClient(withXhr()),
  provideHttpClientTesting(),
  provideRouter([])
];
