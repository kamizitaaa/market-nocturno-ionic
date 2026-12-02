import { Component, OnInit } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { AnalyticsService } from './services/analytics';
import { AuthService } from './services/auth';
import { PushService } from './services/push';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent implements OnInit {
  constructor(
    private analytics: AnalyticsService,
    private authService: AuthService,
    private push: PushService
  ) {}

  async ngOnInit() {
    // Start Google Analytics (it also counts every screen the user opens)
    await this.analytics.init();

    // If the user is already logged in, make sure the phone can receive notifications
    if (await this.authService.isAuthenticated()) {
      await this.push.register();
    }
  }
}
