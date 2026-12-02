import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { Preferences } from '@capacitor/preferences';
import { Usuario } from '../models/usuario.model';
import { environment } from '../../environments/environment';
import { TokenStorage } from './token-storage';
import { AnalyticsService } from './analytics';
import { PushService } from './push';

const ROL_KEY = 'rol';
const NOMBRE_KEY = 'nombre';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = environment.apiUrl;

  constructor(
    private http: HttpClient,
    private tokens: TokenStorage,
    private analytics: AnalyticsService,
    private push: PushService
  ) {}

  getCaptcha(): Observable<any> {
    return this.http.get(`${this.apiUrl}/captcha`);
  }

  login(email: string, password: string, captcha_token: string, captcha_respuesta: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, {
      email,
      password,
      captcha_token,
      captcha_respuesta
    });
  }

  verificarMfa(user_id: number, codigo: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/verificar-mfa`, { user_id, codigo });
  }

  logout(): Observable<any> {
    return this.http.post(`${this.apiUrl}/logout`, {});
  }

  registro(usuario: Partial<Usuario>): Observable<any> {
    return this.http.post(`${this.apiUrl}/registro`, usuario);
  }

  async getToken(): Promise<string | null> {
    return this.tokens.get();
  }

  // Called right after a successful login (with or without MFA)
  async setToken(token: string): Promise<void> {
    await this.tokens.set(token);

    this.analytics.logEvent('login', { method: 'password' });
    this.push.register();
  }

  // Removes the session data from this device
  async removeToken(): Promise<void> {
    await this.tokens.clear();
    await Preferences.remove({ key: ROL_KEY });
    await Preferences.remove({ key: NOMBRE_KEY });
  }

  // Full logout: removes the push token, closes the session in the server and clears the device
  async cerrarSesion(): Promise<void> {
    await this.push.unregister();

    try {
      await firstValueFrom(this.logout());
    } catch {
      // The token may be expired already. The session is cleared anyway.
    }

    await this.removeToken();
  }

  async isAuthenticated(): Promise<boolean> {
    const token = await this.getToken();
    return !!token;
  }

  async setRol(rol: string): Promise<void> {
    await Preferences.set({ key: ROL_KEY, value: rol });
  }

  async getRol(): Promise<string | null> {
    const { value } = await Preferences.get({ key: ROL_KEY });
    return value;
  }

  // Agregar en auth.ts, junto a setRol/getRol
async setNombre(nombre: string): Promise<void> {
  await Preferences.set({ key: 'nombre', value: nombre });
}

async getNombre(): Promise<string | null> {
  const { value } = await Preferences.get({ key: 'nombre' });
  return value;
}

olvideContrasena(email: string): Observable<any> {
  return this.http.post(`${this.apiUrl}/olvide-contrasena`, { email });
}

restablecerContrasena(email: string, codigo: string, password: string, passwordConfirmation: string): Observable<any> {
  return this.http.post(`${this.apiUrl}/restablecer-contrasena`, {
    email,
    codigo,
    password,
    password_confirmation: passwordConfirmation
  });
}
}