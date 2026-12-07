import { Injectable } from '@angular/core';

/** Google Identity Services script. */
export const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client';
/** Cloudflare Turnstile script, drawn only when asked. */
export const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/** Loads an external script (Google sign-in, Turnstile) once, when it is first needed. */
@Injectable({ providedIn: 'root' })
export class ScriptLoader {
  /** Loading promise for each script, by URL. */
  private scripts = new Map<string, Promise<void>>();

  /** Adds the script to the page once; returns a Promise that resolves when it has loaded. */
  load(src: string): Promise<void> {
    if (!this.scripts.has(src)) {
      const promise = new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => {
          this.scripts.delete(src);
          script.remove();
          reject(new Error('Could not load ' + src));
        };
        document.head.appendChild(script);
      });
      this.scripts.set(src, promise);
    }
    return this.scripts.get(src)!;
  }
}
