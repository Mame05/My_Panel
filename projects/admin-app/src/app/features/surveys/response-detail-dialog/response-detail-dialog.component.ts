// ================================================================
// RESPONSE DETAIL DIALOG - VERSION AMÉLIORÉE
// ================================================================
// Fichier: projects/admin-app/src/app/features/surveys/response-detail-dialog/response-detail-dialog.component.ts

import { Component, Inject, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';

interface DialogData {
  response: any;
  surveyDefinition?: any;
}

interface FormattedQuestion {
  name: string;
  title: string;
  type: string;
  answer: any;
  answered: boolean;
  choices?: any[];
  rateMax?: number;
}

@Component({
  selector: 'app-response-detail-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatDividerModule,
    MatTabsModule,
    MatTooltipModule,
    MatProgressBarModule
  ],
  templateUrl: './response-detail-dialog.component.html',
  styleUrls: ['./response-detail-dialog.component.scss']
})
export class ResponseDetailDialogComponent {

  // Signals
  activeTab = signal(0);

  // Computed
  formattedResponses = computed(() => this.getFormattedResponses());
  answeredCount = computed(() => this.formattedResponses().filter(q => q.answered).length);
  totalQuestions = computed(() => this.formattedResponses().length);
  completionPercent = computed(() => {
    const total = this.totalQuestions();
    return total > 0 ? Math.round((this.answeredCount() / total) * 100) : 0;
  });

  constructor(
    public dialogRef: MatDialogRef<ResponseDetailDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: DialogData
  ) {
    console.log('✅ Dialog opened with data:', data);
  }

  // ═══════════════════════════════════════════════════════════
  // 👤 INFORMATIONS UTILISATEUR
  // ═══════════════════════════════════════════════════════════

  getUserName(): string {
    const user = this.data.response.user;
    if (user) {
      return `${user.firstname || ''} ${user.lastname || ''}`.trim() || 'Utilisateur';
    }
    return 'Utilisateur';
  }

  getUserInitials(): string {
    const user = this.data.response.user;
    if (user?.firstname && user?.lastname) {
      return `${user.firstname[0]}${user.lastname[0]}`.toUpperCase();
    }
    return 'U';
  }

  getUserEmail(): string {
    return this.data.response.user?.email || 'Email non disponible';
  }

  getUserLocation(): string {
    const user = this.data.response.user;
    if (!user) return '';
    const parts = [user.city, user.country?.name].filter(Boolean);
    return parts.join(', ');
  }

  // ═══════════════════════════════════════════════════════════
  // 📊 MÉTRIQUES
  // ═══════════════════════════════════════════════════════════

  getStatus(): string {
    return this.data.response.status || 'unknown';
  }

  getStatusLabel(): string {
    const labels: Record<string, string> = {
      'completed': 'Complété',
      'in_progress': 'En cours',
      'abandoned': 'Abandonné'
    };
    return labels[this.getStatus()] || this.getStatus();
  }

  getStatusIcon(): string {
    const icons: Record<string, string> = {
      'completed': 'check_circle',
      'in_progress': 'pending',
      'abandoned': 'cancel'
    };
    return icons[this.getStatus()] || 'help';
  }

  getDuration(): string {
    const seconds = this.data.response.duration_seconds;
    if (!seconds) return 'N/A';
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return minutes > 0 ? `${minutes}m ${secs}s` : `${secs}s`;
  }

  getQualityScore(): number {
    return this.data.response.quality_score
      ? Math.round(this.data.response.quality_score * 100)
      : 0;
  }

  getQualityColor(): string {
    const score = this.getQualityScore();
    if (score >= 90) return 'excellent';
    if (score >= 70) return 'good';
    if (score >= 50) return 'average';
    return 'poor';
  }

  getPointsAwarded(): number {
    return this.data.response.points_awarded || 0;
  }

  getXpAwarded(): number {
    return this.data.response.xp_awarded || 0;
  }

