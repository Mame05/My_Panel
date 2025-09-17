// ================================================================
// RESPONSE DETAIL DIALOG COMPONENT
// Dialog pour afficher les détails d'une réponse
// ================================================================
// Fichier: survey-response-detail-dialog.component.ts

import { Component, Inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatExpansionModule } from '@angular/material/expansion';

interface DialogData {
  response: any;
  survey: any;
}

@Component({
  selector: 'app-response-detail-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    MatCardModule,
    MatChipsModule,
    MatDividerModule,
    MatListModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatExpansionModule
  ],
  template: `
    <div class="dialog-container">
      <!-- Header -->
      <div class="dialog-header">
        <h2 mat-dialog-title>
          <mat-icon>assignment</mat-icon>
          Détails de la Réponse #{{ data.response.id }}
        </h2>
        <button mat-icon-button mat-dialog-close>
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <!-- Content -->
      <mat-dialog-content>
        <mat-tab-group animationDuration="0ms">

          <!-- Tab 1: Informations Générales -->
          <mat-tab label="Informations Générales">
            <ng-template mat-tab-label>
              <mat-icon class="tab-icon">info</mat-icon>
              Informations
            </ng-template>

            <div class="tab-content">
              <!-- User Info Card -->
              <mat-card class="info-card">
                <mat-card-header>
                  <mat-icon mat-card-avatar>person</mat-icon>
                  <mat-card-title>Panéliste</mat-card-title>
                  <mat-card-subtitle>Informations utilisateur</mat-card-subtitle>
                </mat-card-header>
                <mat-card-content>
                  <mat-list>
                    <mat-list-item>
                      <span matListItemTitle>Nom complet</span>
                      <span matListItemLine>
                        {{ data.response.user?.firstname }} {{ data.response.user?.lastname }}
                      </span>
                    </mat-list-item>
                    <mat-list-item>
                      <span matListItemTitle>Email</span>
                      <span matListItemLine>{{ data.response.user?.email }}</span>
                    </mat-list-item>
                    <mat-list-item *ngIf="data.response.user?.phone">
                      <span matListItemTitle>Téléphone</span>
                      <span matListItemLine>{{ data.response.user?.phone }}</span>
                    </mat-list-item>
                    <mat-list-item *ngIf="data.response.user?.country">
                      <span matListItemTitle>Pays</span>
                      <span matListItemLine>
                        {{ data.response.user?.country?.name }}
                      </span>
                    </mat-list-item>
                    <mat-list-item *ngIf="data.response.user?.level">
                      <span matListItemTitle>Niveau</span>
                      <span matListItemLine>
                        Niveau {{ data.response.user?.level }} - {{ data.response.user?.xp }} XP
                      </span>
                    </mat-list-item>
                  </mat-list>
                </mat-card-content>
              </mat-card>

              <!-- Survey Info Card -->
              <mat-card class="info-card">
                <mat-card-header>
                  <mat-icon mat-card-avatar>poll</mat-icon>
                  <mat-card-title>Sondage</mat-card-title>
                  <mat-card-subtitle>{{ data.response.survey?.title }}</mat-card-subtitle>
                </mat-card-header>
                <mat-card-content>
                  <mat-list>
                    <mat-list-item>
                      <span matListItemTitle>Statut</span>
                      <span matListItemLine>
                        <mat-chip [class]="'status-' + data.response.status">
                          {{ getStatusLabel(data.response.status) }}
                        </mat-chip>
                      </span>
                    </mat-list-item>
                    <mat-list-item>
                      <span matListItemTitle>Progression</span>
                      <span matListItemLine>
                        <mat-progress-bar
                          mode="determinate"
                          [value]="(data.response.completion_percent || 0) * 100">
                        </mat-progress-bar>
                        <span class="progress-text">
                          {{ ((data.response.completion_percent || 0) * 100).toFixed(0) }}%
                        </span>
                      </span>
                    </mat-list-item>
                    <mat-list-item>
                      <span matListItemTitle>Qualité</span>
                      <span matListItemLine>
                        @if (data.response.quality_score !== null) {
                          <div class="quality-display">
                            <mat-icon [class]="getQualityClass(data.response.quality_score)">
                              {{ getQualityIcon(data.response.quality_score) }}
                            </mat-icon>
                            {{ (data.response.quality_score * 100).toFixed(0) }}%
                          </div>
                        } @else {
                          <span class="no-data">Non évalué</span>
                        }
                      </span>
                    </mat-list-item>
                    <mat-list-item>
                      <span matListItemTitle>Durée</span>
                      <span matListItemLine>
                        {{ formatDuration(data.response.duration_seconds) }}
                      </span>
                    </mat-list-item>
                    <mat-list-item>
                      <span matListItemTitle>Récompenses</span>
                      <span matListItemLine>
                        <mat-chip class="reward-chip">
                          <mat-icon>stars</mat-icon>
                          {{ data.response.xp_awarded }} XP
                        </mat-chip>
                        <mat-chip class="reward-chip">
                          <mat-icon>monetization_on</mat-icon>
                          {{ data.response.points_awarded }} Points
                        </mat-chip>
                      </span>
                    </mat-list-item>
                  </mat-list>
                </mat-card-content>
              </mat-card>

              <!-- Session Info Card -->
              <mat-card class="info-card">
                <mat-card-header>
                  <mat-icon mat-card-avatar>computer</mat-icon>
                  <mat-card-title>Session</mat-card-title>
                  <mat-card-subtitle>Informations techniques</mat-card-subtitle>
                </mat-card-header>
                <mat-card-content>
                  <mat-list>
                    <mat-list-item>
                      <span matListItemTitle>Date début</span>
                      <span matListItemLine>{{ formatDate(data.response.started_at) }}</span>
                    </mat-list-item>
                    <mat-list-item *ngIf="data.response.completed_at">
                      <span matListItemTitle>Date fin</span>
                      <span matListItemLine>{{ formatDate(data.response.completed_at) }}</span>
                    </mat-list-item>
                    <mat-list-item *ngIf="data.response.ip_address">
                      <span matListItemTitle>Adresse IP</span>
                      <span matListItemLine>{{ data.response.ip_address }}</span>
                    </mat-list-item>
                    <mat-list-item *ngIf="data.response.device_info?.type">
                      <span matListItemTitle>Appareil</span>
                      <span matListItemLine>{{ data.response.device_info.type }}</span>
                    </mat-list-item>
                    <mat-list-item *ngIf="data.response.user_agent">
                      <span matListItemTitle>User Agent</span>
                      <span matListItemLine class="user-agent">{{ data.response.user_agent }}</span>
                    </mat-list-item>
                  </mat-list>
                </mat-card-content>
              </mat-card>
            </div>
          </mat-tab>

          <!-- Tab 2: Réponses Détaillées -->
          <mat-tab label="Réponses">
            <ng-template mat-tab-label>
              <mat-icon class="tab-icon">question_answer</mat-icon>
              Réponses
            </ng-template>

            <div class="tab-content">
              @if (data.response.response_data) {
                <mat-accordion multi>
                  @for (question of getQuestions(); track question.key) {
                    <mat-expansion-panel>
                      <mat-expansion-panel-header>
                        <mat-panel-title>
                          <mat-icon>help_outline</mat-icon>
                          {{ question.key }}
                        </mat-panel-title>
                        <mat-panel-description>
                          {{ getQuestionTitle(question.key) }}
                        </mat-panel-description>
                      </mat-expansion-panel-header>

                      <div class="answer-content">
                        <div class="question-label">Question :</div>
                        <div class="question-text">{{ getQuestionText(question.key) }}</div>

                        <mat-divider></mat-divider>

                        <div class="answer-label">Réponse :</div>
                        <div class="answer-value">
                          @if (isArray(question.value)) {
                            <mat-chip-set>
                              @for (item of question.value; track item) {
                                <mat-chip>{{ item }}</mat-chip>
                              }
                            </mat-chip-set>
                          } @else if (isObject(question.value)) {
                            <pre class="json-display">{{ formatJson(question.value) }}</pre>
                          } @else {
                            <div class="simple-answer">{{ question.value }}</div>
                          }
                        </div>
                      </div>
                    </mat-expansion-panel>
                  }
                </mat-accordion>
              } @else {
                <div class="no-responses">
                  <mat-icon>inbox</mat-icon>
                  <p>Aucune réponse enregistrée</p>
                </div>
              }
            </div>
          </mat-tab>

          <!-- Tab 3: Validation -->
          <mat-tab label="Validation">
            <ng-template mat-tab-label>
              <mat-icon class="tab-icon">verified_user</mat-icon>
              Validation
            </ng-template>

            <div class="tab-content">
              <mat-card class="validation-card">
                <mat-card-header>
                  <mat-card-title>Statut de Validation</mat-card-title>
                </mat-card-header>
                <mat-card-content>
                  <div class="validation-status">
                    @if (data.response.is_valid === true) {
                      <mat-icon class="valid-icon">check_circle</mat-icon>
                      <h3>Réponse Validée</h3>
                      <p>Cette réponse a été validée et les récompenses ont été attribuées.</p>
                    } @else if (data.response.is_valid === false) {
                      <mat-icon class="invalid-icon">cancel</mat-icon>
                      <h3>Réponse Invalidée</h3>
                      <p>Cette réponse a été invalidée pour non-respect des critères de qualité.</p>
                    } @else {
                      <mat-icon class="pending-icon">pending</mat-icon>
                      <h3>En Attente de Validation</h3>
                      <p>Cette réponse n'a pas encore été validée.</p>
                    }
                  </div>

                  @if (data.response.validation_notes) {
                    <mat-divider></mat-divider>
                    <div class="validation-notes">
                      <h4>Notes de validation :</h4>
                      <p>{{ data.response.validation_notes }}</p>
                    </div>
                  }
                </mat-card-content>
              </mat-card>
            </div>
          </mat-tab>
        </mat-tab-group>
      </mat-dialog-content>

      <!-- Actions -->
      <mat-dialog-actions align="end">
        <button mat-button mat-dialog-close>Fermer</button>
        <button mat-raised-button color="primary" (click)="exportData()">
          <mat-icon>download</mat-icon>
          Exporter
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .dialog-container {
      width: 800px;
      max-width: 95vw;
      max-height: 90vh;
    }

    .dialog-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 24px;
      background: linear-gradient(135deg, #ff6b35 0%, #ff8c42 100%);
      color: white;
      margin: -24px -24px 0;

      h2 {
        margin: 0;
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 20px;
      }
    }

    mat-dialog-content {
      padding: 0 !important;
      margin-top: 0 !important;
      overflow: auto;
    }

    .tab-content {
      padding: 24px;
      min-height: 400px;
    }

    .tab-icon {
      margin-right: 8px;
    }

    .info-card {
      margin-bottom: 16px;

      mat-card-header {
        margin-bottom: 16px;
      }

      mat-icon[mat-card-avatar] {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        width: 40px;
        height: 40px;
        font-size: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
      }

      mat-list-item {
        height: auto !important;
        padding: 8px 0;

        [matListItemTitle] {
          color: #718096;
          font-size: 12px;
          font-weight: 500;
          margin-bottom: 4px;
        }

        [matListItemLine] {
          color: #2d3748;
          font-size: 14px;
        }
      }
    }

    .status-completed {
      background: #c6f6d5;
      color: #22543d;
    }

    .status-in_progress {
      background: #bee3f8;
      color: #2c5282;
    }

    .status-abandoned {
      background: #fed7d7;
      color: #742a2a;
    }

    .progress-text {
      display: inline-block;
      margin-left: 8px;
      font-weight: 600;
      color: #4a5568;
    }

    .quality-display {
      display: flex;
      align-items: center;
      gap: 8px;

      mat-icon {
        &.excellent { color: #48bb78; }
        &.good { color: #4299e1; }
        &.average { color: #ed8936; }
        &.poor { color: #f56565; }
      }
    }

    .reward-chip {
      margin-right: 8px;
      background: #faf5ff;
      color: #553c9a;

      mat-icon {
        font-size: 16px;
        margin-right: 4px;
      }
    }

    .user-agent {
      font-size: 11px;
      font-family: monospace;
      word-break: break-all;
    }

    .answer-content {
      padding: 16px;

      .question-label, .answer-label {
        font-weight: 600;
        color: #4a5568;
        margin: 12px 0 8px;
        font-size: 12px;
        text-transform: uppercase;
      }

      .question-text {
        color: #2d3748;
        margin-bottom: 16px;
      }

      .simple-answer {
        color: #2d3748;
        padding: 8px;
        background: #f8f9fa;
        border-radius: 4px;
      }

      .json-display {
        background: #1e293b;
        color: #94a3b8;
        padding: 12px;
        border-radius: 4px;
        font-family: monospace;
        font-size: 12px;
        overflow-x: auto;
      }
    }

    .no-responses {
      text-align: center;
      padding: 48px;
      color: #a0aec0;

      mat-icon {
        font-size: 48px;
        width: 48px;
        height: 48px;
        margin-bottom: 16px;
      }
    }

    .validation-card {
      .validation-status {
        text-align: center;
        padding: 32px;

        mat-icon {
          font-size: 64px;
          width: 64px;
          height: 64px;
          margin-bottom: 16px;

          &.valid-icon { color: #48bb78; }
          &.invalid-icon { color: #f56565; }
          &.pending-icon { color: #ed8936; }
        }

        h3 {
          margin: 0 0 8px;
          color: #2d3748;
        }

        p {
          color: #718096;
        }
      }

      .validation-notes {
        margin-top: 16px;
        padding: 16px;
        background: #f8f9fa;
        border-radius: 8px;

        h4 {
          margin: 0 0 8px;
          color: #4a5568;
          font-size: 14px;
        }

        p {
          margin: 0;
          color: #2d3748;
        }
      }
    }

    .no-data {
      color: #cbd5e0;
      font-style: italic;
    }

    mat-dialog-actions {
      padding: 16px 24px;
      border-top: 1px solid #e0e0e0;
    }
  `]
})
export class SurveyResponseDetailDialogComponent implements OnInit {
  questions = signal<any[]>([]);

