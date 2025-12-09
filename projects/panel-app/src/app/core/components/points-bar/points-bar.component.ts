// ================================================================
// POINTS BAR - AVEC TENANT SERVICE
// projects/panel-app/src/app/core/components/points-bar/points-bar.component.ts
// ================================================================
// ✅ MODIF: Utilise TenantService pour XP/Level/Points au lieu de user
// ================================================================

import { Component, Input, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { TenantService } from '@services/tenant/tenant.service';

@Component({
  selector: 'panel-points-bar',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="points-bar">
      <div class="points-item">
        <mat-icon>paid</mat-icon>
        <!-- ✅ MODIFIÉ: Utilise tenantAvailablePoints() -->
        <span>{{ formatPoints(tenantAvailablePoints()) }} points</span>
      </div>

      <div class="xp-progress">
        <div class="xp-info">
          <!-- ✅ MODIFIÉ: Utilise tenantLevel() et tenantXp() -->
          <span>Niveau {{ tenantLevel() }}</span>
          <span>{{ tenantXp() }}/{{ tenantNextLevelXp() }} XP</span>
        </div>
        <div class="progress-bar">
          <!-- ✅ MODIFIÉ: Utilise tenantXpProgress() -->
          <div class="progress-fill" [style.width.%]="tenantXpProgress()"></div>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./points-bar.component.scss']
})
export class PointsBarComponent {
  @Input() user: any; // Gardé pour compatibilité mais non utilisé pour XP/Level/Points

  // Injection du TenantService
  private tenantService = inject(TenantService);

  // ================================================================
  // COMPUTED - XP/LEVEL/POINTS DU TENANT
  // ================================================================

  /** Points disponibles du tenant */
  tenantAvailablePoints = computed(() => this.tenantService.availablePoints());

  /** Niveau du tenant */
  tenantLevel = computed(() => this.tenantService.level());

  /** XP du tenant */
  tenantXp = computed(() => this.tenantService.xp());

  /** XP requis pour le prochain niveau */
  tenantNextLevelXp = computed(() => this.tenantLevel() * 100); // 100 XP par niveau

  /** Progression XP vers prochain niveau (%) */
  tenantXpProgress = computed(() => this.tenantService.xpProgress());

  // ================================================================
  // MÉTHODES
  // ================================================================

  /**
   * Formater les points avec séparateur
   */
  formatPoints(points: number): string {
    return new Intl.NumberFormat('fr-FR').format(points);
  }
}