  getCompletedDate(): string {
    const date = this.data.response.completed_at;
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getStartedDate(): string {
    const date = this.data.response.started_at;
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // ═══════════════════════════════════════════════════════════
  // 📝 EXTRACTION DES QUESTIONS/RÉPONSES
  // ═══════════════════════════════════════════════════════════

  private getFormattedResponses(): FormattedQuestion[] {
    const responseData = this.data.response.response_data || {};
    const formattedResponses: FormattedQuestion[] = [];

    // Si pas de définition, on infère les types
    if (!this.data.surveyDefinition?.pages) {
      Object.keys(responseData).forEach((key) => {
        const answer = responseData[key];
        formattedResponses.push({
          name: key,
          title: this.formatQuestionKey(key),
          type: this.detectType(answer),
          answer,
          answered: this.isAnswered(answer)
        });
      });
      return formattedResponses;
    }

    // Avec définition SurveyJS
    const surveyQuestions = this.extractQuestions(this.data.surveyDefinition);
    return surveyQuestions.map(question => ({
      ...question,
      answer: responseData[question.name],
      answered: this.isAnswered(responseData[question.name])
    }));
  }

  private extractQuestions(definition: any): any[] {
    const questions: any[] = [];

    const processElement = (element: any) => {
      if (!element?.name) return;

      // Ignorer les éléments visuels
      const ignoredTypes = ['html', 'image', 'panel', 'expression'];
      if (ignoredTypes.includes(element.type)) return;

      // Traiter les panels avec éléments
      if (element.type === 'paneldynamic' && element.templateElements) {
        element.templateElements.forEach((el: any) => processElement(el));
        return;
      }

      questions.push({
        name: element.name,
        title: element.title || element.name,
        type: element.type,
        choices: element.choices || element.items,
        rateMax: element.rateMax || element.rateCount || 5,
        rows: element.rows,
        columns: element.columns
      });
    };

    const pages = definition.pages || [];
    pages.forEach((page: any) => {
      (page.elements || []).forEach((element: any) => {
        if (element.type === 'panel' && element.elements) {
          element.elements.forEach((el: any) => processElement(el));
        } else {
          processElement(element);
        }
      });
    });

    // Fallback si pas de pages
    if (definition.elements) {
      definition.elements.forEach((element: any) => processElement(element));
    }

    return questions;
  }

  private detectType(value: any): string {
    if (value === null || value === undefined) return 'empty';
    if (typeof value === 'boolean') return 'boolean';
    if (typeof value === 'number') return 'text';

    if (Array.isArray(value)) {
      if (value.length > 0 && typeof value[0] === 'object') {
        if ('name' in value[0] && ('content' in value[0] || 'contentUrl' in value[0])) {
          return 'file';
        }
        return 'matrixdynamic';
      }
      return 'checkbox';
    }

    if (typeof value === 'string') {
      if (value.startsWith('data:image')) return 'signaturepad';
      return 'text';
    }

    if (typeof value === 'object') return 'matrix';

    return 'text';
  }

  private isAnswered(answer: any): boolean {
    if (answer === null || answer === undefined || answer === '') return false;
    if (Array.isArray(answer) && answer.length === 0) return false;
    if (typeof answer === 'object' && !Array.isArray(answer) && Object.keys(answer).length === 0) return false;
    return true;
  }

  private formatQuestionKey(key: string): string {
    return key
      .replace(/([a-z])(\d+)/gi, '$1 $2')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase());
  }

  // ═══════════════════════════════════════════════════════════
  // 🎨 HELPERS D'AFFICHAGE
  // ═══════════════════════════════════════════════════════════

  isArray(value: any): boolean {
    return Array.isArray(value);
  }

  isObject(value: any): boolean {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  isBoolean(value: any): boolean {
    return typeof value === 'boolean';
  }

  isNumber(value: any): boolean {
    return typeof value === 'number' && !isNaN(value);
  }

  // Rating
  getRatingScale(question: FormattedQuestion): number[] {
    const max = question.rateMax || 5;
    return Array.from({ length: max }, (_, i) => i + 1);
  }

  getRatingMax(question: FormattedQuestion): number {
    return question.rateMax || 5;
  }

  // Matrix
  isMatrixType(question: FormattedQuestion): boolean {
    return ['matrix', 'matrixdropdown', 'matrixdynamic'].includes(question.type);
  }

  getMatrixColumns(rows: any[]): string[] {
    if (!rows || rows.length === 0) return [];
    const cols = new Set<string>();
    rows.forEach(row => Object.keys(row || {}).forEach(k => cols.add(k)));
    return Array.from(cols);
  }

  formatMatrixCell(value: any): string {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
    if (Array.isArray(value)) return value.join(', ');
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  // Objects
  getObjectEntries(obj: any): { key: string; value: string }[] {
    if (!obj || typeof obj !== 'object') return [];
    return Object.entries(obj).map(([key, value]) => ({
      key: this.formatQuestionKey(key),
      value: this.formatValue(value)
    }));
  }

  formatValue(value: any): string {
    if (value === null || value === undefined) return 'N/A';
    if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
    if (Array.isArray(value)) return value.join(', ');
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  // Files
  isFileType(question: FormattedQuestion): boolean {
    return question.type === 'file';
  }

  hasFiles(answer: any): boolean {
    return Array.isArray(answer) && answer.length > 0;
  }

  getFiles(answer: any): any[] {
    return Array.isArray(answer) ? answer : [];
  }

  formatFileSize(size: number | undefined): string {
    if (!size) return '';
    if (size < 1024) return `${size} o`;
    const kb = size / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} Ko`;
    return `${(kb / 1024).toFixed(1)} Mo`;
  }

  // Signature
  isSignatureType(question: FormattedQuestion): boolean {
    return question.type === 'signaturepad';
  }

  isSignatureValue(val: any): boolean {
    return typeof val === 'string' && val.startsWith('data:image');
  }

  // Ranking
  isRankingType(question: FormattedQuestion): boolean {
    return question.type === 'ranking';
  }

  // Image Picker
  isImagePickerType(question: FormattedQuestion): boolean {
    return question.type === 'imagepicker';
  }

  getImagePickerValues(question: FormattedQuestion): any[] {
    const answer = question.answer;
    if (!question.choices || !answer) return [];

    const answers = Array.isArray(answer) ? answer : [answer];
    return answers.map((val: any) => {
      const choice = question.choices?.find((c: any) =>
        (typeof c === 'string' ? c : c.value) === val
      );

      if (typeof choice === 'string') {
        return { value: choice, text: choice };
      }

      return {
        value: choice?.value || val,
        text: choice?.text || val,
        imageLink: choice?.imageLink
      };
    });
  }

  // ═══════════════════════════════════════════════════════════
  // 📤 EXPORT
  // ═══════════════════════════════════════════════════════════

  exportData(): void {
    const responses = this.formattedResponses().map(q => ({
      question: q.title,
      type: q.type,
      reponse: q.answered ? q.answer : 'Non répondu'
    }));

    const exportData = {
      id: this.data.response.id,
      participant: {
        nom: this.getUserName(),
        email: this.getUserEmail(),
        localisation: this.getUserLocation()
      },
      metriques: {
        statut: this.getStatusLabel(),
        duree: this.getDuration(),
        qualite: `${this.getQualityScore()}%`,
        points: this.getPointsAwarded(),
        xp: this.getXpAwarded(),
        date_debut: this.getStartedDate(),
        date_fin: this.getCompletedDate()
      },
      reponses: responses,
      export_date: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reponse_${this.data.response.id}_${this.getUserName().replace(/\s+/g, '_')}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  close(): void {
    this.dialogRef.close();
  }
}
