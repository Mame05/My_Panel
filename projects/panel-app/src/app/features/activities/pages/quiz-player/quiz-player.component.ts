// src/app/features/activities/pages/quiz-player/quiz-player.component.ts
// ================================================================
// QUIZ PLAYER - Interface de jeu
// ================================================================

import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';

import {ActivityService} from '@services/activities/activity.service';
import {
  OptionDistribution,
  ParticipateActivityDto,
  ParticipateResponse, QuizAnswer
} from '@services/activities/models/activity.models';

@Component({
  selector: 'app-quiz-player',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatCardModule,
    MatDialogModule,
  ],
  template: `
    <div class="quiz-player">
      @if (activityService.loading()) {
        <div class="loading-state">
          <mat-spinner diameter="48"></mat-spinner>
          <p>Chargement du quiz...</p>
        </div>
      } @else if (!activity()) {
        <div class="error-state">
          <mat-icon>error_outline</mat-icon>
          <h2>Quiz non trouvé</h2>
          <button mat-flat-button color="primary" (click)="goBack()">
            <mat-icon>arrow_back</mat-icon>
            Retour
          </button>
        </div>
      } @else if (!isStarted()) {
        <!-- Intro Screen -->
        <div class="intro-screen">
          <div class="quiz-cover" *ngIf="activity()?.coverImage?.url"
               [style.backgroundImage]="'url(' + activity()?.coverImage?.url + ')'">
          </div>
          <div class="quiz-cover placeholder" *ngIf="!activity()?.coverImage?.url">
            <mat-icon>quiz</mat-icon>
          </div>

          <div class="intro-content">
            <h1>{{ activity()?.title }}</h1>
            <p class="description">{{ activity()?.description }}</p>

            <div class="quiz-meta">
              <div class="meta-item">
                <mat-icon>help_outline</mat-icon>
                <span>{{ questions().length }} questions</span>
              </div>
              <div class="meta-item">
                <mat-icon>schedule</mat-icon>
                <span>{{ activityService.getEstimatedTime(activity()!) }}</span>
              </div>
              <div class="meta-item rewards">
                <mat-icon>emoji_events</mat-icon>
                <span>{{ activity()?.points }} pts + {{ activity()?.xp }} XP</span>
              </div>
            </div>

            <div class="bonus-info">
              <mat-icon>tips_and_updates</mat-icon>
              <span>Score parfait = <strong>+50% bonus</strong> !</span>
            </div>

            <button mat-flat-button color="primary" class="start-btn" (click)="startQuiz()">
              <mat-icon>play_arrow</mat-icon>
              Commencer le quiz
            </button>

            <button mat-button class="back-btn" (click)="goBack()">
              <mat-icon>arrow_back</mat-icon>
              Retour
            </button>
          </div>
        </div>
      } @else if (!isCompleted()) {
        <!-- Quiz In Progress -->
        <div class="quiz-in-progress">
          <!-- Header -->
          <header class="quiz-header">
            <button mat-icon-button (click)="confirmExit()">
              <mat-icon>close</mat-icon>
            </button>
            <div class="progress-info">
              <span>{{ currentIndex() + 1 }} / {{ questions().length }}</span>
            </div>
            <div class="timer" *ngIf="currentQuestion()?.timeLimit">
              <mat-icon>timer</mat-icon>
              <span>{{ formatTime(timeRemaining()) }}</span>
            </div>
          </header>

          <!-- Progress Bar -->
          <mat-progress-bar
            mode="determinate"
            [value]="progressPercent()">
          </mat-progress-bar>

          <!-- Question -->
          <div class="question-container">
            <div class="question-image" *ngIf="currentQuestion()?.imageUrl">
              <img [src]="currentQuestion()?.imageUrl" alt="Question image" />
            </div>

            <h2 class="question-text">{{ currentQuestion()?.question }}</h2>

            <!-- Options -->
            <div class="options-list">
              @for (option of currentQuestion()?.options; track $index; let i = $index) {
                <button
                  class="option-btn"
                  [class.selected]="selectedOptionIndex() === i"
                  [disabled]="isAnswerLocked()"
                  (click)="selectOption(i)">
                  <span class="option-letter">{{ getOptionLetter(i) }}</span>
                  <span class="option-text">{{ option.text }}</span>
                  @if (selectedOptionIndex() === i) {
                    <mat-icon class="check-icon">check_circle</mat-icon>
                  }
                </button>
              }
            </div>

            <!-- Next Button -->
            <div class="action-buttons">
              <button
                mat-flat-button
                color="primary"
                [disabled]="selectedOptionIndex() === null"
                (click)="nextQuestion()">
                @if (isLastQuestion()) {
                  <mat-icon>done_all</mat-icon>
                  Terminer
                } @else {
                  Suivant
                  <mat-icon>arrow_forward</mat-icon>
                }
              </button>
            </div>
          </div>
        </div>
      } @else {
        <!-- Results Screen -->
        <div class="results-screen">
          @if (activityService.submitting()) {
            <div class="submitting-state">
              <mat-spinner diameter="48"></mat-spinner>
              <p>Calcul de votre score...</p>
            </div>
          } @else if (result()) {
            <div class="results-content">
              <!-- Score Circle -->
              <div class="score-circle" [class.perfect]="result()!.participation.score === 100">
                <div class="score-value">{{ result()!.participation.score }}%</div>
                <div class="score-label">Score</div>
              </div>

              <!-- Score Message -->
              <h2 class="result-message">{{ getScoreMessage() }}</h2>

              <p class="score-details">
                {{ result()!.participation.correctAnswers }} / {{ result()!.participation.totalQuestions }}
                bonnes réponses
              </p>

              <!-- Rewards -->
              <div class="rewards-card">
                <h3>Récompenses gagnées</h3>
                <div class="rewards-list">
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
                  @if (result()!.rewards.bonusMultiplier > 1) {
                    <div class="reward-item bonus">
                      <mat-icon>local_fire_department</mat-icon>
                      <span class="value">x{{ result()!.rewards.bonusMultiplier }}</span>
                      <span class="label">Bonus</span>
                    </div>
                  }
                </div>

                <!-- Level Up -->
                @if (result()!.rewards.leveledUp) {
                  <div class="level-up">
                    <mat-icon>celebration</mat-icon>
                    <span>Niveau {{ result()!.rewards.newLevel }} atteint !</span>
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
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .quiz-player {
      min-height: 100vh;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }

    .loading-state, .error-state, .submitting-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      color: white;
      text-align: center;
      padding: 24px;

      mat-icon {
        font-size: 64px;
        width: 64px;
        height: 64px;
        margin-bottom: 16px;
      }

      h2 {
        margin: 0 0 24px;
      }
    }

    /* Intro Screen */
    .intro-screen {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }

    .quiz-cover {
      height: 200px;
      background-size: cover;
      background-position: center;
      position: relative;

      &.placeholder {
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(255, 255, 255, 0.1);

        mat-icon {
          font-size: 64px;
          width: 64px;
          height: 64px;
          color: rgba(255, 255, 255, 0.5);
        }
      }
    }

    .intro-content {
      flex: 1;
      padding: 24px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      color: white;

      h1 {
        margin: 0 0 12px;
        font-size: 24px;
        font-weight: 700;
      }

      .description {
        margin: 0 0 24px;
        opacity: 0.9;
        max-width: 400px;
      }
    }

    .quiz-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      justify-content: center;
      margin-bottom: 24px;

      .meta-item {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 16px;
        background: rgba(255, 255, 255, 0.15);
        border-radius: 20px;
        font-size: 14px;

        mat-icon {
          font-size: 18px;
          width: 18px;
          height: 18px;
        }

        &.rewards {
          background: rgba(255, 193, 7, 0.3);
        }
      }
    }

    .bonus-info {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 20px;
      background: rgba(76, 175, 80, 0.3);
      border-radius: 12px;
      margin-bottom: 32px;
      font-size: 14px;

      mat-icon {
        color: #ffc107;
      }
    }

    .start-btn {
      padding: 12px 48px;
      font-size: 16px;
      border-radius: 30px;
      margin-bottom: 16px;
    }

    .back-btn {
      color: rgba(255, 255, 255, 0.8);
    }

    /* Quiz In Progress */
    .quiz-in-progress {
      min-height: 100vh;
      background: white;
      display: flex;
      flex-direction: column;
    }

    .quiz-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 16px;
      background: white;

      .progress-info {
        font-weight: 600;
        color: var(--text-primary);
      }

      .timer {
        display: flex;
        align-items: center;
        gap: 4px;
        color: #f44336;
        font-weight: 600;
      }
    }

    .question-container {
      flex: 1;
      padding: 24px;
      display: flex;
      flex-direction: column;
      max-width: 600px;
      margin: 0 auto;
      width: 100%;
    }

    .question-image {
      margin-bottom: 16px;
      border-radius: 12px;
      overflow: hidden;

      img {
        width: 100%;
        max-height: 200px;
        object-fit: cover;
      }
    }

    .question-text {
      margin: 0 0 24px;
      font-size: 20px;
      font-weight: 600;
      color: var(--text-primary);
      line-height: 1.4;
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

      &:hover:not(:disabled) {
        border-color: #9c27b0;
        background: #f3e5f5;
      }

      &.selected {
        border-color: #9c27b0;
        background: #9c27b0;
        color: white;

        .option-letter {
          background: white;
          color: #9c27b0;
        }
      }

      &:disabled {
        opacity: 0.7;
        cursor: not-allowed;
      }

      .option-letter {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: #f5f5f5;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 600;
        flex-shrink: 0;
      }

      .option-text {
        flex: 1;
      }

      .check-icon {
        color: white;
      }
    }

    .action-buttons {
      margin-top: auto;
      display: flex;
      justify-content: center;

      button {
        min-width: 200px;
        padding: 12px 32px;
        border-radius: 30px;
      }
    }

    /* Results Screen */
    .results-screen {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }

    .results-content {
      text-align: center;
      color: white;
      max-width: 400px;
    }

    .score-circle {
      width: 150px;
      height: 150px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.2);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      margin: 0 auto 24px;
      border: 4px solid rgba(255, 255, 255, 0.5);

      &.perfect {
        background: rgba(76, 175, 80, 0.3);
        border-color: #4caf50;
        animation: pulse 1s ease-in-out infinite;
      }

      .score-value {
        font-size: 42px;
        font-weight: 700;
      }

      .score-label {
        font-size: 14px;
        opacity: 0.8;
      }
    }

    @keyframes pulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.05); }
    }

    .result-message {
      margin: 0 0 8px;
      font-size: 24px;
      font-weight: 700;
    }

    .score-details {
      margin: 0 0 24px;
      opacity: 0.9;
    }

    .rewards-card {
      background: rgba(255, 255, 255, 0.15);
      border-radius: 16px;
      padding: 20px;
      margin-bottom: 24px;

      h3 {
        margin: 0 0 16px;
        font-size: 16px;
        font-weight: 600;
      }

      .rewards-list {
        display: flex;
        justify-content: center;
        gap: 24px;
      }

      .reward-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;

        mat-icon {
          font-size: 28px;
          width: 28px;
          height: 28px;
        }

        .value {
          font-size: 20px;
          font-weight: 700;
        }

        .label {
          font-size: 12px;
          opacity: 0.8;
        }

        &.bonus {
          color: #ffc107;
        }
      }

      .level-up {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        margin-top: 16px;
        padding: 12px;
        background: rgba(76, 175, 80, 0.3);
        border-radius: 8px;
        color: #a5d6a7;
        font-weight: 600;

        mat-icon {
          color: #ffc107;
        }
      }
    }

    .result-actions {
      display: flex;
      flex-direction: column;
      gap: 12px;

      button {
        border-radius: 30px;
        padding: 12px 32px;
      }

      button[mat-stroked-button] {
        border-color: rgba(255, 255, 255, 0.5);
        color: white;
      }
    }
  `],
})
export class QuizPlayerComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private dialog = inject(MatDialog);
  activityService = inject(ActivityService);

  // State
  activity = computed(() => this.activityService.currentActivity());
  questions = computed(() => this.activity()?.content?.questions || []);

  isStarted = signal(false);
  isCompleted = signal(false);
  currentIndex = signal(0);
  selectedOptionIndex = signal<number | null>(null);
  answers = signal<QuizAnswer[]>([]);
  startTime = signal(0);
  questionStartTime = signal(0);
  timeRemaining = signal(0);
  result = signal<ParticipateResponse | null>(null);

  private timerInterval: any;

  // Computed
  currentQuestion = computed(() => this.questions()[this.currentIndex()]);
  progressPercent = computed(() => ((this.currentIndex() + 1) / this.questions().length) * 100);
  isLastQuestion = computed(() => this.currentIndex() === this.questions().length - 1);
  isAnswerLocked = computed(() => this.activityService.submitting());

  ngOnInit(): void {
    const activityId = Number(this.route.snapshot.paramMap.get('id'));

    if (!this.activity()) {
      this.activityService.getActivityById(activityId).subscribe();
    }

    // Vérifier si déjà participé
    this.activityService.checkParticipation(activityId).subscribe(response => {
      if (response.hasParticipated) {
        this.activityService.getMyParticipation(activityId).subscribe();
        // Afficher le résultat existant
      }
    });
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  startQuiz(): void {
    this.isStarted.set(true);
    this.startTime.set(Date.now());
    this.questionStartTime.set(Date.now());
    this.startTimer();
  }

  selectOption(index: number): void {
    if (!this.isAnswerLocked()) {
      this.selectedOptionIndex.set(index);
    }
  }

  nextQuestion(): void {
    // Sauvegarder la réponse
    const answer: QuizAnswer = {
      questionIndex: this.currentIndex(),
      selectedOptionIndex: this.selectedOptionIndex()!,
      responseTimeMs: Date.now() - this.questionStartTime(),
    };

    this.answers.update(current => [...current, answer]);
    this.selectedOptionIndex.set(null);

    if (this.isLastQuestion()) {
      this.submitQuiz();
    } else {
      this.currentIndex.update(i => i + 1);
      this.questionStartTime.set(Date.now());
      this.startTimer();
    }
  }

  submitQuiz(): void {
    this.stopTimer();
    this.isCompleted.set(true);

    const dto: ParticipateActivityDto = {
      quizAnswers: this.answers(),
      totalTimeSeconds: Math.round((Date.now() - this.startTime()) / 1000),
    };

    this.activityService.participate(this.activity()!.id, dto).subscribe({
      next: (response) => {
        this.result.set(response);
      },
      error: (error) => {
        console.error('Error submitting quiz:', error);
        // TODO: Afficher une erreur
      },
    });
  }

  // Timer
  startTimer(): void {
    this.stopTimer();

    const timeLimit = this.currentQuestion()?.timeLimit;
    if (timeLimit) {
      this.timeRemaining.set(timeLimit);

      this.timerInterval = setInterval(() => {
        this.timeRemaining.update(t => {
          if (t <= 1) {
            this.stopTimer();
            // Auto-submit si le temps est écoulé
            if (this.selectedOptionIndex() !== null) {
              this.nextQuestion();
            }
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
  }

  stopTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}:${secs.toString().padStart(2, '0')}` : `${secs}s`;
  }

  getOptionLetter(index: number): string {
    return String.fromCharCode(65 + index); // A, B, C, D...
  }

  getScoreMessage(): string {
    const score = this.result()?.participation.score || 0;
    if (score === 100) return '🎉 Parfait !';
    if (score >= 80) return '👏 Excellent !';
    if (score >= 60) return '👍 Bien joué !';
    if (score >= 40) return '😊 Pas mal !';
    return '💪 Continuez à vous améliorer !';
  }

  confirmExit(): void {
    if (confirm('Voulez-vous vraiment quitter ? Votre progression sera perdue.')) {
      this.goBack();
    }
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
    const score = this.result()?.participation.score || 0;
    const text = `J'ai obtenu ${score}% au quiz "${this.activity()?.title}" ! 🎮`;

    if (navigator.share) {
      navigator.share({ text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      // TODO: Toast "Copié !"
    }
  }
}
