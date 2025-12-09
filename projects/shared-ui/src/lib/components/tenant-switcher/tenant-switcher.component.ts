// ================================================================
// TENANT SWITCHER COMPONENT - Pour développement/debug
// projects/panel-app/src/app/shared/components/tenant-switcher/tenant-switcher.component.ts
// ================================================================

import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TenantService } from '@services/tenant';
import {environment} from '@env/admin';

interface TenantOption {
  code: string;
  name: string;
  color: string;
}

/**
 * Composant pour changer de tenant pendant le développement
 *
 * À utiliser UNIQUEMENT en mode développement
 * Affiche un sélecteur de tenant dans le coin de l'écran
 *
 * Usage:
 * ```html
 * <app-tenant-switcher *ngIf="isDev" />
 * ```
 */
@Component({
  selector: 'app-tenant-switcher',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatSelectModule,
    MatFormFieldModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule
  ],
  template: `
    @if (isVisible()) {
      <div class="tenant-switcher" [class.expanded]="expanded()">
        <!-- Toggle Button -->
        <button
          mat-mini-fab
          color="primary"
          class="toggle-btn"
          (click)="toggle()"
          [matTooltip]="expanded() ? 'Fermer' : 'Changer de tenant'"
        >
          <mat-icon>{{ expanded() ? 'close' : 'swap_horiz' }}</mat-icon>
        </button>

        <!-- Panel -->
        @if (expanded()) {
          <div class="switcher-panel">
            <div class="panel-header">
              <mat-icon>business</mat-icon>
              <span>Tenant Switcher</span>
            </div>

            <div class="current-tenant">
              <span class="label">Actuel:</span>
              <span
                class="tenant-badge"
                [style.background-color]="getCurrentColor()"
              >
                {{ tenantService.tenantCode() | uppercase }}
              </span>
            </div>

            <mat-form-field appearance="outline" class="tenant-select">
              <mat-label>Changer de tenant</mat-label>
              <mat-select
                [(value)]="selectedTenant"
                (selectionChange)="onTenantChange($event.value)"
              >
                @for (tenant of availableTenants; track tenant.code) {
                  <mat-option [value]="tenant.code">
                    <span
                      class="tenant-dot"
                      [style.background-color]="tenant.color"
                    ></span>
                    {{ tenant.name }}
                  </mat-option>
                }
              </mat-select>
            </mat-form-field>

            <div class="quick-links">
              <button
                mat-stroked-button
                size="small"
                (click)="copyTenantUrl()"
                matTooltip="Copier l'URL avec le tenant"
              >
                <mat-icon>link</mat-icon>
                Copier URL
              </button>
            </div>

            <div class="dev-info">
              <small>Mode: {{ environment.production ? 'PROD' : 'DEV' }}</small>
            </div>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .tenant-switcher {
      position: fixed;
      bottom: 80px; /* Au-dessus de la bottom nav */
      right: 16px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 8px;
    }

    .toggle-btn {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    }

    .switcher-panel {
      background: white;
      border-radius: 12px;
      padding: 16px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
      min-width: 240px;
      animation: slideIn 0.2s ease-out;
    }

    @keyframes slideIn {
      from {
        opacity: 0;
        transform: translateY(10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .panel-header {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 600;
      margin-bottom: 12px;
      color: #333;
    }

    .current-tenant {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 12px;
      padding: 8px;
      background: #f5f5f5;
      border-radius: 8px;
    }

    .current-tenant .label {
      font-size: 12px;
      color: #666;
    }

    .tenant-badge {
      padding: 4px 12px;
      border-radius: 16px;
      font-size: 12px;
      font-weight: 600;
      color: white;
    }

    .tenant-select {
      width: 100%;
    }

    .tenant-dot {
      display: inline-block;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      margin-right: 8px;
    }

    .quick-links {
      display: flex;
      gap: 8px;
      margin-top: 8px;
    }

    .quick-links button {
      flex: 1;
      font-size: 12px;
    }

    .dev-info {
      margin-top: 12px;
      padding-top: 8px;
      border-top: 1px solid #eee;
      text-align: center;
      color: #999;
    }

    /* Mobile */
    @media (max-width: 768px) {
      .tenant-switcher {
        bottom: 100px;
        right: 8px;
      }

      .switcher-panel {
        min-width: 200px;
      }
    }
  `]
})
export class TenantSwitcherComponent {
  protected tenantService = inject(TenantService);
  protected environment = environment;

  // State
  protected expanded = signal(false);
  protected selectedTenant = '';

  // Liste des tenants disponibles (à adapter selon tes données)
  protected availableTenants: TenantOption[] = [
    { code: 'panel', name: 'PANEL Master', color: '#f97316' },
    { code: 'larcher', name: "L'ARCHER", color: '#2E7D32' },
    // Ajouter d'autres tenants ici
  ];

  // Afficher uniquement en mode dev
  protected isVisible = signal(true);

  toggle(): void {
    this.expanded.update(v => !v);
    if (this.expanded()) {
      this.selectedTenant = this.tenantService.tenantCode();
    }
  }

  getCurrentColor(): string {
    const current = this.availableTenants.find(
      t => t.code === this.tenantService.tenantCode()
    );
    return current?.color ?? '#666';
  }

  onTenantChange(code: string): void {
    if (code && code !== this.tenantService.tenantCode()) {
      // Recharger la page avec le nouveau tenant en query param
      const url = new URL(window.location.href);
      url.searchParams.set('tenant', code);
      window.location.href = url.toString();
    }
  }

  copyTenantUrl(): void {
    const url = new URL(window.location.href);
    url.searchParams.set('tenant', this.tenantService.tenantCode());

    navigator.clipboard.writeText(url.toString()).then(() => {
      console.log('✅ URL copiée:', url.toString());
      // Tu peux ajouter un snackbar ici
    });
  }
}
