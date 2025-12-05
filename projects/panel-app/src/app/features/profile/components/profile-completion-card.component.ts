// ============================================
// PROFILE COMPLETION CARD COMPONENT
// projects/panel-app/src/app/features/profile/components/profile-completion-card.component.ts
// ============================================

import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { User } from '@services/auth/auth.service';

interface ProfileItem {
  key: string;
  label: string;
  completed: boolean;
  icon: string;
  action?: string;
}

@Component({
  selector: 'panel-profile-completion-card',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressBarModule,
    MatTooltipModule
  ],
  template: `
    <mat-card class="completion-card" [class.complete]="percentage === 100">
      <!-- Header -->
      <div class="card-header">
        <div class="header-left">
          <mat-icon class="header-icon">assignment_turned_in</mat-icon>
          <div class="header-text">
            <h3>Complétion du profil</h3>
            <p>{{ completed }}/{{ total }} éléments</p>
          </div>
        </div>
        <div class="percentage-badge" [class.complete]="percentage === 100">
          {{ percentage }}%
        </div>
      </div>

      <!-- Progress bar -->
      <mat-progress-bar
        mode="determinate"
        [value]="percentage"
        [color]="percentage === 100 ? 'accent' : 'primary'">
      </mat-progress-bar>

      <!-- Items list -->
      <div class="items-grid">
        @for (item of items; track item.key) {
          <div class="item"
               [class.completed]="item.completed"
               [class.missing]="!item.completed"
               (click)="!item.completed && onItemClick.emit(item.action || item.key)">
            <mat-icon class="item-icon">
              {{ item.completed ? 'check_circle' : item.icon }}
            </mat-icon>
            <span class="item-label">{{ item.label }}</span>
            @if (!item.completed) {
              <mat-icon class="action-icon">chevron_right</mat-icon>
            }
          </div>
        }
      </div>

      <!-- Message d'encouragement -->
      @if (percentage < 100) {
        <div class="encouragement">
          <mat-icon>lightbulb</mat-icon>
          <span>
            @if (percentage < 50) {
              Complétez votre profil pour accéder à plus de sondages !
            } @else if (percentage < 80) {
              Encore quelques étapes pour un profil complet !
            } @else {
              Presque terminé ! Plus que {{ total - completed }} élément(s).
            }
          </span>
        </div>
      } @else {
        <div class="success-message">
          <mat-icon>celebration</mat-icon>
          <span>Félicitations ! Votre profil est complet 🎉</span>
        </div>
      }
    </mat-card>
  `,
  styles: [`
    :host {
      display: block;
      --primary: #f97316;
      --success: #10b981;
      --warning: #f59e0b;
      --text: #1e293b;
      --text-light: #64748b;
      --border: #e2e8f0;
      --bg-light: #f8fafc;
    }

    .completion-card {
      padding: 16px;
      border-radius: 16px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.08);

      &.complete {
        border: 2px solid var(--success);
        background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
      }
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;

      .header-left {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .header-icon {
        font-size: 28px;
        width: 28px;
        height: 28px;
        color: var(--primary);
      }

      .header-text {
        h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: var(--text);
        }

        p {
          margin: 2px 0 0 0;
          font-size: 12px;
          color: var(--text-light);
        }
      }

      .percentage-badge {
        background: var(--primary);
        color: white;
        padding: 6px 12px;
        border-radius: 20px;
        font-size: 14px;
        font-weight: 700;

        &.complete {
          background: var(--success);
        }
      }
    }

    mat-progress-bar {
      height: 6px;
      border-radius: 3px;
      margin-bottom: 16px;
    }

    .items-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      gap: 8px;
      margin-bottom: 12px;
    }

    .item {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 10px;
      border-radius: 8px;
      font-size: 12px;
      transition: all 0.2s;

      .item-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
      }

      .item-label {
        flex: 1;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .action-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
        opacity: 0;
        transition: opacity 0.2s;
      }

      &.completed {
        background: rgba(16, 185, 129, 0.1);
        color: var(--success);

        .item-icon {
          color: var(--success);
        }
      }

      &.missing {
        background: var(--bg-light);
        color: var(--text-light);
        cursor: pointer;
        border: 1px dashed var(--border);

        &:hover {
          background: rgba(249, 115, 22, 0.1);
          border-color: var(--primary);
          color: var(--primary);

          .action-icon {
            opacity: 1;
            color: var(--primary);
          }
        }
      }
    }

    .encouragement {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      background: rgba(249, 115, 22, 0.1);
      border-radius: 8px;
      font-size: 12px;
      color: var(--primary);

      mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
    }

    .success-message {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 10px 12px;
      background: rgba(16, 185, 129, 0.1);
      border-radius: 8px;
      font-size: 13px;
      font-weight: 500;
      color: var(--success);

      mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
      }
    }

    @media (max-width: 400px) {
      .items-grid {
        grid-template-columns: 1fr 1fr;
      }

      .item {
        padding: 6px 8px;
        font-size: 11px;
      }
    }
  `]
})
export class ProfileCompletionCardComponent implements OnChanges {
  @Input() user: User | null = null;
  @Output() onItemClick = new EventEmitter<string>();

  items: ProfileItem[] = [];
  percentage = 0;
  completed = 0;
  total = 9;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['user'] && this.user) {
      this.calculateCompletion();
    }
  }

  private calculateCompletion(): void {
    if (!this.user) return;

    this.items = [
      {
        key: 'email_verified',
        label: 'Email vérifié',
        completed: !!this.user.email_verified,
        icon: 'email',
        action: 'verify-email'
      },
      {
        key: 'phone_verified',
        label: 'Téléphone vérifié',
        completed: !!this.user.phone_verified,
        icon: 'phone',
        action: 'verify-phone'
      },
      {
        key: 'gender',
        label: 'Genre',
        completed: !!this.user.gender,
        icon: 'wc',
        action: 'edit-profile'
      },
      {
        key: 'birth_date',
        label: 'Date de naissance',
        completed: !!this.user.birth_date,
        icon: 'cake',
        action: 'edit-profile'
      },
      {
        key: 'avatar_url',
        label: 'Photo de profil',
        completed: !!this.user.avatar_url,
        icon: 'photo_camera',
        action: 'upload-avatar'
      },
      {
        key: 'country_id',
        label: 'Pays',
        completed: !!this.user.country_id,
        icon: 'public',
        action: 'edit-profile'
      },
      {
        key: 'city_id',
        label: 'Ville',
        completed: !!this.user.city_id,
        icon: 'location_city',
        action: 'edit-profile'
      },
      {
        key: 'profession_id',
        label: 'Profession',
        completed: !!this.user.profession_id,
        icon: 'work',
        action: 'edit-profile'
      },
      {
        key: 'education_level_id',
        label: 'Niveau d\'éducation',
        completed: !!this.user.education_level_id,
        icon: 'school',
        action: 'edit-profile'
      }
    ];

    this.total = this.items.length;
    this.completed = this.items.filter(item => item.completed).length;
    this.percentage = Math.round((this.completed / this.total) * 100);
  }
}
