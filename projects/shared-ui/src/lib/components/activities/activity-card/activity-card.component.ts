// src/app/features/activities/components/activity-card/activity-card.component.ts
// ================================================================
// ACTIVITY CARD - Composant réutilisable
// ✅ CORRIGÉ: Couleurs dynamiques basées sur le thème tenant
// ================================================================

import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatRippleModule } from '@angular/material/core';
import { MatTooltipModule } from '@angular/material/tooltip';

import { Activity, ActivityType } from '@services/activities/models/activity.models';
import { ActivityService } from '@services/activities/activity.service';

@Component({
  selector: 'app-activity-card',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatRippleModule,
    MatTooltipModule,
  ],
  template: `
    <mat-card
      class="activity-card"
      [class.completed]="isCompleted"
      [class.quiz]="activity.type === 'quiz'"
      [class.vote]="activity.type === 'vote'"
      [class.debate]="activity.type === 'debate'"
      matRipple
      (click)="onCardClick()">

      <!-- Image de couverture -->
      <div class="card-image" *ngIf="activity.coverImage?.url">
        <img [src]="activity.coverImage?.url" [alt]="activity.title" />
        <div class="type-badge" [class]="'type-' + activity.type">
          <mat-icon>{{ activityService.getTypeIcon(activity.type) }}</mat-icon>
          <span>{{ activityService.getTypeLabel(activity.type) }}</span>
        </div>
        <div class="completed-badge" *ngIf="isCompleted">
          <mat-icon>check_circle</mat-icon>
          <span>Terminé</span>
        </div>
      </div>

      <!-- Placeholder si pas d'image -->
      <div class="card-image placeholder" *ngIf="!activity.coverImage?.url"
           [class]="'type-bg-' + activity.type">
        <mat-icon [class]="'type-icon-' + activity.type">
          {{ activityService.getTypeIcon(activity.type) }}
        </mat-icon>
        <div class="type-badge" [class]="'type-' + activity.type">
          <mat-icon>{{ activityService.getTypeIcon(activity.type) }}</mat-icon>
          <span>{{ activityService.getTypeLabel(activity.type) }}</span>
        </div>
        <div class="completed-badge" *ngIf="isCompleted">
          <mat-icon>check_circle</mat-icon>
          <span>Terminé</span>
        </div>
      </div>

      <mat-card-content>
        <!-- Titre -->
        <h3 class="card-title">{{ activity.title }}</h3>

        <!-- Description -->
        <p class="card-description" *ngIf="activity.description">
          {{ activity.description | slice:0:100 }}{{ activity.description.length > 100 ? '...' : '' }}
        </p>

        <!-- Infos -->
        <div class="card-info">
          <!-- Récompenses -->
          <div class="rewards">
            <span class="reward points" matTooltip="Points à gagner">
              <mat-icon>monetization_on</mat-icon>
              {{ activity.points }} pts
            </span>
            <span class="reward xp" matTooltip="XP à gagner">
              <mat-icon>trending_up</mat-icon>
              {{ activity.xp }} XP
            </span>
          </div>

          <!-- Méta -->
          <div class="meta">
            <span class="time" matTooltip="Durée estimée">
              <mat-icon>schedule</mat-icon>
              {{ activityService.getEstimatedTime(activity) }}
            </span>
            <span class="participants" *ngIf="activity.currentParticipants > 0" matTooltip="Participants">
              <mat-icon>people</mat-icon>
              {{ activity.currentParticipants }}
            </span>
          </div>
        </div>

        <!-- Infos Quiz -->
        <div class="activity-meta" *ngIf="activity.type === 'quiz' && activity.content?.questions">
          <mat-icon>help_outline</mat-icon>
          <span>{{ activity.content.questions?.length }} questions</span>
        </div>

        <!-- Infos Vote -->
        <div class="activity-meta" *ngIf="activity.type === 'vote' && activity.content?.options">
          <mat-icon>ballot</mat-icon>
          <span>{{ activity?.content?.options?.length }} options</span>
        </div>

        <!-- Infos Débat -->
        <div class="activity-meta" *ngIf="activity.type === 'debate' && activity.content?.positions">
          <mat-icon>record_voice_over</mat-icon>
          <span>{{ activity?.content?.positions?.length }} positions</span>
        </div>
      </mat-card-content>

      <mat-card-actions>
        <button mat-flat-button class="play-btn" [class.completed]="isCompleted">
          <mat-icon>{{ isCompleted ? 'visibility' : 'play_arrow' }}</mat-icon>
          {{ isCompleted ? 'Voir résultat' : getActionLabel() }}
        </button>
      </mat-card-actions>
    </mat-card>
  `,
  styles: [`
    .activity-card {
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;
      border-radius: 16px;
      overflow: hidden;
      height: 100%;
      display: flex;
      flex-direction: column;
      /* ✅ Bordure tenant-aware */
      border-top: 3px solid var(--primary-color, #f97316);

      &:hover {
        transform: translateY(-4px);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
      }

      &.completed {
        opacity: 0.85;

        .card-image::after {
          content: '';
          position: absolute;
          inset: 0;
          background: rgba(76, 175, 80, 0.1);
        }
      }
    }

    .card-image {
      position: relative;
      height: 140px;
      overflow: hidden;
      background: #f5f5f5;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform 0.3s;
      }

      &.placeholder {
        display: flex;
        align-items: center;
        justify-content: center;
        /* ✅ Background tenant-aware */
        background: rgba(var(--primary-rgb, 249, 115, 22), 0.1);

        > mat-icon {
          font-size: 48px;
          width: 48px;
          height: 48px;
          opacity: 0.5;
          color: var(--primary-color, #f97316);
        }
      }

      /* Backgrounds par type - utilise primary si pas de couleur spécifique */
      &.type-bg-quiz { background: rgba(156, 39, 176, 0.1); }
      &.type-bg-vote { background: rgba(33, 150, 243, 0.1); }
      &.type-bg-debate { background: rgba(255, 152, 0, 0.1); }

      .type-badge {
        position: absolute;
        top: 12px;
        left: 12px;
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 4px 10px;
        border-radius: 20px;
        color: white;
        font-size: 12px;
        font-weight: 500;
        /* ✅ Couleur tenant par défaut */
        background-color: var(--primary-color, #f97316);

        mat-icon {
          font-size: 16px;
          width: 16px;
          height: 16px;
        }

        /* Couleurs spécifiques par type */
        &.type-quiz { background-color: #9c27b0; }
        &.type-vote { background-color: #2196f3; }
        &.type-debate { background-color: #ff9800; }
      }

      .completed-badge {
        position: absolute;
        top: 12px;
        right: 12px;
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 4px 10px;
        border-radius: 20px;
        background: #4caf50;
        color: white;
        font-size: 12px;
        font-weight: 500;

        mat-icon {
          font-size: 16px;
          width: 16px;
          height: 16px;
        }
      }
    }

    /* Icônes par type */
    .type-icon-quiz { color: #9c27b0 !important; }
    .type-icon-vote { color: #2196f3 !important; }
    .type-icon-debate { color: #ff9800 !important; }

    .activity-card:hover .card-image img {
      transform: scale(1.05);
    }

    mat-card-content {
      flex: 1;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .card-title {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      line-height: 1.3;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      color: var(--text-primary, #1a1a1a);
    }

    .card-description {
      margin: 0;
      font-size: 13px;
      color: var(--text-secondary, #666);
      line-height: 1.4;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .card-info {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: auto;
      padding-top: 8px;
    }

    .rewards {
      display: flex;
      gap: 12px;
    }

    .reward {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 13px;
      font-weight: 500;

      mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
      }

      /* ✅ Couleurs tenant-aware */
      &.points {
        color: var(--primary-color, #f57c00);
      }

      &.xp {
        color: var(--primary-dark, #7b1fa2);
      }
    }

    .meta {
      display: flex;
      gap: 8px;

      span {
        display: flex;
        align-items: center;
        gap: 2px;
        font-size: 12px;
        color: var(--text-secondary, #666);

        mat-icon {
          font-size: 14px;
          width: 14px;
          height: 14px;
        }
      }
    }

    .activity-meta {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--text-secondary, #666);
      padding: 6px 0;
      border-top: 1px solid #eee;

      mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
        opacity: 0.7;
      }
    }

    mat-card-actions {
      padding: 12px 16px 16px;
      margin: 0;

      .play-btn {
        width: 100%;
        border-radius: 8px;
        /* ✅ Couleur tenant dynamique */
        background-color: var(--primary-color, #f97316) !important;
        color: white !important;

        &:hover {
          background-color: var(--primary-hover, var(--primary-600, #ea580c)) !important;
        }

        &.completed {
          background-color: var(--success-color, #4caf50) !important;
        }

        mat-icon {
          margin-right: 4px;
        }
      }
    }
  `],
})
export class ActivityCardComponent {
  @Input({ required: true }) activity!: Activity;
  @Input() isCompleted = false;
  @Output() cardClick = new EventEmitter<Activity>();

  activityService = inject(ActivityService);

  onCardClick(): void {
    this.cardClick.emit(this.activity);
  }

  getActionLabel(): string {
    switch (this.activity.type) {
      case ActivityType.QUIZ:
        return 'Jouer';
      case ActivityType.VOTE:
        return 'Voter';
      case ActivityType.DEBATE:
        return 'Participer';
      default:
        return 'Commencer';
    }
  }
}
