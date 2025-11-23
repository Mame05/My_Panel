// ================================================================
// SIDEBAR COMPONENT - CORRECTION DES ÉLÉMENTS BLANCS
// ================================================================

import { Component, Input, Output, EventEmitter, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatRippleModule } from '@angular/material/core';
import { MatExpansionModule } from '@angular/material/expansion';
import { Subject, takeUntil } from 'rxjs';
import { AuthService, User } from '../../../../../../shared-services/src/lib/auth/auth.service';
import {PaymentsService} from 'shared-services';

// Vos interfaces restent identiques...
interface SubMenuItem {
  label: string;
  icon: string;
  route: string;
  badge?: number;
  badgeColor?: 'primary' | 'warn' | 'success' | 'info';
  requiredPermissions?: Array<{resource: string, actions: string[]}>;
}

interface NavItemWithSubMenu {
  label: string;
  icon: string;
  route?: string;
  badge?: number;
  divider?: boolean;
  expanded?: boolean;
  subItems?: SubMenuItem[];
  requiredPermissions?: Array<{resource: string, actions: string[]}>;
}

@Component({
  selector: 'admin-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatTooltipModule,
    MatRippleModule,
    MatExpansionModule
  ],
  template: `
    <div class="sidebar-wrapper" [class.collapsed]="collapsed">

      <!-- Header reste identique... -->
      <div class="sidebar-header">
        <div class="header-background"></div>
        <div class="header-content">
          <div class="logo-section" [class.logo-collapsed]="collapsed">
            <div class="logo-wrapper">
              <div class="logo-icon">
                <div class="logo-gradient">
                  <span class="logo-text-icon">AS</span>
                </div>
                <div class="logo-glow"></div>
              </div>
              <div class="logo-text" *ngIf="!collapsed">
                <div class="app-name gradient-text">Afrik Survey</div>
                <div class="app-subtitle">Administration</div>
              </div>
            </div>
          </div>

          <button
            mat-icon-button
            (click)="onToggle()"
            class="toggle-btn glass-button"
            [matTooltip]="collapsed ? 'Développer' : 'Réduire'"
            [matTooltipPosition]="collapsed ? 'right' : 'below'">
            <mat-icon class="transition-transform duration-300" [class.rotate-180]="collapsed">
              menu_open
            </mat-icon>
          </button>
        </div>
      </div>

      <!-- User Profile reste identique... -->
      <div class="user-profile" *ngIf="currentUserSignal()">
        <div class="user-card glass-card" [class.user-collapsed]="collapsed">
          <div class="user-avatar-wrapper">
            <div class="user-avatar">
              <div class="avatar-gradient">
                {{ getInitials(currentUserSignal()) }}
              </div>
              <div class="online-indicator"></div>
            </div>
          </div>

          <div class="user-info" *ngIf="!collapsed">
            <div class="user-name">{{ getFullName(currentUserSignal()) }}</div>
            <div class="user-role">
              <span class="role-badge">{{ currentUserSignal()?.role?.name }}</span>
            </div>
            <div class="user-status">
              <div class="status-dot"></div>
              <span class="status-text">En ligne</span>
            </div>
          </div>
        </div>
      </div>

      <!-- ✅ NAVIGATION CORRIGÉE - Élimination des éléments blancs -->
      <nav class="sidebar-nav custom-scrollbar">
        <div class="nav-container">

          <ng-container *ngFor="let item of visibleNavItems(); trackBy: trackNavItem">

            <!-- Divider -->
            <div *ngIf="item.divider" class="nav-divider">
              <div class="divider-line"></div>
            </div>

            <!-- ✅ Menu Item SANS sous-menus (Dashboard, etc.) -->
            <div *ngIf="!item.divider && !item.subItems" class="nav-item-container">
              <a
                [routerLink]="item.route"
                routerLinkActive="active"
                class="nav-item glass-nav"
                [class.nav-collapsed]="collapsed"
                [matTooltip]="collapsed ? item.label : ''"
                matTooltipPosition="right"
                matRipple>

                <div class="nav-icon-wrapper">
                  <mat-icon class="nav-icon">{{ item.icon }}</mat-icon>
                </div>
                <span class="nav-label" *ngIf="!collapsed">{{ item.label }}</span>
                <div class="nav-badge" *ngIf="item.badge && !collapsed">
                  <span class="badge badge-primary">{{ item.badge | number }}</span>
                </div>
                <div class="nav-indicator"></div>
              </a>
            </div>

            <!-- ✅ Menu Item AVEC sous-menus - CORRIGÉ -->
            <div *ngIf="!item.divider && item.subItems && item.subItems.length > 0" class="nav-item-container">

              <!-- ✅ Mode Collapsed: Menu simple avec hover -->
              <div *ngIf="collapsed" class="collapsed-menu-item">
                <div
                  class="nav-item nav-collapsed glass-nav"
                  [matTooltip]="item.label"
                  matTooltipPosition="right"
                  (mouseenter)="showSubMenu(item)"
                  (mouseleave)="hideSubMenu()">

                  <div class="nav-icon-wrapper">
                    <mat-icon class="nav-icon">{{ item.icon }}</mat-icon>
                  </div>

                  <!-- Badge pour mode collapsed -->
                  <div class="nav-badge-collapsed" *ngIf="item.badge">
                    <span class="badge badge-primary">{{ item.badge > 99 ? '99+' : item.badge }}</span>
                  </div>
                </div>

                <!-- Submenu Popup pour mode collapsed -->
                <div
                  *ngIf="activeHoverMenu === item"
                  class="submenu-popup glass-popup"
                  (mouseenter)="keepSubMenuOpen()"
                  (mouseleave)="hideSubMenu()">

                  <div class="submenu-header">
                    <mat-icon>{{ item.icon }}</mat-icon>
                    <span>{{ item.label }}</span>
                    <div class="submenu-header-badge" *ngIf="item.badge">
                      <span class="badge badge-primary">{{ item.badge | number }}</span>
                    </div>
                  </div>

                  <div class="submenu-items">
                    <a
                      *ngFor="let subItem of item.subItems"
                      [routerLink]="subItem.route"
                      routerLinkActive="active"
                      class="submenu-item"
                      matRipple>
                      <mat-icon class="submenu-icon">{{ subItem.icon }}</mat-icon>
                      <span class="submenu-label">{{ subItem.label }}</span>
                      <div class="submenu-badge" *ngIf="subItem.badge">
                        <span class="badge" [class]="'badge-' + (subItem.badgeColor || 'primary')">
                          {{ subItem.badge | number }}
                        </span>
                      </div>
                    </a>
                  </div>
                </div>
              </div>

              <!-- ✅ Mode Expanded: Menu déroulant SANS expansion panel -->
              <div *ngIf="!collapsed" class="expanded-menu-item">

                <!-- En-tête du menu principal -->
                <div
                  class="nav-item glass-nav expandable-nav"
                  (click)="toggleMenuItem(item)"
                  [class.expanded]="item.expanded"
                  matRipple>

                  <div class="nav-icon-wrapper">
                    <mat-icon class="nav-icon">{{ item.icon }}</mat-icon>
                  </div>

                  <span class="nav-label">{{ item.label }}</span>

                  <div class="nav-badge" *ngIf="item.badge">
                    <span class="badge badge-primary">{{ item.badge | number }}</span>
                  </div>

                  <!-- Flèche d'expansion -->
                  <mat-icon class="expansion-arrow" [class.expanded]="item.expanded">
                    expand_more
                  </mat-icon>
                </div>

                <!-- ✅ Sous-menus SANS fond blanc -->
                <div
                  class="submenu-container"
                  [class.expanded]="item.expanded"
                  [@slideInOut]="item.expanded ? 'in' : 'out'">

                  <a
                    *ngFor="let subItem of item.subItems"
                    [routerLink]="subItem.route"
                    routerLinkActive="active"
                    class="sub-nav-item"
                    matRipple>

                    <mat-icon class="sub-nav-icon">{{ subItem.icon }}</mat-icon>
                    <span class="sub-nav-label">{{ subItem.label }}</span>

                    <div class="sub-nav-badge" *ngIf="subItem.badge">
                      <span class="badge" [class]="'badge-' + (subItem.badgeColor || 'primary')">
                        {{ subItem.badge | number }}
                      </span>
                    </div>
                  </a>
                </div>

              </div>
            </div>

          </ng-container>

        </div>
      </nav>

      <!-- Footer reste identique... -->
      <div class="sidebar-footer glass-footer">
        <div class="footer-content" [class.footer-collapsed]="collapsed">
          <div class="quick-actions" *ngIf="!collapsed">
            <button mat-icon-button class="action-btn" matTooltip="Paramètres">
              <mat-icon>settings</mat-icon>
            </button>
            <button mat-icon-button class="action-btn" matTooltip="Support">
              <mat-icon>help_outline</mat-icon>
            </button>
            <button mat-icon-button class="action-btn" matTooltip="Mode sombre">
              <mat-icon>dark_mode</mat-icon>
            </button>
          </div>

          <div class="version-info" *ngIf="!collapsed">
            <span class="version-label">Version</span>
            <span class="version-number gradient-text">2.0.0</span>
          </div>

          <button *ngIf="collapsed" mat-icon-button class="settings-btn-collapsed">
            <mat-icon>more_vert</mat-icon>
          </button>
        </div>
      </div>

    </div>
  `,
  styleUrls: ['./sidebar.component.scss'],
  animations: [
    // ✅ Animation pour l'expansion des sous-menus
    trigger('slideInOut', [
      state('in', style({
        height: '*',
        opacity: 1,
        overflow: 'hidden'
      })),
      state('out', style({
        height: '0px',
        opacity: 0,
        overflow: 'hidden'
      })),
      transition('in <=> out', animate('300ms cubic-bezier(0.4, 0, 0.2, 1)'))
    ])
  ]
})
export class SidebarComponent implements OnInit, OnDestroy {
  @Input() currentUser: User | null = null;
  @Input() collapsed = false;
  @Output() toggleCollapsed = new EventEmitter<void>();

