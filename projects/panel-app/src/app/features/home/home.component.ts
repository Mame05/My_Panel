// ================================================================
// HOME COMPONENT - VERSION DYNAMIQUE MULTI-TENANT (V2)
// Réutilise les composants existants (SurveyCard, ActivityCard, etc.)
// projects/panel-app/src/app/features/home/home.component.ts
// ================================================================

import {
  Component,
  OnInit,
  inject,
  signal,
  computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRippleModule } from '@angular/material/core';

// Services
import { TenantService } from '@services/tenant/tenant.service';


// Section Components
import { WelcomeSectionComponent } from '@panel/features/home/sections';
import { StatsSectionComponent } from '@panel/features/home/sections';
import { SurveysSectionComponent } from '@panel/features/home/sections';
import { ActivitiesSectionComponent } from '@panel/features/home/sections';
import { NewsSectionComponent } from '@panel/features/home/sections';
import { AnalysesSectionComponent } from '@panel/features/home/sections';
import { BadgesSectionComponent } from '@panel/features/home/sections';
import { LeaderboardSectionComponent } from '@panel/features/home/sections';
import { QuickActionsSectionComponent } from '@panel/features/home/sections';
import {AuthService} from '@services/auth/auth.service';
import {HomeSection} from '@services/tenant';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatRippleModule,
    // Section Components
    WelcomeSectionComponent,
    StatsSectionComponent,
    SurveysSectionComponent,
    ActivitiesSectionComponent,
    NewsSectionComponent,
    AnalysesSectionComponent,
    BadgesSectionComponent,
    LeaderboardSectionComponent,
    QuickActionsSectionComponent,
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent implements OnInit {
  // Services
  private tenantService = inject(TenantService);
  private authService = inject(AuthService);
  private router = inject(Router);

  // État
  isLoading = signal(true);
  isRefreshing = signal(false);
  error = signal<string | null>(null);

  // Config tenant
  readonly homeConfig = computed(() => this.tenantService.homeConfig());
  readonly tenantName = computed(() => this.tenantService.tenantName());
  readonly primaryColor = computed(() => this.tenantService.primaryColor());

  // Sections triées et filtrées
  readonly sections = computed(() => {
    const config = this.homeConfig();
    if (!config?.sections || config.sections.length === 0) {
      return this.getDefaultSections();
    }

    return config.sections
      .filter(s => s.enabled !== false)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  });

  // Config Welcome
  readonly welcomeConfig = computed(() => this.homeConfig()?.welcome ?? {
    enabled: true,
    showAvatar: true,
    showLevel: true,
    showPoints: true,
  });

  // Config Quick Actions - ✅ Type explicite pour style
  readonly quickActionsConfig = computed(() => {
    const config = this.homeConfig()?.quickActions;
    return {
      enabled: config?.enabled ?? false,
      style: (config?.style ?? 'cards') as 'cards' | 'pills' | 'compact',
      items: config?.items ?? [],
    };
  });

  // Style config
  readonly styleConfig = computed(() => this.homeConfig()?.style ?? {
    sectionSpacing: 'normal',
    cardStyle: 'elevated',
    cardBorderRadius: 'medium',
  });

  // User info - ✅ currentUser est un getter, pas une méthode
  readonly currentUser = computed(() => this.authService.currentUser);

  // Balance tenant (XP, Level, Points)
  readonly xp = computed(() => this.tenantService.xp());
  readonly level = computed(() => this.tenantService.level());
  readonly availablePoints = computed(() => this.tenantService.availablePoints());
  readonly xpProgress = computed(() => this.tenantService.xpProgress());

  ngOnInit(): void {
    this.loadData();
  }

  /**
   * Charger toutes les données nécessaires
   */
  private async loadData(): Promise<void> {
    this.isLoading.set(true);
    this.error.set(null);

    try {
      // Charger le balance si pas déjà fait
      if (!this.tenantService.balanceLoaded()) {
        await this.tenantService.loadBalance().toPromise();
      }

      // Charger la config si pas déjà fait
      if (!this.tenantService.loaded()) {
        await this.tenantService.loadConfig().toPromise();
      }

    } catch (err) {
      console.error('❌ Error loading home data:', err);
      this.error.set('Erreur lors du chargement');
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Rafraîchir les données (pull-to-refresh)
   */
  async refresh(): Promise<void> {
    if (this.isRefreshing()) return;

    this.isRefreshing.set(true);

    try {
      // Recharger le balance
      await this.tenantService.reloadBalance().toPromise();
    } catch (err) {
      console.error('❌ Error refreshing:', err);
    } finally {
      this.isRefreshing.set(false);
    }
  }

  /**
   * Sections par défaut si aucune config
   */
  private getDefaultSections(): HomeSection[] {
    return [
      { type: 'welcome', enabled: true, order: 1 },
      { type: 'stats', enabled: true, order: 2 },
      { type: 'surveys_list', enabled: true, order: 3, config: { limit: 5 } },
    ];
  }

  /**
   * Obtenir la config d'une section spécifique
   */
  getSectionConfig(section: HomeSection): any {
    return section.config || {};
  }

  /**
   * Tracker pour ngFor
   */
  trackBySection(index: number, section: HomeSection): string {
    return `${section.type}-${section.order}`;
  }

  /**
   * Classes CSS pour le spacing
   */
  get spacingClass(): string {
    const spacing = this.styleConfig().sectionSpacing;
    switch (spacing) {
      case 'compact': return 'spacing-compact';
      case 'relaxed': return 'spacing-relaxed';
      default: return 'spacing-normal';
    }
  }
}
