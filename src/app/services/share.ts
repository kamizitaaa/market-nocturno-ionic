import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { AnalyticsService } from './analytics';

const FACEBOOK_PAGE = 'https://www.facebook.com/people/Market-Nocturno-Ags/100083598896259/';

/**
 * Share the market or an emprendimiento on Facebook (Facebook share dialog).
 * It needs no SDK and no app id.
 *
 * If environment.publicUrl is empty, the Facebook page of the market is shared.
 */
@Injectable({
  providedIn: 'root'
})
export class ShareService {
  constructor(private analytics: AnalyticsService) {}

  shareMarket(): void {
    this.openFacebook(this.buildUrl(), 'mercado', 'market_nocturno');
  }

  shareEmprendimiento(emprendimiento: { id: number }): void {
    this.openFacebook(this.buildUrl(`/emprendimientos/${emprendimiento.id}`), 'emprendimiento', String(emprendimiento.id));
  }

  private openFacebook(url: string, contentType: string, itemId: string): void {
    const dialog =
      'https://www.facebook.com/sharer/sharer.php' +
      `?u=${encodeURIComponent(url)}` +
      `&hashtag=${encodeURIComponent('#MarketNocturno')}`;

    window.open(dialog, '_blank', 'noopener');

    this.analytics.logEvent('share', {
      method: 'facebook',
      content_type: contentType,
      item_id: itemId
    });
  }

  private buildUrl(path = ''): string {
    const base = environment.publicUrl.replace(/\/+$/, '');
    return base ? base + path : FACEBOOK_PAGE;
  }
}
