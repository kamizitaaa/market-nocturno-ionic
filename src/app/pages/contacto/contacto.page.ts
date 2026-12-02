import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Subscription } from 'rxjs';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { personOutline, mailOutline, chatboxOutline, sendOutline, navigateOutline } from 'ionicons/icons';
import { HeaderComponent } from '../../shared/headers/public-header/header.component';
import { ContactoService } from '../../services/contacto';
import { GoogleMapsService } from '../../services/google-maps';
import { AnalyticsService } from '../../services/analytics';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-contacto',
  templateUrl: './contacto.page.html',
  styleUrls: ['./contacto.page.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterLink,
    IonContent, IonIcon,
    HeaderComponent
  ]
})
export class ContactoPage implements AfterViewInit, OnDestroy {

  nombre = '';
  email = '';
  asunto = '';
  mensaje = '';
  enviando = false;

  // Map
  @ViewChild('mapa') mapaRef?: ElementRef<HTMLDivElement>;
  mapaRespaldo = false;                 // true = show the backup map (no key, no internet, key rejected)
  mapaRespaldoSrc: SafeResourceUrl;
  private authFailureSub?: Subscription;

  private readonly mercado = environment.market;

  constructor(
    private contactoService: ContactoService,
    private maps: GoogleMapsService,
    private analytics: AnalyticsService,
    sanitizer: DomSanitizer
  ) {
    addIcons({ personOutline, mailOutline, chatboxOutline, sendOutline, navigateOutline });

    // Backup map: a simple Google map that needs no API key
    this.mapaRespaldoSrc = sanitizer.bypassSecurityTrustResourceUrl(
      `https://maps.google.com/maps?q=${this.mercado.lat},${this.mercado.lng}&z=16&output=embed`
    );
  }

  async ngAfterViewInit() {
    this.authFailureSub = this.maps.authFailure$.subscribe(() => this.mapaRespaldo = true);

    const loaded = await this.maps.load();

    if (!loaded || !this.mapaRef) {
      this.mapaRespaldo = true;
      return;
    }

    try {
      const position = { lat: this.mercado.lat, lng: this.mercado.lng };

      const { Map: GoogleMap } = await google.maps.importLibrary('maps') as google.maps.MapsLibrary;
      const { AdvancedMarkerElement } = await google.maps.importLibrary('marker') as google.maps.MarkerLibrary;

      const map = new GoogleMap(this.mapaRef.nativeElement, {
        center: position,
        zoom: 16,
        mapId: environment.googleMapsMapId || 'DEMO_MAP_ID',
        mapTypeControl: false,
        streetViewControl: false
      });

      new AdvancedMarkerElement({ map, position, title: this.mercado.name });
    } catch (error) {
      console.warn('Google Maps could not start', error);
      this.mapaRespaldo = true;
    }
  }

  ngOnDestroy() {
    this.authFailureSub?.unsubscribe();
  }

  // Opens Google Maps with the route from where the user is now to the market
  comoLlegar() {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${this.mercado.lat},${this.mercado.lng}&travelmode=driving`;
    window.open(url, '_blank', 'noopener');
    this.analytics.logEvent('como_llegar', { destino: this.mercado.name });
  }

  enviar() {
    if (!this.nombre || !this.email || !this.asunto || !this.mensaje) {
      alert('Por favor completa todos los campos');
      return;
    }

    this.enviando = true;

    this.contactoService.enviar({
      nombre: this.nombre,
      email: this.email,
      asunto: this.asunto,
      mensaje: this.mensaje
    }).subscribe({
      next: () => {
        this.enviando = false;
        alert('¡Mensaje enviado! Nos pondremos en contacto contigo pronto.');
        this.nombre = '';
        this.email = '';
        this.asunto = '';
        this.mensaje = '';
      },
      error: (err) => {
        this.enviando = false;
        console.error('Error al enviar mensaje de contacto:', err);
        alert('Ocurrió un error al enviar tu mensaje. Intenta de nuevo.');
      }
    });
  }
}