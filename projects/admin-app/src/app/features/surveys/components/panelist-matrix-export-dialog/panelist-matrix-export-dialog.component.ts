// ================================================================
// PANELIST MATRIX EXPORT DIALOG COMPONENT
// Dialogue pour configurer et lancer l'export matriciel
// ================================================================
// Fichier: projects/admin-app/src/app/features/surveys/components/panelist-matrix-export-dialog/panelist-matrix-export-dialog.component.ts

import { Component, Inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';

import { SurveysService, PanelistMatrixExportOptions, PanelistMatrixExportInfo } from 'shared-services';

export interface PanelistMatrixExportDialogData {
  preselectedSurveyIds?: number[];
}

@Component({
  selector: 'admin-panelist-matrix-export-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    MatCheckboxModule,
    MatProgressSpinnerModule,
    MatProgressBarModule,
    MatChipsModule,
    MatDividerModule,
    MatTooltipModule
  ],
  template: `
    <div class="export-dialog">
      <!-- Header -->
      <div class="dialog-header">
        <div class="header-icon">
          <mat-icon>grid_view</mat-icon>
        </div>
        <div class="header-content">
          <h2 mat-dialog-title>Export Matriciel</h2>
          <p class="header-subtitle">Panélistes × Sondages</p>
        </div>
        <button mat-icon-button (click)="onCancel()" class="close-btn">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <mat-dialog-content>
        <!-- Loading State -->
        @if (isLoadingInfo()) {
          <div class="loading-state">
            <mat-spinner diameter="40"></mat-spinner>
            <p>Chargement des informations...</p>
          </div>
        } @else {
          <!-- Info Summary -->
          @if (exportInfo()) {
            <div class="info-summary">
              <div class="info-card">
                <mat-icon>poll</mat-icon>
                <div class="info-value">{{ exportInfo()!.summary.total_surveys }}</div>
                <div class="info-label">Sondages</div>
              </div>
              <div class="info-card">
                <mat-icon>help_outline</mat-icon>
                <div class="info-value">{{ exportInfo()!.summary.total_questions }}</div>
                <div class="info-label">Questions</div>
              </div>
              <div class="info-card">
                <mat-icon>people</mat-icon>
                <div class="info-value">{{ exportInfo()!.summary.total_panelists }}</div>
                <div class="info-label">Panélistes</div>
              </div>
              <div class="info-card">
                <mat-icon>check_circle</mat-icon>
                <div class="info-value">{{ exportInfo()!.summary.total_responses }}</div>
                <div class="info-label">Réponses</div>
              </div>
            </div>

            <!-- Estimation -->
            <div class="estimation-box">
              <mat-icon>table_chart</mat-icon>
              <div class="estimation-content">
                <span class="estimation-label">Taille estimée du fichier:</span>
                <span class="estimation-value">
                  {{ exportInfo()!.summary.estimated_rows }} lignes ×
                  {{ exportInfo()!.summary.estimated_columns }} colonnes
                </span>
              </div>
            </div>

            <!-- Surveys List -->
            <div class="surveys-list">
              <h4>Sondages inclus:</h4>
              <div class="surveys-chips">
                @for (survey of exportInfo()!.surveys; track survey.id) {
                  <mat-chip [matTooltip]="survey.question_count + ' questions, ' + survey.response_count + ' réponses'">
                    <mat-icon matChipAvatar>poll</mat-icon>
                    {{ survey.title | slice:0:30 }}{{ survey.title.length > 30 ? '...' : '' }}
                  </mat-chip>
                }
              </div>
            </div>
          }

          <mat-divider></mat-divider>

          <!-- Options -->
          <div class="export-options">
            <h4>Options d'export</h4>

            <!-- Format -->
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Format de fichier</mat-label>
              <mat-select [(ngModel)]="options.format">
                <mat-option value="xlsx">
                  <div class="format-option">
                    <mat-icon>table_chart</mat-icon>
                    <span>Excel (.xlsx)</span>
                    <span class="format-desc">Recommandé - En-têtes groupés</span>
                  </div>
                </mat-option>
                <mat-option value="csv">
                  <div class="format-option">
                    <mat-icon>description</mat-icon>
                    <span>CSV (.csv)</span>
                    <span class="format-desc">Compatible tous tableurs</span>
                  </div>
                </mat-option>
                <mat-option value="json">
                  <div class="format-option">
                    <mat-icon>code</mat-icon>
                    <span>JSON (.json)</span>
                    <span class="format-desc">Pour traitement programmatique</span>
                  </div>
                </mat-option>
              </mat-select>
            </mat-form-field>

            <!-- Checkboxes -->
            <div class="checkbox-options">
              <mat-checkbox [(ngModel)]="options.completed_only" color="primary">
                <div class="checkbox-content">
                  <span>Réponses complètes uniquement</span>
                  <span class="checkbox-hint">Exclure les réponses en cours ou abandonnées</span>
                </div>
              </mat-checkbox>

              <mat-checkbox [(ngModel)]="options.include_demographics" color="primary">
                <div class="checkbox-content">
                  <span>Inclure les données démographiques</span>
                  <span class="checkbox-hint">Pays, région, ville, profession, études, etc.</span>
                </div>
              </mat-checkbox>
            </div>
          </div>

          <!-- Format Info -->
          @if (options.format === 'xlsx') {
            <div class="format-info excel">
              <mat-icon>info</mat-icon>
              <div class="format-info-content">
                <strong>Format Excel recommandé</strong>
                <p>
                  Le fichier Excel contiendra 3 feuilles:
                </p>
                <ul>
                  <li><strong>Matrice:</strong> Données avec en-têtes groupés par sondage</li>
                  <li><strong>Légende:</strong> Correspondance colonnes → questions</li>
                  <li><strong>Résumé:</strong> Statistiques globales</li>
                </ul>
              </div>
            </div>
          }
        }
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button (click)="onCancel()">Annuler</button>
        <button mat-raised-button
                color="primary"
                (click)="onExport()"
                [disabled]="isExporting() || isLoadingInfo()">
          @if (isExporting()) {
            <mat-spinner diameter="20" class="btn-spinner"></mat-spinner>
            <span>Export en cours...</span>
          } @else {
            <mat-icon>download</mat-icon>
            <span>Télécharger</span>
          }
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .export-dialog {
      min-width: 500px;
      max-width: 600px;
    }

    .dialog-header {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 16px 24px;
      background: linear-gradient(135deg, #f97316 0%, #ea580c 100%);
      color: white;
      margin: -24px -24px 24px -24px;
      border-radius: 4px 4px 0 0;
    }

    .header-icon {
      width: 48px;
      height: 48px;
      background: rgba(255, 255, 255, 0.2);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .header-icon mat-icon {
      font-size: 28px;
      width: 28px;
      height: 28px;
    }

    .header-content {
      flex: 1;
    }

    .header-content h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
    }

    .header-subtitle {
      margin: 4px 0 0;
      opacity: 0.9;
      font-size: 14px;
    }

    .close-btn {
      color: white;
    }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 48px;
      gap: 16px;
      color: #6b7280;
    }

    .info-summary {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 16px;
    }

    .info-card {
      background: #f8fafc;
      border-radius: 12px;
      padding: 16px;
      text-align: center;
      border: 1px solid #e2e8f0;
    }

    .info-card mat-icon {
      color: #f97316;
      font-size: 24px;
      width: 24px;
      height: 24px;
    }

    .info-value {
      font-size: 24px;
      font-weight: 700;
      color: #1e293b;
      margin: 8px 0 4px;
    }

    .info-label {
      font-size: 12px;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .estimation-box {
      display: flex;
      align-items: center;
      gap: 12px;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      border-radius: 8px;
      padding: 12px 16px;
      margin-bottom: 16px;
    }

    .estimation-box mat-icon {
      color: #3b82f6;
    }

    .estimation-label {
      color: #64748b;
      font-size: 13px;
    }

    .estimation-value {
      font-weight: 600;
      color: #1e40af;
      margin-left: 8px;
    }

    .surveys-list {
      margin-bottom: 16px;
    }

    .surveys-list h4 {
      margin: 0 0 8px;
      font-size: 14px;
      font-weight: 600;
      color: #374151;
    }

    .surveys-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .export-options {
      margin-top: 16px;
    }

    .export-options h4 {
      margin: 0 0 16px;
      font-size: 14px;
      font-weight: 600;
      color: #374151;
    }

    .full-width {
      width: 100%;
    }

    .format-option {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .format-option mat-icon {
      color: #6b7280;
    }

    .format-desc {
      font-size: 12px;
      color: #9ca3af;
      margin-left: auto;
    }

    .checkbox-options {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-top: 16px;
    }

    .checkbox-content {
      display: flex;
      flex-direction: column;
    }

    .checkbox-content span:first-child {
      font-weight: 500;
    }

    .checkbox-hint {
      font-size: 12px;
      color: #6b7280;
      margin-top: 2px;
    }

    .format-info {
      display: flex;
      gap: 12px;
      padding: 16px;
      border-radius: 8px;
      margin-top: 16px;
    }

    .format-info.excel {
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
    }

    .format-info mat-icon {
      color: #16a34a;
      flex-shrink: 0;
    }

    .format-info-content strong {
      color: #166534;
    }

    .format-info-content p {
      margin: 8px 0;
      font-size: 13px;
      color: #166534;
    }

    .format-info-content ul {
      margin: 0;
      padding-left: 20px;
      font-size: 13px;
      color: #166534;
    }

    .format-info-content li {
      margin-bottom: 4px;
    }

    mat-dialog-actions {
      padding: 16px 24px;
      margin: 0 -24px -24px;
      border-top: 1px solid #e5e7eb;
    }

    .btn-spinner {
      margin-right: 8px;
    }
  `]
})
export class PanelistMatrixExportDialogComponent implements OnInit {
  isLoadingInfo = signal(false);
  isExporting = signal(false);
  exportInfo = signal<PanelistMatrixExportInfo | null>(null);

