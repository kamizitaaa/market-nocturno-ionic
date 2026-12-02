import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { PushNotifications } from '@capacitor/push-notifications';
import { ToastController } from '@ionic/angular/standalone';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

const PUSH_TOKEN_KEY = 'push_token';

/**
 * Push notifications with Firebase Cloud Messaging (only on the phone).
 *
 * Flow: after login the app asks permission, gets the FCM token and sends it
 * to the backend (POST /dispositivos). On logout the token is removed.
 *
 * The backend sends these notifications (data.type):
 *  - pedido_confirmado, pedido_listo_para_entregar, pedido_entregado, pedido_cancelado  -> client
 *  - pedido_nuevo, pedido_cancelado_cliente                                              -> emprendedor
 *  - convocatoria_nueva                                                                  -> emprendedor
 */
@Injectable({
  providedIn: 'root'
})
export class PushService {
  private apiUrl = environment.apiUrl;
  private listening = false;

  constructor(
    private http: HttpClient,
    private router: Router,
    private toastController: ToastController
  ) {}

  private get available(): boolean {
    return Capacitor.isNativePlatform() && !!environment.firebase.apiKey;
  }

  // Safe to call many times (after login and when the app starts)
  async register(): Promise<void> {
    if (!this.available) {
      return;
    }

    try {
      await this.listen();

      let permission = await PushNotifications.checkPermissions();
      if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') {
        permission = await PushNotifications.requestPermissions();
      }

      if (permission.receive === 'granted') {
        await PushNotifications.register();
      }
    } catch (error) {
      console.warn('Push notifications could not start', error);
    }
  }

  // Call BEFORE the access token is removed (the backend needs it)
  async unregister(): Promise<void> {
    if (!this.available) {
      return;
    }

    try {
      const { value: token } = await Preferences.get({ key: PUSH_TOKEN_KEY });

      if (token) {
        await firstValueFrom(this.http.delete(`${this.apiUrl}/dispositivos`, { body: { token } }));
        await Preferences.remove({ key: PUSH_TOKEN_KEY });
      }

      await PushNotifications.unregister();
    } catch (error) {
      console.warn('Push notifications could not be removed', error);
    }
  }

  private async listen(): Promise<void> {
    if (this.listening) {
      return;
    }
    this.listening = true;

    // The phone gave us a token: save it in the backend
    await PushNotifications.addListener('registration', async ({ value }) => {
      try {
        await firstValueFrom(this.http.post(`${this.apiUrl}/dispositivos`, {
          token: value,
          platform: Capacitor.getPlatform()
        }));
        await Preferences.set({ key: PUSH_TOKEN_KEY, value });
      } catch (error) {
        console.warn('Device token was not saved', error);
      }
    });

    await PushNotifications.addListener('registrationError', error => {
      console.warn('Push registration error', error);
    });

    // App is open: show a small message
    await PushNotifications.addListener('pushNotificationReceived', async notification => {
      const toast = await this.toastController.create({
        header: notification.title,
        message: notification.body,
        duration: 5000,
        position: 'top'
      });
      await toast.present();
    });

    // The user touched the notification: open the right page
    await PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
      this.router.navigateByUrl(this.routeFor(notification.data?.type));
    });
  }

  private routeFor(type?: string): string {
    switch (type) {
      case 'pedido_nuevo':
      case 'pedido_cancelado_cliente':
        return '/pedidos-emprendimiento';
      case 'convocatoria_nueva':
        return '/convocatorias';
      default:
        return '/mis-pedidos';
    }
  }
}
