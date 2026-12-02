import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { SecureStorage } from '@aparajita/capacitor-secure-storage';

const TOKEN_KEY = 'auth_token';

/**
 * Keeps the access token.
 *
 * On the phone it is saved in the secure storage of the device
 * (Android Keystore / iOS Keychain), encrypted.
 * In the browser (ionic serve) it uses Capacitor Preferences, like before.
 */
@Injectable({
  providedIn: 'root'
})
export class TokenStorage {
  private readonly native = Capacitor.isNativePlatform();

  async get(): Promise<string | null> {
    if (!this.native) {
      const { value } = await Preferences.get({ key: TOKEN_KEY });
      return value;
    }

    try {
      const secure = await SecureStorage.get(TOKEN_KEY);
      if (typeof secure === 'string' && secure) {
        return secure;
      }
    } catch {
      // No token saved yet (or it cannot be read): continue
    }

    return this.moveLegacyToken();
  }

  async set(token: string): Promise<void> {
    if (!this.native) {
      await Preferences.set({ key: TOKEN_KEY, value: token });
      return;
    }

    await SecureStorage.set(TOKEN_KEY, token);
    await Preferences.remove({ key: TOKEN_KEY });
  }

  async clear(): Promise<void> {
    await Preferences.remove({ key: TOKEN_KEY });

    if (this.native) {
      try {
        await SecureStorage.remove(TOKEN_KEY);
      } catch {
        // Nothing to remove
      }
    }
  }

  // Older app versions saved the token in plain Preferences. Move it once.
  private async moveLegacyToken(): Promise<string | null> {
    const { value } = await Preferences.get({ key: TOKEN_KEY });

    if (!value) {
      return null;
    }

    try {
      await SecureStorage.set(TOKEN_KEY, value);
      await Preferences.remove({ key: TOKEN_KEY });
    } catch {
      // Keep using the old token if secure storage fails
    }

    return value;
  }
}
