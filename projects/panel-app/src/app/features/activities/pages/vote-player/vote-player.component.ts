// src/app/features/activities/pages/vote-player/vote-player.component.ts
// ================================================================
// VOTE PLAYER - Interface de vote
// ================================================================

import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';

import {ActivityService} from '@services/activities/activity.service';
import {
  OptionDistribution,
  ParticipateActivityDto,
  ParticipateResponse
} from '@services/activities/models/activity.models';

@Component({
  selector: 'app-vote-player',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatCardModule,
  ],
  template: `
    <div class="vote-player">
      @if (activityService.loading()) {
        <div class="loading-state">
          <mat-spinner diameter="48"></mat-spinner>
          <p>Chargement...</p>
        </div>
      } @else if (!activity()) {
        <div class="error-state">
          <mat-icon>error_outline</mat-icon>
          <h2>Vote non trouvé</h2>
          <button mat-flat-button color="primary" (click)="goBack()">
            <mat-icon>arrow_back</mat-icon>
            Retour
          </button>
        </div>
      } @else if (!hasVoted()) {
        <!-- Vote Screen -->
        <div class="vote-screen">
          <!-- Header -->
          <header class="vote-header">
            <button mat-icon-button (click)="goBack()">
              <mat-icon>arrow_back</mat-icon>
            </button>
            <span class="header-title">Vote</span>
            <div class="spacer"></div>
          </header>

          <!-- Cover -->
          <div class="vote-cover" *ngIf="activity()?.coverImage?.url"
               [style.backgroundImage]="'url(' + activity()?.coverImage?.url + ')'">
          </div>

          <!-- Content -->
          <div class="vote-content">
            <h1>{{ activity()?.title }}</h1>
            <p class="description" *ngIf="activity()?.description">
              {{ activity()?.description }}
            </p>

            <!-- Rewards -->
            <div class="rewards-info">
              <span class="reward">
                <mat-icon>monetization_on</mat-icon>
                {{ activity()?.points }} pts
              </span>
              <span class="reward">
                <mat-icon>trending_up</mat-icon>
                {{ activity()?.xp }} XP
              </span>
            </div>

            <!-- Options -->
            <div class="options-list">
              @for (option of options(); track $index; let i = $index) {
                <button
                  class="option-btn"
                  [class.selected]="selectedIndex() === i"
                  (click)="selectOption(i)">
                  @if (option.imageUrl) {
                    <img [src]="option.imageUrl" [alt]="option.text" class="option-image" />
                  }
                  <span class="option-text">{{ option.text }}</span>
                  @if (selectedIndex() === i) {
                    <mat-icon class="check-icon">check_circle</mat-icon>
                  }
                </button>
              }
            </div>

            <!-- Submit -->
            <button
              mat-flat-button
              color="primary"
              class="submit-btn"
              [disabled]="selectedIndex() === null || activityService.submitting()"
              (click)="submitVote()">
              @if (activityService.submitting()) {
                <mat-spinner diameter="20"></mat-spinner>
              } @else {
                <mat-icon>how_to_vote</mat-icon>
                Voter
              }
            </button>
          </div>
        </div>
      } @else {
        <!-- Results Screen -->
        <div class="results-screen">
          <header class="results-header">
            <button mat-icon-button (click)="goBack()">
              <mat-icon>arrow_back</mat-icon>
            </button>
            <span class="header-title">Résultats</span>
            <div class="spacer"></div>
          </header>

          <div class="results-content">
            <div class="success-icon">
              <mat-icon>check_circle</mat-icon>
            </div>

            <h2>Vote enregistré !</h2>

            <!-- Rewards earned -->
            @if (result()) {
              <div class="rewards-card">
                <div class="reward-item">
                  <mat-icon>monetization_on</mat-icon>
                  <span class="value">+{{ result()!.rewards.points }}</span>
                  <span class="label">Points</span>
                </div>
                <div class="reward-item">
                  <mat-icon>trending_up</mat-icon>
                  <span class="value">+{{ result()!.rewards.xp }}</span>
                  <span class="label">XP</span>
                </div>
              </div>
            }

            <!-- Results Distribution -->
            <h3>Répartition des votes</h3>
            <div class="results-distribution">
              @for (dist of voteDistribution(); track dist.index) {
                <div class="result-bar" [class.selected]="dist.index === selectedIndex()">
                  <div class="bar-header">
                    <span class="option-name">{{ dist.text }}</span>
                    <span class="percentage">{{ dist.percentage }}%</span>
                  </div>
                  <div class="bar-container">
                    <div class="bar-fill" [style.width.%]="dist.percentage"></div>
                  </div>
                  <span class="vote-count">{{ dist.count }} votes</span>
                </div>
              }
            </div>

            <!-- Actions -->
            <div class="result-actions">
              <button mat-flat-button color="primary" (click)="goToActivities()">
                <mat-icon>grid_view</mat-icon>
                Autres activités
              </button>
              <button mat-stroked-button (click)="shareResult()">
                <mat-icon>share</mat-icon>
                Partager
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .vote-player {
      min-height: 100vh;
      background: #f5f5f5;
    }

    .loading-state, .error-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      color: var(--text-secondary);
      text-align: center;
      padding: 24px;

      mat-icon {
        font-size: 64px;
        width: 64px;
        height: 64px;
        margin-bottom: 16px;
        opacity: 0.5;
      }
    }

    .vote-header, .results-header {
      display: flex;
      align-items: center;
      padding: 8px 16px;
      background: white;
      position: sticky;
      top: 0;
      z-index: 10;

      .header-title {
        font-weight: 600;
        margin-left: 8px;
      }

      .spacer {
        flex: 1;
      }
    }

    .vote-cover {
      height: 180px;
      background-size: cover;
      background-position: center;
    }

    .vote-content, .results-content {
      padding: 24px;
      max-width: 500px;
      margin: 0 auto;
    }

    .vote-content {
      h1 {
        margin: 0 0 8px;
        font-size: 22px;
        font-weight: 700;
        color: var(--text-primary);
      }

      .description {
        margin: 0 0 16px;
        color: var(--text-secondary);
        line-height: 1.5;
      }
    }

    .rewards-info {
      display: flex;
      gap: 16px;
      margin-bottom: 24px;

      .reward {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 6px 12px;
        background: #fff3e0;
        border-radius: 20px;
        font-size: 13px;
        font-weight: 500;
        color: #f57c00;

        mat-icon {
          font-size: 16px;
          width: 16px;
          height: 16px;
        }

        &:last-child {
          background: #f3e5f5;
          color: #7b1fa2;
        }
      }
    }

    .options-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 24px;
    }

    .option-btn {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 16px;
      border: 2px solid #e0e0e0;
      border-radius: 12px;
      background: white;
      text-align: left;
      font-size: 16px;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        border-color: #2196f3;
        background: #e3f2fd;
      }

      &.selected {
        border-color: #2196f3;
        background: #2196f3;
        color: white;
      }

      .option-image {
        width: 48px;
        height: 48px;
        border-radius: 8px;
        object-fit: cover;
      }

      .option-text {
        flex: 1;
        font-weight: 500;
      }

      .check-icon {
        color: white;
      }
    }

    .submit-btn {
      width: 100%;
      padding: 14px;
      border-radius: 30px;
      font-size: 16px;

      mat-spinner {
        margin-right: 8px;
      }
    }

    /* Results */
    .results-content {
      text-align: center;
    }

    .success-icon {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      background: #e8f5e9;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 16px;

      mat-icon {
        font-size: 48px;
        width: 48px;
        height: 48px;
        color: #4caf50;
      }
    }

    .results-content h2 {
      margin: 0 0 20px;
      font-size: 24px;
      color: var(--text-primary);
    }

    .rewards-card {
      display: flex;
      justify-content: center;
      gap: 32px;
      padding: 20px;
      background: white;
      border-radius: 12px;
      margin-bottom: 24px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);

      .reward-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;

        mat-icon {
          font-size: 28px;
          width: 28px;
          height: 28px;
          color: #f57c00;

          &:last-of-type {
            color: #7b1fa2;
          }
        }

        .value {
          font-size: 24px;
          font-weight: 700;
          color: var(--text-primary);
        }

        .label {
          font-size: 12px;
          color: var(--text-secondary);
        }
      }
    }

    .results-content h3 {
      margin: 0 0 16px;
      font-size: 16px;
      font-weight: 600;
      color: var(--text-primary);
      text-align: left;
    }

    .results-distribution {
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-bottom: 32px;
      text-align: left;
    }

    .result-bar {
      .bar-header {
        display: flex;
        justify-content: space-between;
        margin-bottom: 6px;

        .option-name {
          font-weight: 500;
          color: var(--text-primary);
        }

        .percentage {
          font-weight: 700;
          color: #2196f3;
        }
      }

      .bar-container {
        height: 8px;
        background: #e0e0e0;
        border-radius: 4px;
        overflow: hidden;

        .bar-fill {
          height: 100%;
          background: #2196f3;
          border-radius: 4px;
          transition: width 0.5s ease-out;
        }
      }

      .vote-count {
        font-size: 12px;
        color: var(--text-secondary);
      }

      &.selected {
        .bar-fill {
          background: linear-gradient(90deg, #2196f3, #21cbf3);
        }
      }
    }

    .result-actions {
      display: flex;
      flex-direction: column;
      gap: 12px;

      button {
        width: 100%;
        padding: 12px;
        border-radius: 30px;
      }
    }
  `],
})
export class VotePlayerComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  activityService = inject(ActivityService);

  // State
  activity = computed(() => this.activityService.currentActivity());
  options = computed(() => this.activity()?.content?.options || []);

  selectedIndex = signal<number | null>(null);
  hasVoted = signal(false);
  result = signal<ParticipateResponse | null>(null);
  voteDistribution = signal<OptionDistribution[]>([]);

  ngOnInit(): void {
    const activityId = Number(this.route.snapshot.paramMap.get('id'));

    if (!this.activity()) {
      this.activityService.getActivityById(activityId).subscribe();
    }

    // Vérifier si déjà voté
    this.activityService.checkParticipation(activityId).subscribe(response => {
      if (response.hasParticipated) {
        this.hasVoted.set(true);
        // Charger les stats
        this.loadStats(activityId);
      }
    });
  }

  loadStats(activityId: number): void {
    this.activityService.getActivityStats(activityId).subscribe(response => {
      if (response.data?.optionDistribution) {
        this.voteDistribution.set(response.data.optionDistribution);
      }
    });
  }

  selectOption(index: number): void {
    this.selectedIndex.set(index);
  }

  submitVote(): void {
    if (this.selectedIndex() === null) return;

    const dto: ParticipateActivityDto = {
      voteSubmission: {
        selectedOptionIndex: this.selectedIndex()!,
      },
    };

    this.activityService.participate(this.activity()!.id, dto).subscribe({
      next: (response) => {
        this.result.set(response);
        this.hasVoted.set(true);
        // Charger les stats après vote
        this.loadStats(this.activity()!.id);
      },
      error: (error) => {
        console.error('Error submitting vote:', error);
      },
    });
  }

  goBack(): void {
    this.activityService.resetCurrentActivity();
    this.router.navigate(['/activities']);
  }

  goToActivities(): void {
    this.activityService.resetCurrentActivity();
    this.router.navigate(['/activities']);
  }

  shareResult(): void {
    const text = `J'ai voté dans "${this.activity()?.title}" ! 🗳️`;

    if (navigator.share) {
      navigator.share({ text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
    }
  }
}