  constructor(
    public dialogRef: MatDialogRef<SurveyResponseDetailDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: DialogData
  ) {}

  ngOnInit(): void {
    if (this.data.response.response_data) {
      const questionsArray = Object.entries(this.data.response.response_data)
        .map(([key, value]) => ({ key, value }));
      this.questions.set(questionsArray);
    }
  }

  getQuestions(): any[] {
    return this.questions();
  }

  getQuestionTitle(key: string): string {
    // Essayer de trouver le titre de la question dans la définition du sondage
    if (this.data.survey?.definition?.pages) {
      for (const page of this.data.survey.definition.pages) {
        const question = page.elements?.find((el: any) => el.name === key);
        if (question) {
          return question.title || key;
        }
      }
    }
    return this.formatQuestionKey(key);
  }

  getQuestionText(key: string): string {
    const title = this.getQuestionTitle(key);
    return title !== key ? title : `Question: ${this.formatQuestionKey(key)}`;
  }

  formatQuestionKey(key: string): string {
    // Transformer q1_satisfaction en "Q1 Satisfaction"
    return key
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase());
  }

  getStatusLabel(status: string): string {
    const labels: any = {
      'completed': 'Complété',
      'in_progress': 'En cours',
      'abandoned': 'Abandonné'
    };
    return labels[status] || status;
  }

  getQualityClass(score: number): string {
    const percentage = score * 100;
    if (percentage >= 90) return 'excellent';
    if (percentage >= 70) return 'good';
    if (percentage >= 50) return 'average';
    return 'poor';
  }

  getQualityIcon(score: number): string {
    const percentage = score * 100;
    if (percentage >= 90) return 'star';
    if (percentage >= 70) return 'star_half';
    if (percentage >= 50) return 'star_border';
    return 'star_outline';
  }

  formatDuration(seconds: number): string {
    if (!seconds) return 'Non disponible';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (minutes > 0) {
      return `${minutes} min ${remainingSeconds} sec`;
    }
    return `${remainingSeconds} sec`;
  }

  formatDate(date: string | Date): string {
    if (!date) return 'Non disponible';
    return new Date(date).toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  isArray(value: any): boolean {
    return Array.isArray(value);
  }

  isObject(value: any): boolean {
    return typeof value === 'object' && !Array.isArray(value) && value !== null;
  }

  formatJson(obj: any): string {
    return JSON.stringify(obj, null, 2);
  }

  exportData(): void {
    const dataToExport = {
      response: this.data.response,
      survey: {
        id: this.data.response.survey?.id,
        title: this.data.response.survey?.title
      },
      user: this.data.response.user,
      exportDate: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(dataToExport, null, 2)],
      { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `response_${this.data.response.id}_${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
