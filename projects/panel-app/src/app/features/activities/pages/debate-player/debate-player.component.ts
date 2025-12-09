// src/app/features/activities/pages/debate-player/debate-player.component.ts
// ================================================================
// DEBATE PLAYER - Interface de débat
// ================================================================

import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';


import {ActivityService} from '@services/activities/activity.service';
import {
  OptionDistribution,
  ParticipateActivityDto,
  ParticipateResponse
} from '@services/activities/models/activity.models';

@Component({
  selector: 'app-debate-player',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `
    <div class="debate-player">
      @if (activityService.loading()) {
        <div class="loading-state">
          <mat-spinner diameter="48"></mat-spinner>
          <p>Chargement...</p>
        </div>
      } @else if (!activity()) {
        <div class="error-state">
          <mat-icon>error_outline</mat-icon>
          <h2>Débat non trouvé</h2>
          <button mat-flat-button color="primary" (click)="goBack()">
            <mat-icon>arrow_back</mat-icon>
            Retour
          </button>
        </div>
      } @else if (!hasParticipated()) {
        <!-- Debate Screen -->
        <div class="debate-screen">
          <!-- Header -->
          <header class="debate-header">
            <button mat-icon-button (click)="goBack()">
              <mat-icon>arrow_back</mat-icon>
            </button>
            <span class="header-title">Débat</span>
            <div class="spacer"></div>
          </header>

          <div class="debate-content">
            <!-- Topic -->
            <div class="topic-card">
              <mat-icon class="topic-icon">forum</mat-icon>
              <h1>{{ activity()?.content?.topic || activity()?.title }}</h1>
              <p *ngIf="activity()?.description">{{ activity()?.description }}</p>
            </div>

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

            <!-- Positions -->
            <h3>Choisissez votre position</h3>
            <div class="positions-list">
              @for (position of positions(); track $index; let i = $index) {
                <button
                  class="position-btn"
                  [class.selected]="selectedPositionIndex() === i"
                  [class.for]="i === 0"
                  [class.against]="i === 1"
                  [class.neutral]="i >= 2"
                  (click)="selectPosition(i)">
                  <mat-icon>{{ getPositionIcon(i) }}</mat-icon>
                  <span>{{ position.text }}</span>
                  @if (selectedPositionIndex() === i) {
                    <mat-icon class="check">check</mat-icon>
                  }
                </button>
              }
            </div>

            <!-- Argument (optional) -->
            <div class="argument-section" *ngIf="selectedPositionIndex() !== null">
              <h4>Votre argument (optionnel)</h4>
              <mat-form-field appearance="outline" class="argument-field">
                <textarea
                  matInput
                  [(ngModel)]="argument"
                  placeholder="Expliquez votre point de vue..."
                  rows="4"
                  maxlength="500">
                </textarea>
                <mat-hint align="end">{{ argument().length }} / 500</mat-hint>
              </mat-form-field>
            </div>

            <!-- Submit -->
            <button
              mat-flat-button
              color="primary"
              class="submit-btn"
              [disabled]="selectedPositionIndex() === null || activityService.submitting()"
              (click)="submitDebate()">
              @if (activityService.submitting()) {
                <mat-spinner diameter="20"></mat-spinner>
              } @else {
                <mat-icon>send</mat-icon>
                Soumettre mon avis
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
            <span class="header-title">Résultats du débat</span>
            <div class="spacer"></div>
          </header>

          <div class="results-content">
            <!-- Success -->
            <div class="success-section">
              <mat-icon>check_circle</mat-icon>
              <h2>Avis enregistré !</h2>
            </div>

            <!-- Rewards -->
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

            <!-- Distribution -->
            <h3>Répartition des opinions</h3>
            <div class="positions-distribution">
              @for (dist of positionDistribution(); track dist.index) {
                <div class="position-result"
                     [class.for]="dist.index === 0"
                     [class.against]="dist.index === 1"
                     [class.neutral]="dist.index >= 2"
                     [class.selected]="dist.index === selectedPositionIndex()">
                  <div class="position-header">
                    <mat-icon>{{ getPositionIcon(dist.index) }}</mat-icon>
                    <span class="position-name">{{ dist.text }}</span>
                    <span class="percentage">{{ dist.percentage }}%</span>
                  </div>
                  <div class="bar-container">
                    <div class="bar-fill" [style.width.%]="dist.percentage"></div>
                  </div>
                  <span class="count">{{ dist.count }} participants</span>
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
    .debate-player {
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

    .debate-header, .results-header {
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

    .debate-content, .results-content {
      padding: 24px;
      max-width: 500px;
      margin: 0 auto;
    }

    .topic-card {
      background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%);
      border-radius: 16px;
      padding: 24px;
      color: white;
      text-align: center;
      margin-bottom: 20px;

      .topic-icon {
        font-size: 48px;
        width: 48px;
        height: 48px;
        margin-bottom: 12px;
        opacity: 0.9;
      }

      h1 {
        margin: 0 0 8px;
        font-size: 20px;
        font-weight: 700;
        line-height: 1.4;
      }

      p {
        margin: 0;
        opacity: 0.9;
        font-size: 14px;
      }
    }

    .rewards-info {
      display: flex;
      justify-content: center;
      gap: 16px;
      margin-bottom: 24px;

      .reward {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 6px 12px;
        background: white;
        border-radius: 20px;
        font-size: 13px;
        font-weight: 500;
        color: #f57c00;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);

        mat-icon {
          font-size: 16px;
          width: 16px;
          height: 16px;
        }

        &:last-child {
          color: #7b1fa2;
        }
      }
    }

    h3, h4 {
      margin: 0 0 12px;
      font-size: 16px;
      font-weight: 600;
      color: var(--text-primary);
    }

    .positions-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 24px;
    }

    .position-btn {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 16px 20px;
      border: 2px solid #e0e0e0;
      border-radius: 12px;
      background: white;
      font-size: 16px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;

      mat-icon:first-child {
        font-size: 24px;
        width: 24px;
        height: 24px;
      }

      span {
        flex: 1;
        text-align: left;
      }

      .check {
        color: white;
      }

      &.for {
        &:hover, &.selected {
          border-color: #4caf50;
          background: #e8f5e9;
          color: #2e7d32;
        }
        &.selected {
          background: #4caf50;
          color: white;
        }
      }

      &.against {
        &:hover, &.selected {
          border-color: #f44336;
          background: #ffebee;
          color: #c62828;
        }
        &.selected {
          background: #f44336;
          color: white;
        }
      }

      &.neutral {
        &:hover, &.selected {
          border-color: #ff9800;
          background: #fff3e0;
          color: #e65100;
        }
        &.selected {
          background: #ff9800;
          color: white;
        }
      }
    }

    .argument-section {
      margin-bottom: 24px;

      h4 {
        margin-bottom: 8px;
      }

      .argument-field {
        width: 100%;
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
    .success-section {
      text-align: center;
      margin-bottom: 24px;

      mat-icon {
        font-size: 64px;
        width: 64px;
        height: 64px;
        color: #4caf50;
      }

      h2 {
        margin: 12px 0 0;
        font-size: 24px;
        color: var(--text-primary);
      }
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
        }

        &:last-child mat-icon {
          color: #7b1fa2;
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
      text-align: left;
      margin-bottom: 16px;
    }

    .positions-distribution {
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-bottom: 32px;
    }

    .position-result {
      background: white;
      border-radius: 12px;
      padding: 16px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);

      .position-header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;

        mat-icon {
          font-size: 20px;
          width: 20px;
          height: 20px;
        }

        .position-name {
          flex: 1;
          font-weight: 500;
        }

        .percentage {
          font-weight: 700;
          font-size: 18px;
        }
      }

      .bar-container {
        height: 8px;
        background: #e0e0e0;
        border-radius: 4px;
        overflow: hidden;
        margin-bottom: 4px;

        .bar-fill {
          height: 100%;
          border-radius: 4px;
          transition: width 0.5s ease-out;
        }
      }

      .count {
        font-size: 12px;
        color: var(--text-secondary);
      }

      &.for {
        .position-header mat-icon, .percentage { color: #4caf50; }
        .bar-fill { background: #4caf50; }
      }

      &.against {
        .position-header mat-icon, .percentage { color: #f44336; }
        .bar-fill { background: #f44336; }
      }

      &.neutral {
        .position-header mat-icon, .percentage { color: #ff9800; }
        .bar-fill { background: #ff9800; }
      }

      &.selected {
        border: 2px solid currentColor;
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
export class DebatePlayerComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  activityService = inject(ActivityService);

  // State
  activity = computed(() => this.activityService.currentActivity());
  positions = computed(() => this.activity()?.content?.positions || []);

  selectedPositionIndex = signal<number | null>(null);
  argument = signal('');
  hasParticipated = signal(false);
  result = signal<ParticipateResponse | null>(null);
  positionDistribution = signal<OptionDistribution[]>([]);

  ngOnInit(): void {
    const activityId = Number(this.route.snapshot.paramMap.get('id'));

    if (!this.activity()) {
      this.activityService.getActivityById(activityId).subscribe();
    }

    // Vérifier si déjà participé
    this.activityService.checkParticipation(activityId).subscribe(response => {
      if (response.hasParticipated) {
        this.hasParticipated.set(true);
        this.loadStats(activityId);
      }
    });
  }

  loadStats(activityId: number): void {
    this.activityService.getActivityStats(activityId).subscribe(response => {
      if (response.data?.optionDistribution) {
        this.positionDistribution.set(response.data.optionDistribution);
      }
    });
  }

  selectPosition(index: number): void {
    this.selectedPositionIndex.set(index);
  }

  getPositionIcon(index: number): string {
    switch (index) {
      case 0: return 'thumb_up';
      case 1: return 'thumb_down';
      default: return 'balance';
    }
  }

  submitDebate(): void {
    if (this.selectedPositionIndex() === null) return;

    const dto: ParticipateActivityDto = {
      debateSubmission: {
        positionIndex: this.selectedPositionIndex()!,
        argument: this.argument() || undefined,
      },
    };

    this.activityService.participate(this.activity()!.id, dto).subscribe({
      next: (response) => {
        this.result.set(response);
        this.hasParticipated.set(true);
        this.loadStats(this.activity()!.id);
      },
      error: (error) => {
        console.error('Error submitting debate:', error);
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
    const position = this.positions()[this.selectedPositionIndex()!]?.text;
    const text = `J'ai participé au débat "${this.activity()?.title}" - Mon avis: ${position} 💬`;

    if (navigator.share) {
      navigator.share({ text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
    }
  }
}
