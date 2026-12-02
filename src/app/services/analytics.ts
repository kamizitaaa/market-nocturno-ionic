import { Injectable } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { FirebaseAnalytics } from '@capacitor-firebase/analytics';
import { filter } from 'rxjs';
import { environment } from '../../environments/environment';

/**
 * Google Analytics (Firebase Analytics).
 *
 * Every method is safe: if Firebase is not configured (empty apiKey in the
 * environment file) nothing is sent and nothing fails.
 *
 * Events used in the app:
 *  - screen_view: every page the user opens
 *  - login / sign_up: access
 *  - foto_subida: a photo was uploaded (tipo: emprendimiento | producto)
 *  - emprendimiento_guardado: an emprendimiento was created or edited
 *  - ver_emprendimiento: the detail page of an emprendimiento was opened
 *  - share: content shared (method: facebook)
 *  - como_llegar: "Cómo llegar" button
 */
@Injectable({
  providedIn: 'root'
})
export class AnalyticsService {
  private ready = false;
  private starting?: Promise<void>;

  constructor(private router: Router) {}

  get enabled(): boolean {
    return !!environment.firebase.apiKey;
  }

  // Call once when the app starts
  init(): Promise<void> {
    this.starting ??= this.start();
    return this.starting;
  }

  async logEvent(name: string, params: Record<string, string | number | boolean> = {}): Promise<void> {
    if (!this.enabled) {
      return;
    }

    try {
      await this.init();
      if (this.ready) {
        await FirebaseAnalytics.logEvent({ name, params });
      }
    } catch (error) {
      console.warn('Analytics event failed', name, error);
    }
  }

  private async start(): Promise<void> {
    if (!this.enabled) {
      return;
    }

    try {
      // In the browser the Firebase web SDK must be started with the config.
      // On the phone the config comes from google-services.json.
      if (!Capacitor.isNativePlatform()) {
        if (!environment.firebase.measurementId) {
          return;
        }
        const { initializeApp } = await import('firebase/app');
        initializeApp(environment.firebase);
      }

      this.ready = true;

      // Count every screen the user visits
      this.router.events
        .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
        .subscribe(event => {
          const screen = event.urlAfterRedirects.split('?')[0] || '/';
          this.logEvent('screen_view', { screen_name: screen, screen_class: screen });
        });
    } catch (error) {
      console.warn('Analytics could not start', error);
    }
  }
}
