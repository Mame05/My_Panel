// components/points-bar/points-bar.component.ts
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'panel-points-bar',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="points-bar">
      <div class="points-item">
        <mat-icon>paid</mat-icon>
        <span>{{ user?.available_points || 0 }} points</span>
      </div>

      <div class="xp-progress">
        <div class="xp-info">
          <span>Niveau {{ user?.level || 1 }}</span>
          <span>{{ user?.xp || 0 }}/{{ user?.next_level_xp || 100 }} XP</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" [style.width.%]="getProgress()"></div>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./points-bar.component.scss']
})
export class PointsBarComponent {
  @Input() user: any;

  getProgress(): number {
    if (!this.user) return 0;
    const current = this.user.xp || 0;
    const next = this.user.next_level_xp || 100;
    return Math.min((current / next) * 100, 100);
  }
}
