import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { prepareImage } from '../utils/image';

/**
 * Phone feature: the camera.
 * Takes a photo with the phone camera and returns it as a File,
 * already resized to fit the 2 MB limit of the server.
 */
@Injectable({ providedIn: 'root' })
export class CameraService {

  /** The camera button is only shown on the phone (not in the browser). */
  get isAvailable(): boolean {
    return Capacitor.isNativePlatform();
  }

  /**
   * Asks for the camera permission (if needed) and opens the camera.
   * Returns null if the user cancels or does not allow the camera.
   * Throws an Error with a simple message if the permission is denied.
   */
  async takePhoto(): Promise<File | null> {
    if (!this.isAvailable) {
      return null;
    }

    const permission = await Camera.checkPermissions();
    if (permission.camera !== 'granted') {
      const result = await Camera.requestPermissions({ permissions: ['camera'] });
      if (result.camera !== 'granted') {
        throw new Error('PERMISSION_DENIED');
      }
    }

    try {
      const photo = await Camera.getPhoto({
        source: CameraSource.Camera,
        resultType: CameraResultType.Uri,
        quality: 80,
        correctOrientation: true
      });

      if (!photo.webPath) {
        return null;
      }

      const response = await fetch(photo.webPath);
      const blob = await response.blob();
      const file = new File([blob], `foto-${Date.now()}.jpg`, { type: blob.type || 'image/jpeg' });

      // Resize if it is bigger than 2 MB
      return await prepareImage(file);
    } catch {
      // The user closed the camera without taking a photo
      return null;
    }
  }
}