  options: PanelistMatrixExportOptions = {
    format: 'xlsx',
    completed_only: true,
    include_demographics: true
  };

  constructor(
    private dialogRef: MatDialogRef<PanelistMatrixExportDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: PanelistMatrixExportDialogData,
    private surveysService: SurveysService
  ) {}

  ngOnInit(): void {
    // Pré-sélectionner les sondages si fournis
    if (this.data?.preselectedSurveyIds?.length) {
      this.options.survey_ids = this.data.preselectedSurveyIds;
    }

    this.loadExportInfo();
  }

  private loadExportInfo(): void {
    this.isLoadingInfo.set(true);

    this.surveysService.getPanelistMatrixExportInfo(this.options.survey_ids).subscribe({
      next: (response) => {
        this.exportInfo.set(response.data);
        this.isLoadingInfo.set(false);
      },
      error: (error) => {
        console.error('❌ Erreur chargement info export:', error);
        this.isLoadingInfo.set(false);
      }
    });
  }

  onExport(): void {
    this.isExporting.set(true);

    this.surveysService.exportPanelistMatrix(this.options).subscribe({
      next: (blob) => {
        // Déterminer l'extension
        const format = this.options.format || 'xlsx';
        const extension = format;
        const mimeType = format === 'xlsx'
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : format === 'csv'
            ? 'text/csv'
            : 'application/json';

        // Nom de fichier
        const timestamp = new Date().toISOString().split('T')[0];
        const filename = `export-panelistes-matrix-${timestamp}.${extension}`;

        // Télécharger
        const url = window.URL.createObjectURL(new Blob([blob], { type: mimeType }));
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        window.URL.revokeObjectURL(url);

        this.isExporting.set(false);
        this.dialogRef.close({ success: true, filename });
      },
      error: (error) => {
        console.error('❌ Erreur export:', error);
        this.isExporting.set(false);
      }
    });
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}
