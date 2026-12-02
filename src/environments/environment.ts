// This file can be replaced during build by using the `fileReplacements` array.
// `ng build` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

export const environment = {
  production: false,
  apiUrl: 'http://127.0.0.1:8000/api',

  // Public address of the market web app. Used when sharing on Facebook.
  // Leave it empty until the web app is published (then the Facebook page is shared).
  publicUrl: '',

  // Google Maps JavaScript API key (Google Cloud Console > APIs & Services > Credentials).
  // Restrict it by app / HTTP referrer so it cannot be used by others. Empty = backup map.
  googleMapsApiKey: '',
  // Optional Map ID (Cloud Console > Map Management). Empty = demo map ID.
  googleMapsMapId: '',

  // Location of the market. Check it in Google Maps: right click on the place > copy coordinates.
      market: {
    name: 'Market Nocturno',
    address: 'Bosque Urbano, 20180 Aguascalientes, Ags., México',
    lat: 21.899635,
    lng: -102.284176
  },

  // Firebase config (Firebase Console > Project settings > Your apps).
  // Empty apiKey = Analytics and push notifications are turned off.
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: '',
    measurementId: ''
  }
};


/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
// import 'zone.js/plugins/zone-error';  // Included with Angular CLI.