  private authService = inject(AuthService);
  private destroy$ = new Subject<void>();
  private paymentsService = inject(PaymentsService);

  // Signals
  currentUserSignal = signal<User | null>(null);
  visibleNavItems = signal<NavItemWithSubMenu[]>([]);

  // State
  activeHoverMenu: NavItemWithSubMenu | null = null;

  // ✅ Navigation avec expanded: false par défaut
  navigationItems: NavItemWithSubMenu[] = [
    {
      label: 'Dashboard',
      icon: 'dashboard',
      route: '/dashboard'
    },
    {
      label: 'Utilisateurs',
      icon: 'people',
      badge: 6102,
      expanded: false,
      subItems: [
        { label: 'Dashboard', icon: 'dashboard', route: '/users/dashboard' },
        { label: 'Liste des panélistes', icon: 'list', route: '/users' },
        { label: 'Ajouter utilisateur', icon: 'person_add', route: '/users/new' },
        { label: 'Rôles & Permissions', icon: 'admin_panel_settings', route: '/users/roles' },
        { label: 'Import/Export', icon: 'sync_alt', route: '/users/import-export' }
      ]
    },

    {
      label: 'Sondages',
      icon: 'poll',
      badge: 42,
      expanded: false, // ✅ Fermé par défaut
      subItems: [
        { label: 'Dashboard', icon: 'dashboard', route: '/surveys/dashboard' },
        { label: 'Tous les sondages', icon: 'list', route: '/surveys' },
        { label: 'Créer sondage', icon: 'add_circle', route: '/surveys/new' },
        // { label: 'Analytics', icon: 'analytics', route: '/surveys/analytics' },
        { label: 'Budget & Coûts', icon: 'payments', route: '/surveys/budget' },
        // { label: 'Réponses', icon: 'question_answer', route: '/surveys/all-responses', badge: 127 },
        { label: 'Catégorie des sondages', icon: 'category', route: '/surveys/categories' },
      ],
      requiredPermissions: [{ resource: 'survey', actions: ['read'] }]
    },
// Dans sidebar.component.ts, mettez à jour le menu Paiements :
    {
      label: 'Paiements',
      icon: 'payments',
      badge: 29, // À mettre à jour dynamiquement
      expanded: false,
      subItems: [
        {
          label: 'Dashboard',
          icon: 'dashboard',
          route: '/payments/dashboard'
        },
        {
          label: 'En attente',
          icon: 'schedule',
          route: '/payments/pending',
          badge: 0, // Nombre de paiements en attente
          badgeColor: 'warn' as const
        },
        {
          label: 'Tous les paiements',
          icon: 'list_alt',
          route: '/payments/all'
        },
        {
          label: 'Validation groupée',
          icon: 'done_all',
          route: '/payments/bulk'
        },
        {
          label: 'Vérifier statuts',
          icon: 'sync',
          route: '/payments/check'
        },
        {
          label: 'Rapports',
          icon: 'assessment',
          route: '/payments/reports'
        }
      ],
      requiredPermissions: [{ resource: 'payments', actions: ['read'] }]
    },
    {
      label: 'Social',
      icon: 'forum',
      badge: 0, // À calculer dynamiquement
      expanded: false,
      subItems: [
        {
          label: 'Dashboard',
          icon: 'dashboard',
          route: '/social/dashboard'
        },
        {
          label: 'Commentaires',
          icon: 'comment',
          route: '/social/comments',
          badge: 0, // Commentaires en attente modération
          badgeColor: 'warn'
        }
      ],
      requiredPermissions: [{ resource: 'survey', actions: ['read'] }]
    },

    {
      label: 'Analyses IA',
      icon: 'analytics',
      badge: 10, // À calculer dynamiquement
      expanded: false,
      subItems: [
        {
          label: 'Dashboard',
          icon: 'dashboard',
          route: '/survey-analysis/dashboard'
        },
        {
          label: 'Toutes les analyses',
          icon: 'list_alt',
          route: '/survey-analysis'
        },
        {
          label: 'Générer analyse',
          icon: 'auto_awesome',
          route: '/survey-analysis/generate'
        },
        {
          label: 'Brouillons',
          icon: 'edit_note',
          route: '/survey-analysis/drafts',
          badge: 0, // Nombre de brouillons
          badgeColor: 'warn'
        },
      ],
      requiredPermissions: [{ resource: 'survey_analysis', actions: ['read'] }]
    },

    {
      label: 'Récompenses',
      icon: 'emoji_events',
      badge: 0,
      expanded: false,
      subItems: [
        { label: 'Dashboard', icon: 'dashboard', route: '/rewards/dashboard' },
        { label: 'Badges', icon: 'military_tech', route: '/rewards/badges' },
         { label: 'Créer badge', icon: 'add_circle', route: '/rewards/badges/new' },
        { label: 'Configuration XP', icon: 'settings', route: '/rewards/xp-config' },
        { label: 'Utilisateurs & Badges', icon: 'people', route: '/rewards/users-badges' },
        { label: 'Leaderboard', icon: 'leaderboard', route: '/rewards/leaderboard' },
        { label: 'Transactions XP', icon: 'receipt_long', route: '/rewards/xp-transactions' }
      ],
      requiredPermissions: [{ resource: 'rewards', actions: ['read'] }]
    },

    { divider: true, label: '', icon: '', route: '' },

    {
      label: 'Sécurité',
      icon: 'security',
      badge: 75,
      expanded: false,
      subItems: [
        { label: 'Dashboard', icon: 'dashboard', route: '/security/dashboard' },
        { label: 'Détection Fraude', icon: 'radar', route: '/security/fraud-detection' },
        { label: 'Sessions Actives', icon: 'devices', route: '/security/sessions' },
        { label: 'Événements', icon: 'event_note', route: '/security/events' },
        // { label: 'Règles Anti-fraude', icon: 'rule', route: '/security/rules' },
        { label: 'Comptes Suspects', icon: 'warning', route: '/security/suspicious' },
        { label: 'Logs d\'Audit', icon: 'history', route: '/security/audit-logs' }
      ],
      requiredPermissions: [{ resource: 'security', actions: ['read'] }]
    },

    // Reference data
    {
      label: 'Configuration',
      icon: 'extension',
      expanded: false,
      subItems: [
        { label: 'Dashboard', icon: 'dashboard', route: '/reference-data' },
        { label: 'Liste des pays', icon: 'public', route: '/reference-data/countries' },
        { label: 'Liste des professions', icon: 'work', route: '/reference-data/professions' },
        { label: 'Niveaux d\'éducation ', icon: 'school', route: '/reference-data/education-levels' },
      ]
    },

  ];

