import { Component, OnInit, signal, inject } from '@angular/core';
import {Router, NavigationEnd, RouterOutlet} from '@angular/router';
import { Title } from '@angular/platform-browser';
import { filter, startWith, map } from 'rxjs/operators';
import { CommonModule } from '@angular/common';

import { MainLayoutComponent } from '@admin/layout/main-layout/main-layout.component';
import { AuthService } from '../../../shared-services/src/lib/auth/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [MainLayoutComponent, CommonModule, RouterOutlet], // Ajout de CommonModule pour les directives
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {

  protected readonly title = signal('admin-app');

  private router = inject(Router);
  private titleService = inject(Title);
  private authService = inject(AuthService);

  // Afficher le layout seulement si connecté et pas sur login
  showLayout$ = this.router.events.pipe(
    filter(event => event instanceof NavigationEnd),
    startWith(new NavigationEnd(0, this.router.url, this.router.url)),
    map((event: NavigationEnd) => {
      const hideLayoutRoutes = ['/login', '/unauthorized', '/404'];
      const isAuthenticated = this.authService.isAuthenticated;
      const shouldHideLayout = hideLayoutRoutes.some(route => event.url.includes(route));

      // Logique corrigée : afficher le layout SI l'utilisateur est authentifié ET pas sur une route de login
      return isAuthenticated && !shouldHideLayout;
    })
  );

  ngOnInit(): void {
    this.setupTitleStrategy();
  }

  private setupTitleStrategy(): void {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      map(() => {
        let route = this.router.routerState.root;
        while (route.firstChild) {
          route = route.firstChild;
        }
        return route.snapshot.title || 'Afrik Survey Admin';
      })
    ).subscribe((title: string) => {
      this.titleService.setTitle(title);
    });
  }
}
