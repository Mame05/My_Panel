// response-detail-dialog.component.ts
// Fichier: projects/admin-app/src/app/features/surveys/response-detail-dialog/response-detail-dialog.component.ts

import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  MAT_DIALOG_DATA,
  MatDialogRef,
  MatDialogModule
} from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import { MatTabsModule } from '@angular/material/tabs';
import { MatCardModule } from '@angular/material/card';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatBadgeModule } from '@angular/material/badge';

interface DialogData {
  response: any; // UserSurveyResponse
  surveyDefinition: any; // SurveyJS definition
}

@Component({
  selector: 'app-response-detail-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatChipsModule,
    MatTabsModule,
    MatCardModule,
    MatExpansionModule,
    MatListModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatBadgeModule
  ],
  template: `
    <div class="response-detail-dialog">
      <!-- Header -->
      <div mat-dialog-title class="dialog-header">
        <div class="header-left">
          <h2>
            <mat-icon>assignment_ind</mat-icon>
            Détails de la réponse
          </h2>
          <mat-chip [class]="'status-chip ' + data.response.status">
            <mat-icon>{{ getStatusIcon(data.response.status) }}</mat-icon>
            {{ getStatusLabel(data.response.status) }}
          </mat-chip>
        </div>
        <button mat-icon-button mat-dialog-close class="close-button">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <!-- Content -->
      <mat-dialog-content>
        <mat-tab-group animationDuration="0ms">

          <!-- Tab 1: Informations participant -->
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon>person</mat-icon>
              Participant
            </ng-template>

            <div class="tab-content participant-info">
              <div class="info-header">
                <div class="avatar-large">
                  {{ data.response.user?.firstname?.[0] }}{{ data.response.user?.lastname?.[0] }}
                </div>
                <div class="info-main">
                  <h3>{{ data.response.user?.firstname }} {{ data.response.user?.lastname }}</h3>
                  <p class="email">{{ data.response.user?.email }}</p>
                </div>
              </div>

              <div class="info-grid">
                <div class="info-item">
                  <mat-icon>cake</mat-icon>
                  <span class="label">Âge</span>
                  <span class="value">{{ data.response.user?.age || 'N/A' }} ans</span>
                </div>

                <div class="info-item">
                  <mat-icon>wc</mat-icon>
                  <span class="label">Genre</span>
                  <span class="value">{{ getGenderLabel(data.response.user?.gender) }}</span>
                </div>

                <div class="info-item">
                  <mat-icon>location_on</mat-icon>
                  <span class="label">Localisation</span>
                  <span class="value">
                    {{ data.response.user?.city || 'N/A' }}
                    <span *ngIf="data.response.user?.country">
                      , {{ data.response.user.country.name }}
                    </span>
                  </span>
                </div>

                <div class="info-item">
                  <mat-icon>work</mat-icon>
                  <span class="label">Profession</span>
                  <span class="value">{{ data.response.user?.profession || 'N/A' }}</span>
                </div>
              </div>
            </div>
          </mat-tab>

          <!-- Tab 2: Réponses détaillées -->
          <mat-tab>
            <ng-template mat-tab-label>
              <span matBadge="{{ getAnsweredCount() }}" matBadgeColor="primary" matBadgeOverlap="false">
                <mat-icon>question_answer</mat-icon>
                Réponses
              </span>
            </ng-template>

            <div class="tab-content responses-content">
              <!-- Stats rapides -->
              <div class="response-stats">
                <mat-chip class="stat-chip">
                  <mat-icon>check_circle</mat-icon>
                  {{ getAnsweredCount() }}/{{ getTotalQuestions() }} questions répondues
                </mat-chip>
                <mat-chip class="stat-chip" *ngIf="data.response.quality_score">
                  <mat-icon>grade</mat-icon>
                  Score qualité: {{ (data.response.quality_score * 100).toFixed(0) }}%
                </mat-chip>
              </div>

              <!-- Liste des réponses -->
              <div class="questions-list">
                @for (question of getFormattedResponses(); track question.name; let i = $index) {
                  <mat-expansion-panel [expanded]="i === 0"
                                       class="question-panel">
                    <mat-expansion-panel-header>
                      <mat-panel-title>
                        <span class="question-number">Q{{ i + 1 }}</span>
                        {{ question.title }}
                      </mat-panel-title>
                      <mat-panel-description>
                        <mat-chip [class]="question.answered ? 'answered' : 'not-answered'">
                          {{ question.answered ? 'Répondu' : 'Non répondu' }}
                        </mat-chip>
                      </mat-panel-description>
                    </mat-expansion-panel-header>

                    <div class="question-content">
                      <div class="question-type">
                        <mat-icon>{{ getQuestionIcon(question.type) }}</mat-icon>
                        Type: {{ getQuestionTypeLabel(question.type) }}
                      </div>

                      <div class="answer-display" [ngSwitch]="question.type">
                        <!-- Radio/Dropdown -->
                        <div *ngSwitchCase="'radiogroup'" class="answer-single">
                          <mat-icon color="primary">radio_button_checked</mat-icon>
                          <span>{{ question.formattedAnswer }}</span>
                        </div>

                        <div *ngSwitchCase="'dropdown'" class="answer-single">
                          <mat-icon color="primary">arrow_drop_down_circle</mat-icon>
                          <span>{{ question.formattedAnswer }}</span>
                        </div>

                        <!-- Checkbox (multiple) -->
                        <div *ngSwitchCase="'checkbox'" class="answer-multiple">
                          <div class="selected-items">
                            @if (Array.isArray(question.answer)) {
                              @for (item of question.answer; track item) {
                                <mat-chip>
                                  <mat-icon>check_box</mat-icon>
                                  {{ item }}
                                </mat-chip>
                              }
                            }
                          </div>
                        </div>

                        <!-- Rating -->
                        <div *ngSwitchCase="'rating'" class="answer-rating">
                          <div class="stars">
                            @for (star of [1,2,3,4,5]; track star) {
                              <mat-icon [class.filled]="star <= question.answer">
                                {{ star <= question.answer ? 'star' : 'star_outline' }}
                              </mat-icon>
                            }
                          </div>
                          <span class="rating-text">{{ question.answer }}/5</span>
                        </div>

                        <!-- Text/Comment -->
                        <div *ngSwitchCase="'text'" class="answer-text">
                          <p>{{ question.formattedAnswer }}</p>
                        </div>

                        <div *ngSwitchCase="'comment'" class="answer-text">
                          <p>{{ question.formattedAnswer }}</p>
                        </div>

                        <!-- Boolean -->
                        <div *ngSwitchCase="'boolean'" class="answer-boolean">
                          <mat-icon [color]="question.answer ? 'primary' : 'warn'">
                            {{ question.answer ? 'check_circle' : 'cancel' }}
                          </mat-icon>
                          <span>{{ question.answer ? 'Oui' : 'Non' }}</span>
                        </div>

                        <!-- Default -->
                        <div *ngSwitchDefault class="answer-default">
                          <code>{{ question.formattedAnswer }}</code>
                        </div>
                      </div>
                    </div>
                  </mat-expansion-panel>
                }
              </div>
            </div>
          </mat-tab>

          <!-- Tab 3: Métriques -->
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon>analytics</mat-icon>
              Métriques
            </ng-template>

            <div class="tab-content metrics-content">
              <div class="metrics-grid">
                <!-- Temps -->
                <mat-card class="metric-card">
                  <mat-card-header>
                    <mat-icon mat-card-avatar>schedule</mat-icon>
                    <mat-card-title>Temps de réponse</mat-card-title>
                  </mat-card-header>
                  <mat-card-content>
                    <div class="metric-value">
                      {{ formatDuration(data.response.duration_seconds) }}
                    </div>
                    <div class="metric-dates">
                      <div>
                        <mat-icon>play_arrow</mat-icon>
                        Début: {{ formatDate(data.response.started_at) }}
                      </div>
                      <div *ngIf="data.response.completed_at">
                        <mat-icon>stop</mat-icon>
                        Fin: {{ formatDate(data.response.completed_at) }}
                      </div>
                    </div>
                  </mat-card-content>
                </mat-card>

                <!-- Progression -->
                <mat-card class="metric-card">
                  <mat-card-header>
                    <mat-icon mat-card-avatar>trending_up</mat-icon>
                    <mat-card-title>Progression</mat-card-title>
                  </mat-card-header>
                  <mat-card-content>
                    <mat-progress-bar mode="determinate"
                                      [value]="data.response.completion_percent * 100"
                                      [color]="data.response.status === 'completed' ? 'primary' : 'warn'">
                    </mat-progress-bar>
                    <div class="metric-value">
                      {{ (data.response.completion_percent * 100).toFixed(0) }}%
                    </div>
                  </mat-card-content>
                </mat-card>

                <!-- Qualité -->
                <mat-card class="metric-card" *ngIf="data.response.quality_score !== null">
                  <mat-card-header>
                    <mat-icon mat-card-avatar>grade</mat-icon>
                    <mat-card-title>Score de qualité</mat-card-title>
                  </mat-card-header>
                  <mat-card-content>
                    <div class="quality-display">
                      <mat-icon *ngFor="let i of [1,2,3,4,5]"
                                [class.filled]="data.response.quality_score >= (i * 0.2)">
                        {{ data.response.quality_score >= (i * 0.2) ? 'star' : 'star_outline' }}
                      </mat-icon>
                    </div>
                    <div class="metric-value">
                      {{ (data.response.quality_score * 100).toFixed(1) }}%
                    </div>
                  </mat-card-content>
                </mat-card>

                <!-- Récompenses -->
                <mat-card class="metric-card rewards-card"
                          *ngIf="data.response.status === 'completed'">
                  <mat-card-header>
                    <mat-icon mat-card-avatar>emoji_events</mat-icon>
                    <mat-card-title>Récompenses obtenues</mat-card-title>
                  </mat-card-header>
                  <mat-card-content>
                    <div class="rewards-list">
                      <div class="reward-item" *ngIf="data.response.xp_awarded">
                        <mat-icon color="primary">star</mat-icon>
                        <span>{{ data.response.xp_awarded }} XP</span>
                      </div>
                      <div class="reward-item" *ngIf="data.response.points_awarded">
                        <mat-icon color="accent">monetization_on</mat-icon>
                        <span>{{ data.response.points_awarded }} Points</span>
                      </div>
                    </div>
                  </mat-card-content>
                </mat-card>
              </div>

              <!-- Session Info -->
              <mat-card class="session-info">
                <mat-card-header>
                  <mat-icon mat-card-avatar>devices</mat-icon>
                  <mat-card-title>Informations de session</mat-card-title>
                </mat-card-header>
                <mat-card-content>
                  <mat-list>
                    <mat-list-item *ngIf="data.response.ip_address">
                      <mat-icon matListItemIcon>router</mat-icon>
                      <span>IP: {{ data.response.ip_address }}</span>
                    </mat-list-item>
                    <mat-list-item *ngIf="data.response.user_agent">
                      <mat-icon matListItemIcon>computer</mat-icon>
                      <span>{{ parseUserAgent(data.response.user_agent) }}</span>
                    </mat-list-item>
                  </mat-list>
                </mat-card-content>
              </mat-card>
            </div>
          </mat-tab>
        </mat-tab-group>
      </mat-dialog-content>

      <!-- Actions -->
      <mat-dialog-actions align="end">
        <button mat-button mat-dialog-close>Fermer</button>
        <button mat-raised-button color="primary" (click)="exportResponse()">
          <mat-icon>file_download</mat-icon>
          Exporter
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .response-detail-dialog {
      width: 900px;
      max-width: 95vw;
    }

    .dialog-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;

      .header-left {
        display: flex;
        align-items: center;
        gap: 1rem;

        h2 {
          margin: 0;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 1.5rem;
        }
      }
    }

    .status-chip {
      &.completed {
        background-color: #4caf50;
        color: white;
      }
      &.in_progress {
        background-color: #ff9800;
        color: white;
      }
      &.abandoned {
        background-color: #f44336;
        color: white;
      }
    }

    mat-dialog-content {
      max-height: 70vh;
      padding: 0;
    }

    .tab-content {
      padding: 1.5rem;
    }

    // Participant Info
    .participant-info {
      .info-header {
        display: flex;
        gap: 1.5rem;
        margin-bottom: 2rem;

        .avatar-large {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          background: linear-gradient(135deg, #f97316 0%, #fb923c 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 2rem;
          color: white;
          font-weight: 600;
        }

        .info-main {
          h3 {
            margin: 0;
            font-size: 1.5rem;
          }
          .email {
            color: #666;
            margin: 0.5rem 0 0 0;
          }
        }
      }

      .info-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: 1.5rem;

        .info-item {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem;
          background: #f5f5f5;
          border-radius: 8px;

          mat-icon {
            color: #f97316;
          }

          .label {
            font-weight: 500;
            margin-right: 0.5rem;
          }

          .value {
            color: #666;
          }
        }
      }
    }

    // Responses Content
    .responses-content {
      .response-stats {
        display: flex;
        gap: 1rem;
        margin-bottom: 1.5rem;

        .stat-chip {
          background-color: #e3f2fd;
          color: #1976d2;
        }
      }

      .questions-list {
        .question-panel {
          margin-bottom: 0.5rem;

          &:first-child {
            margin-top: 0;
          }

          mat-expansion-panel-header {
            min-height: 64px;

            .mat-expansion-panel-header-title {
              align-items: center;
            }
          }
        }
      }

      .question-number {
        display: inline-block;
        background: #f97316;
        color: white;
        padding: 0.2rem 0.5rem;
        border-radius: 4px;
        font-size: 0.875rem;
        margin-right: 0.5rem;
      }

      .question-content {
        .question-type {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          color: #666;
          margin-bottom: 1rem;
        }

        .answer-display {
          padding: 1rem;
          background: #fafafa;
          border-radius: 8px;
          border-left: 4px solid #f97316;

          .answer-single,
          .answer-boolean {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            font-size: 1.1rem;
          }

          .answer-multiple {
            .selected-items {
              display: flex;
              flex-wrap: wrap;
              gap: 0.5rem;

              mat-chip {
                background: #fff3e0;
                color: #f97316;
              }
            }
          }

          .answer-rating {
            display: flex;
            align-items: center;
            gap: 1rem;

            .stars {
              display: flex;
              gap: 0.25rem;

              mat-icon {
                color: #ffd700;
                &:not(.filled) {
                  color: #ddd;
                }
              }
            }

            .rating-text {
              font-size: 1.2rem;
              font-weight: 500;
            }
          }

          .answer-text {
            p {
              margin: 0;
              line-height: 1.6;
              white-space: pre-wrap;
            }
          }

          .answer-default {
            code {
              display: block;
              padding: 0.5rem;
              background: white;
              border-radius: 4px;
              font-family: monospace;
              white-space: pre-wrap;
            }
          }
        }
      }

      .answered {
        background-color: #4caf50 !important;
        color: white !important;
      }

      .not-answered {
        background-color: #e0e0e0 !important;
      }
    }

    // Metrics Content
    .metrics-content {
      .metrics-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: 1.5rem;
        margin-bottom: 1.5rem;

        .metric-card {
          mat-card-header {
            margin-bottom: 1rem;

            mat-icon[mat-card-avatar] {
              width: 40px;
              height: 40px;
              font-size: 24px;
              display: flex;
              align-items: center;
              justify-content: center;
              background: linear-gradient(135deg, #f97316 0%, #fb923c 100%);
              color: white;
            }
          }

          .metric-value {
            font-size: 2rem;
            font-weight: 600;
            color: #f97316;
            text-align: center;
            margin: 1rem 0;
          }

          .metric-dates {
            div {
              display: flex;
              align-items: center;
              gap: 0.5rem;
              color: #666;
              margin: 0.5rem 0;

              mat-icon {
                font-size: 18px;
                width: 18px;
                height: 18px;
              }
            }
          }

          .quality-display {
            display: flex;
            justify-content: center;
            gap: 0.25rem;
            margin: 1rem 0;

            mat-icon {
              font-size: 32px;
              width: 32px;
              height: 32px;
              color: #ffd700;

              &:not(.filled) {
                color: #ddd;
              }
            }
          }

          &.rewards-card {
            .rewards-list {
              display: flex;
              justify-content: space-around;
              padding: 1rem;

              .reward-item {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 0.5rem;

                mat-icon {
                  font-size: 48px;
                  width: 48px;
                  height: 48px;
                }

                span {
                  font-size: 1.5rem;
                  font-weight: 600;
                }
              }
            }
          }
        }
      }

      .session-info {
        mat-list-item {
          mat-icon {
            color: #f97316;
          }
        }
      }
    }

    mat-dialog-actions {
      padding: 1rem;
      border-top: 1px solid #e0e0e0;
    }
  `]
})
export class ResponseDetailDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<ResponseDetailDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: DialogData
  ) {
    console.log('Dialog opened with data:', data);
    console.log('Survey definition:', data.surveyDefinition);
    console.log('Response data:', data.response.response_data);
  }

  getFormattedResponses() {
    const responseData = this.data.response.response_data || {};
    const formattedResponses: any[] = [];

    // Si pas de définition, créer des questions basiques depuis les réponses
    if (!this.data.surveyDefinition || !this.data.surveyDefinition.pages) {
      console.warn('Pas de définition de sondage, création depuis les réponses');

      // Créer des questions depuis les clés de response_data
      Object.keys(responseData).forEach((key, index) => {
        formattedResponses.push({
          name: key,
          title: `Question ${key.replace('q', '')}`,
          type: 'text', // Type par défaut
          answer: responseData[key],
          answered: responseData[key] !== null && responseData[key] !== undefined && responseData[key] !== '',
          formattedAnswer: responseData[key] || 'Non répondu'
        });
      });

      return formattedResponses;
    }

    // Extraire les questions de la définition
    const surveyQuestions = this.extractQuestions(this.data.surveyDefinition);

    // Formatter chaque question avec sa réponse
    return surveyQuestions.map(question => {
      const answer = responseData[question.name];
      return {
        ...question,
        answer: answer,
        answered: answer !== null && answer !== undefined && answer !== '',
        formattedAnswer: this.formatAnswer(answer, question)
      };
    });
  }

  private extractQuestions(definition: any) {
    const questions: any[] = [];

    if (definition.pages) {
      definition.pages.forEach((page: any) => {
        if (page.elements) {
          page.elements.forEach((element: any) => {
            questions.push({
              name: element.name,
              title: element.title || element.name,
              type: element.type,
              choices: element.choices
            });
          });
        }
      });
    } else if (definition.elements) {
      definition.elements.forEach((element: any) => {
        questions.push({
          name: element.name,
          title: element.title || element.name,
          type: element.type,
          choices: element.choices
        });
      });
    }

    return questions;
  }

  private formatAnswer(answer: any, question: any): string {
    if (answer === null || answer === undefined || answer === '') {
      return 'Non répondu';
    }

    switch (question.type) {
      case 'radiogroup':
      case 'dropdown':
        if (question.choices) {
          const choice = question.choices.find((c: any) =>
            c.value === answer || c === answer
          );
          return choice?.text || answer.toString();
        }
        return answer.toString();

      case 'checkbox':
        if (Array.isArray(answer)) {
          return answer.join(', ');
        }
        return answer.toString();

      case 'rating':
        return `${answer} / 5`;

      case 'boolean':
        return answer ? 'Oui' : 'Non';

      default:
        if (typeof answer === 'object') {
          return JSON.stringify(answer, null, 2);
        }
        return answer.toString();
    }
  }

  getAnsweredCount(): number {
    const responses = this.getFormattedResponses();
    return responses.filter(r => r.answered).length;
  }

  getTotalQuestions(): number {
    return this.getFormattedResponses().length;
  }

  getStatusIcon(status: string): string {
    const icons: Record<string, string> = {
      'completed': 'check_circle',
      'in_progress': 'pending',
      'abandoned': 'cancel'
    };
    return icons[status] || 'help';
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      'completed': 'Complété',
      'in_progress': 'En cours',
      'abandoned': 'Abandonné'
    };
    return labels[status] || status;
  }

  getGenderLabel(gender?: string): string {
    if (!gender) return 'Non spécifié';
    const labels: Record<string, string> = {
      'M': 'Masculin',
      'F': 'Féminin',
      'male': 'Masculin',
      'female': 'Féminin'
    };
    return labels[gender] || gender;
  }

  getQuestionIcon(type: string): string {
    const icons: Record<string, string> = {
      'radiogroup': 'radio_button_checked',
      'dropdown': 'arrow_drop_down',
      'checkbox': 'check_box',
      'rating': 'star',
      'text': 'short_text',
      'comment': 'notes',
      'boolean': 'toggle_on',
      'matrix': 'grid_on'
    };
    return icons[type] || 'help_outline';
  }

  getQuestionTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      'radiogroup': 'Choix unique',
      'dropdown': 'Liste déroulante',
      'checkbox': 'Choix multiples',
      'rating': 'Évaluation',
      'text': 'Texte court',
      'comment': 'Texte long',
      'boolean': 'Oui/Non',
      'matrix': 'Matrice'
    };
    return labels[type] || type;
  }

  formatDuration(seconds?: number): string {
    if (!seconds) return 'N/A';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}min ${remainingSeconds}s`;
  }

  formatDate(date?: string): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('fr-FR');
  }

  parseUserAgent(userAgent?: string): string {
    if (!userAgent) return 'Navigateur inconnu';
    // Simplifié - vous pouvez utiliser une librairie comme ua-parser-js pour plus de détails
    if (userAgent.includes('Chrome')) return 'Google Chrome';
    if (userAgent.includes('Firefox')) return 'Mozilla Firefox';
    if (userAgent.includes('Safari')) return 'Safari';
    if (userAgent.includes('Edge')) return 'Microsoft Edge';
    return 'Navigateur';
  }

  exportResponse() {
    const exportData = {
      participant: {
        nom: `${this.data.response.user?.firstname} ${this.data.response.user?.lastname}`,
        email: this.data.response.user?.email,
        localisation: `${this.data.response.user?.city}, ${this.data.response.user?.country?.name}`
      },
      metriques: {
        statut: this.data.response.status,
        progression: `${(this.data.response.completion_percent * 100).toFixed(0)}%`,
        duree: this.formatDuration(this.data.response.duration_seconds),
        qualite: this.data.response.quality_score ?
          `${(this.data.response.quality_score * 100).toFixed(1)}%` : 'N/A'
      },
      reponses: this.getFormattedResponses().map(q => ({
        question: q.title,
        type: q.type,
        reponse: q.formattedAnswer
      })),
      dates: {
        debut: this.data.response.started_at,
        fin: this.data.response.completed_at
      }
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reponse-${this.data.response.id}-${Date.now()}.json`;
    link.click();
    window.URL.revokeObjectURL(url);
  }

  protected readonly Array = Array;
}