  ngOnInit(): void {
    console.log('🚀 SIDEBAR INITIALIZING...');

    this.authService.currentUser$
      .pipe(takeUntil(this.destroy$))
      .subscribe(user => {
        this.currentUserSignal.set(user);
        this.updateVisibleNavItems();
      });

    this.currentUserSignal.set(this.authService.currentUser);
    this.updateVisibleNavItems();

   // this.loadPaymentsPendingCount();
  }

  // Nouvelle méthode
  private loadPaymentsPendingCount(): void {
    // Injectez PaymentsService
    this.paymentsService.getPendingPayments(1, 1)
      .pipe(takeUntil(this.destroy$))
      .subscribe(response => {
        const paymentsMenu = this.navigationItems.find(item => item.label === 'Paiements');
        if (paymentsMenu) {
          paymentsMenu.badge = response.meta?.total || 0;

          const pendingSubItem = paymentsMenu.subItems?.find(sub => sub.label === 'En attente');
          if (pendingSubItem) {
            pendingSubItem.badge = response.meta?.total || 0;
          }

          this.updateVisibleNavItems();
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private updateVisibleNavItems(): void {
    const filteredItems = this.navigationItems.filter(item => {
      if (item.divider) return true;
      return this.hasPermissionForNavItem(item);
    });

    this.visibleNavItems.set(filteredItems);
  }

  // ✅ Nouvelle méthode pour toggle les menus
  toggleMenuItem(item: NavItemWithSubMenu): void {
    item.expanded = !item.expanded;

    // Optionnel: fermer les autres menus
    this.visibleNavItems().forEach(navItem => {
      if (navItem !== item && navItem.subItems) {
        navItem.expanded = false;
      }
    });
  }

  onToggle(): void {
    this.toggleCollapsed.emit();
  }

  showSubMenu(item: NavItemWithSubMenu): void {
    this.activeHoverMenu = item;
  }

  hideSubMenu(): void {
    setTimeout(() => {
      this.activeHoverMenu = null;
    }, 150);
  }

  keepSubMenuOpen(): void {
    // Garde le submenu ouvert quand on survole dessus
  }

  hasPermissionForNavItem(item: NavItemWithSubMenu): boolean {
    if (item.divider) return false;
    if (!item.requiredPermissions || item.requiredPermissions.length === 0) return true;
    if (this.authService.isSuperAdmin()) return true;

    return item.requiredPermissions.every(permission => {
      return permission.actions.some(action =>
        this.authService.hasPermission(permission.resource, action as any)
      );
    });
  }

  getFullName(user: User | null): string {
    return this.authService.getFullName(user || undefined);
  }

  getInitials(user: User | null): string {
    if (!user) return 'AS';
    const firstname = user.firstname?.[0]?.toUpperCase() || '';
    const lastname = user.lastname?.[0]?.toUpperCase() || '';
    return firstname + lastname || 'AS';
  }

  trackNavItem(index: number, item: NavItemWithSubMenu): string {
    return item.route + item.label + (item.subItems?.length || 0);
  }
}
