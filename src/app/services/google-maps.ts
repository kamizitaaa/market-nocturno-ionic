import { Injectable, NgZone } from '@angular/core';
import { Subject } from 'rxjs';
import { environment } from '../../environments/environment';

/**
 * Loads the Google Maps JavaScript API once.
 *
 * load() answers false when there is no API key, when the script cannot be
 * loaded, or when Google rejects the key. The page then shows a backup map.
 */
@Injectable({
  providedIn: 'root'
})
export class GoogleMapsService {
  // Emits when Google rejects the key (wrong key, restriction, billing off)
  readonly authFailure$ = new Subject<void>();

  private loading?: Promise<boolean>;

  constructor(private zone: NgZone) {}

  get hasKey(): boolean {
    return !!environment.googleMapsApiKey;
  }

  load(): Promise<boolean> {
    if (!this.hasKey) {
      return Promise.resolve(false);
    }

    this.loading ??= new Promise<boolean>(resolve => {
      if (typeof google !== 'undefined' && typeof google.maps?.importLibrary === 'function') {
        resolve(true);
        return;
      }

      // Google calls this function when the key is not accepted
      (window as unknown as { gm_authFailure: () => void }).gm_authFailure = () => {
        this.zone.run(() => this.authFailure$.next());
      };

      const key = encodeURIComponent(environment.googleMapsApiKey);
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${key}&v=weekly&loading=async&language=es&region=MX`;
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.head.appendChild(script);

      // Do not wait forever on a bad connection
      setTimeout(() => resolve(false), 10000);
    });

    return this.loading;
  }
}
