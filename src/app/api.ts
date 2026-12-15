import { environment } from '../environments/environment';

/** Base URL of the Flask API. */
export const API_URL = environment.apiUrl;
/** Cloudflare Turnstile site key for the sign-up human check. */
export const TURNSTILE_SITE_KEY = environment.turnstileSiteKey;
/** Stadia Maps endpoint that plans walking routes. */
export const ROUTING_URL = 'https://api.stadiamaps.com/route/v1';
/** OAuth client ID for signing in with Google. */
export const GOOGLE_CLIENT_ID = environment.googleClientId;
