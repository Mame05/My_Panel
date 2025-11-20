// ================================================================
// RESPONSE DETAIL DIALOG - VERSION FULL SURVEYJS
// ================================================================

import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';

interface DialogData {
  response: any;
  surveyDefinition?: any;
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
    MatDividerModule
  ],
  template: `
    <div class="dialog-container">
      <!-- HEADER -->
      <div class="dialog-header">
        <div class="header-left">
          <div class="user-avatar">
            {{ getUserInitials() }}
          </div>
          <div class="user-info">
            <h2>{{ getUserName() }}</h2>
            <p>{{ data.response.user?.email }}</p>
          </div>
        </div>

        <button mat-icon-button mat-dialog-close class="close-btn">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <!-- CONTENU -->
      <mat-dialog-content class="dialog-content">
        @if (getFormattedResponses().length > 0) {
          <div class="responses-list">
            @for (question of getFormattedResponses(); track question.name; let last = $last) {
              <div class="response-item">
                <!-- QUESTION -->
                <div class="question">
                  <span class="question-number">Q{{ $index + 1 }}</span>
                  <span class="question-text">{{ question.title }}</span>
                </div>

                <!-- RÉPONSE -->
                <div class="answer">
                  <!-- Non répondu -->
                  @if (!question.answered) {
                    <div class="answer-empty">
                      <mat-icon>block</mat-icon>
                      <span>Non répondu</span>
                    </div>
                  }

                  <!-- FILE -->
                  @else if (isFileType(question) && hasFiles(question.answer)) {
                    <div class="answer-files">
                      @for (file of getFiles(question.answer); track file.name) {
                        <div class="file-item">
                          <mat-icon>attach_file</mat-icon>
                          <div class="file-meta">
                            <div class="file-name">{{ file.name || 'Fichier' }}</div>
                            <div class="file-extra">
                              <span *ngIf="file.type">{{ file.type }}</span>
                              <span *ngIf="file.size">• {{ formatFileSize(file.size) }}</span>
                            </div>
                          </div>
                        </div>
                      }
                    </div>
                  }

                  <!-- IMAGE PICKER -->
                  @else if (isImagePickerType(question)) {
                    <div class="answer-imagepicker">
                      @for (opt of getImagePickerValues(question); track opt.value) {
                        <div class="imagepicker-item">
                          <img
                            *ngIf="opt.imageLink"
                            [src]="opt.imageLink"
                            [alt]="opt.text || opt.value"
                          />
                          <span>{{ opt.text || opt.value }}</span>
                        </div>
                      }
                    </div>
                  }

                  <!-- SIGNATURE PAD -->
                  @else if (isSignatureType(question) && isSignatureValue(question.answer)) {
                    <div class="answer-signature">
                      <img [src]="question.answer" alt="Signature" />
                    </div>
                  }

                  <!-- RANKING -->
                  @else if (isRankingType(question) && isArray(question.answer)) {
                    <ol class="answer-ranking">
                      @for (val of question.answer; track val) {
                        <li>{{ val }}</li>
                      }
                    </ol>
                  }

                  <!-- ARRAY (checkbox, tagbox, etc.) -->
                  @else if (isArray(question.answer)) {
                    <div class="answer-chips">
                      @for (val of question.answer; track val) {
                        <mat-chip>
                          <mat-icon>check</mat-icon>
                          {{ val }}
                        </mat-chip>
                      }
                    </div>
                  }

                  <!-- BOOLEAN -->
                  @else if (isBoolean(question.answer)) {
                    <div class="answer-boolean">
                      <mat-icon [class.yes]="question.answer" [class.no]="!question.answer">
                        {{ question.answer ? 'check_circle' : 'cancel' }}
                      </mat-icon>
                      <span>{{ question.answer ? 'Oui' : 'Non' }}</span>
                    </div>
                  }

                  <!-- RATING -->
                  @else if (question.type === 'rating' && isNumber(question.answer)) {
                    <div class="answer-rating">
                      @for (star of getRatingScale(question); track star) {
                        <mat-icon [class.filled]="star <= question.answer">
                          {{ star <= question.answer ? 'star' : 'star_outline' }}
                        </mat-icon>
                      }
                      <span>{{ question.answer }}/{{ getRatingMax(question) }}</span>
                    </div>
                  }

                  <!-- MATRIX / MATRIXDROPDOWN / MATRIXDYNAMIC -->
                  @else if (isMatrixType(question) && question.answer) {
                    <!-- matrix dynamic = array de lignes -->
                    @if (isArray(question.answer) && question.answer.length > 0 && isObject(question.answer[0])) {
                      <div class="answer-matrix">
                        <table>
                          <thead>
                            <tr>
                              <th>#</th>
                              @for (col of getMatrixColumns(question.answer); track col) {
                                <th>{{ col }}</th>
                              }
                            </tr>
                          </thead>
                          <tbody>
                            @for (row of question.answer; track row; let rowIndex = $index) {
                              <tr>
                                <td>{{ rowIndex + 1 }}</td>
                                @for (col of getMatrixColumns(question.answer); track col) {
                                  <td>{{ formatMatrixCell(row[col]) }}</td>
                                }
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>
                    }
                    <!-- matrix simple = objet {row: value} -->
                    @else if (isObject(question.answer)) {
                      <div class="answer-matrix">
                        <table>
                          <tbody>
                            @for (row of getObjectEntries(question.answer); track row.key) {
                              <tr>
                                <th>{{ row.key }}</th>
                                <td>{{ row.value }}</td>
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>
                    }
                    @else {
                      <div class="answer-text">
                        {{ question.answer }}
                      </div>
                    }
                  }

                  <!-- OBJET (multipletext, JSON, expression complexes) -->
                  @else if (isObject(question.answer)) {
                    <div class="answer-object">
                      @for (item of getObjectEntries(question.answer); track item.key) {
                        <div class="object-item">
                          <span class="object-key">{{ item.key }}:</span>
                          <span class="object-value">{{ item.value }}</span>
                        </div>
                      }
                    </div>
                  }

                  <!-- TEXTE / NUMÉRIQUE / EXPRESSION -->
                  @else {
                    <div class="answer-text">
                      {{ question.answer }}
                    </div>
                  }
                </div>
              </div>

              @if (!last) {
                <mat-divider></mat-divider>
              }
            }
          </div>
        } @else {
          <div class="no-responses">
            <mat-icon>inbox</mat-icon>
            <p>Aucune réponse disponible</p>
          </div>
        }
      </mat-dialog-content>

      <!-- FOOTER -->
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
    :host {
      display: block;
      width: 100%;
      max-width: 100%;
    }

    .dialog-container {
      width: 100%;
      max-width: 100%;
      display: flex;
      flex-direction: column;
    }

    /* HEADER */
    .dialog-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.5rem;
      background: linear-gradient(135deg, #f97316, #ea580c);
      color: white;
      margin: -24px -24px 0;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .user-avatar {
      width: 56px;
      height: 56px;
      border-radius: 12px;
      background: rgba(255,255,255,0.2);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.25rem;
      font-weight: 700;
      border: 2px solid rgba(255,255,255,0.4);
    }

    .user-info h2 {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 600;
    }

    .user-info p {
      margin: 0.25rem 0 0;
      font-size: 0.875rem;
      opacity: 0.9;
    }

    .close-btn {
      color: white;
    }

    /* CONTENU */
    .dialog-content {
      overflow-y: auto;
      padding: 0 !important;
      max-height: 65vh;
    }

    .responses-list {
      padding: 1.5rem;
    }

    .response-item {
      margin-bottom: 1.5rem;
    }

    .question {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
    }

    .question-number {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      background: #f97316;
      color: white;
      border-radius: 8px;
      font-size: 0.875rem;
      font-weight: 700;
      flex-shrink: 0;
    }

    .question-text {
      font-weight: 600;
      color: #2d3748;
      font-size: 0.9375rem;
      line-height: 1.5;
      flex: 1;
    }

    .answer {
      margin-left: 2.75rem;
    }

    .answer-empty {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1rem;
      background: #f3f4f6;
      border-radius: 8px;
      color: #9ca3af;
      font-style: italic;
    }

    .answer-empty mat-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
    }

    .answer-text {
      padding: 0.75rem 1rem;
      background: #f8f9fa;
      border-radius: 8px;
      color: #2d3748;
      line-height: 1.6;
      border-left: 3px solid #f97316;
      white-space: pre-wrap;
      word-break: break-word;
    }

    /* CHIPS (checkbox / tagbox / array) */
    .answer-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .answer-chips mat-chip {
      background: #fff5f0 !important;
      color: #c2410c !important;
      border: 1px solid #fed7aa;
      display: flex;
      align-items: center;
      gap: 0.25rem;
    }

    .answer-chips mat-chip mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      color: #10b981;
    }

    /* BOOLEAN */
    .answer-boolean {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem 1rem;
      background: #f8f9fa;
      border-radius: 8px;
      border-left: 3px solid #f97316;
    }

    .answer-boolean mat-icon {
      font-size: 32px;
      width: 32px;
      height: 32px;
    }

    .answer-boolean mat-icon.yes {
      color: #10b981;
    }

    .answer-boolean mat-icon.no {
      color: #ef4444;
    }

    .answer-boolean span {
      font-size: 1.125rem;
      font-weight: 600;
      color: #2d3748;
    }

    /* RATING */
    .answer-rating {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem 1rem;
      background: #f8f9fa;
      border-radius: 8px;
      border-left: 3px solid #f97316;
    }

    .answer-rating mat-icon {
      font-size: 28px;
      width: 28px;
      height: 28px;
      color: #fbbf24;
    }

    .answer-rating mat-icon:not(.filled) {
      color: #d1d5db;
    }

    .answer-rating span {
      font-size: 1.125rem;
      font-weight: 600;
      color: #4b5563;
      margin-left: 0.5rem;
    }

    /* OBJET / MULTIPLETEXT */
    .answer-object {
      padding: 0.75rem 1rem;
      background: #f8f9fa;
      border-radius: 8px;
      border-left: 3px solid #f97316;
    }

    .object-item {
      display: flex;
      gap: 0.5rem;
      padding: 0.25rem 0;
    }

    .object-key {
      font-weight: 600;
      color: #6b7280;
      min-width: 120px;
    }

    .object-value {
      color: #2d3748;
      flex: 1;
      word-break: break-word;
    }

    /* FILES */
    .answer-files {
      padding: 0.75rem 1rem;
      background: #f8f9fa;
      border-radius: 8px;
      border-left: 3px solid #f97316;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .file-item {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .file-item mat-icon {
      font-size: 20px;
    }

    .file-name {
      font-weight: 600;
      color: #111827;
    }

    .file-extra {
      font-size: 0.75rem;
      color: #6b7280;
    }

    /* IMAGE PICKER */
    .answer-imagepicker {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .imagepicker-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.25rem;
      padding: 0.5rem;
      border-radius: 8px;
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      min-width: 90px;
    }

    .imagepicker-item img {
      width: 60px;
      height: 60px;
      object-fit: cover;
      border-radius: 6px;
    }

    .imagepicker-item span {
      font-size: 0.75rem;
      text-align: center;
    }

    /* SIGNATURE PAD */
    .answer-signature {
      padding: 0.75rem 1rem;
      background: #f8f9fa;
      border-radius: 8px;
      border-left: 3px solid #f97316;
    }

    .answer-signature img {
      max-width: 100%;
      max-height: 200px;
      border-radius: 8px;
      border: 1px solid #e5e7eb;
      background: white;
    }

    /* RANKING */
    .answer-ranking {
      margin: 0;
      padding-left: 1.5rem;
    }

    .answer-ranking li {
      margin-bottom: 0.25rem;
      color: #374151;
    }

    /* MATRIX */
    .answer-matrix {
      padding: 0.75rem 1rem;
      background: #f8f9fa;
      border-radius: 8px;
      border-left: 3px solid #f97316;
      overflow-x: auto;
    }

    .answer-matrix table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.875rem;
    }

    .answer-matrix th,
    .answer-matrix td {
      border: 1px solid #e5e7eb;
      padding: 0.4rem 0.5rem;
      text-align: left;
    }

    .answer-matrix th {
      background: #f3f4f6;
      font-weight: 600;
      white-space: nowrap;
    }

    mat-divider {
      margin: 1.5rem 0;
      opacity: 0.1;
    }

    /* EMPTY STATE */
    .no-responses {
      text-align: center;
      padding: 4rem 2rem;
      color: #a0aec0;
    }

    .no-responses mat-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      margin-bottom: 1rem;
      opacity: 0.5;
    }

    /* FOOTER */
    mat-dialog-actions {
      padding: 1rem 1.5rem;
      border-top: 1px solid #e2e8f0;
      background: #f8f9fa;
      margin: 0 -24px -24px;
    }

    mat-dialog-actions button mat-icon {
      margin-right: 0.5rem;
    }

    /* SCROLLBAR */
    .dialog-content::-webkit-scrollbar {
      width: 8px;
    }

    .dialog-content::-webkit-scrollbar-track {
      background: #f1f5f9;
    }

    .dialog-content::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 4px;
    }

    .dialog-content::-webkit-scrollbar-thumb:hover {
      background: #94a3b8;
    }

    /* RESPONSIVE */
    @media (max-width: 768px) {
      .dialog-container {
        width: 100%;
        max-width: 100%;
      }

      .answer {
        margin-left: 0;
      }
    }
  `]
})
export class ResponseDetailDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<ResponseDetailDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: DialogData
  ) {
    console.log('✅ Dialog opened with data:', data);
  }

  // ───────────────────────────────── USER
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

  // ───────────────────────────────── QUESTIONS & RÉPONSES
  getFormattedResponses() {
    const responseData = this.data.response.response_data || {};
    const formattedResponses: any[] = [];

    if (!this.data.surveyDefinition || !this.data.surveyDefinition.pages) {
      // Pas de définition → on infère le type
      Object.keys(responseData).forEach((key) => {
        const answer = responseData[key];
        const detectedType = this.detectType(answer);
        formattedResponses.push({
          name: key,
          title: this.formatQuestionKey(key),
          type: detectedType,
          answer,
          answered: this.isAnswered(answer)
        });
      });
      return formattedResponses;
    }

    const surveyQuestions = this.extractQuestions(this.data.surveyDefinition);

    return surveyQuestions.map(question => {
      const answer = responseData[question.name];
      return {
        ...question,
        answer,
        answered: this.isAnswered(answer)
      };
    });
  }

  private extractQuestions(definition: any) {
    const questions: any[] = [];

    const pushElement = (element: any) => {
      if (!element || !element.name) return;
      // On ignore les éléments purement visuels
      if (['html', 'image', 'panel', 'paneldynamic'].includes(element.type)) return;

      questions.push({
        name: element.name,
        title: element.title || element.name,
        type: element.type,
        choices: element.choices,
        rateMax: element.rateMax,
      });
    };

    if (definition.pages) {
      definition.pages.forEach((page: any) => {
        if (page.elements) {
          page.elements.forEach((element: any) => pushElement(element));
        }
      });
    } else if (definition.elements) {
      definition.elements.forEach((element: any) => pushElement(element));
    }

    return questions;
  }

  // Détection automatique pour les réponses sans définition
  private detectType(value: any): string {
    if (value === null || value === undefined) return 'empty';
    if (typeof value === 'boolean') return 'boolean';
    if (typeof value === 'number') return 'number';

    if (Array.isArray(value)) {
      if (value.length > 0 && typeof value[0] === 'object') {
        // Fichiers ?
        if ('name' in value[0] && ('content' in value[0] || 'contentUrl' in value[0])) {
          return 'file';
        }
        // Matrix dynamic ?
        return 'matrixdynamic';
      }
      return 'checkbox';
    }

    if (typeof value === 'string') {
      if (this.isSignatureValue(value)) return 'signaturepad';
      return 'text';
    }

    if (typeof value === 'object') {
      return 'object';
    }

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

  // ───────────────────────────────── TYPE HELPERS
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

  // FILE
  isFileType(question: any): boolean {
    return question.type === 'file';
  }

  hasFiles(answer: any): boolean {
    if (!answer) return false;
    if (Array.isArray(answer)) return answer.length > 0;
    return typeof answer === 'object';
  }

  getFiles(answer: any): any[] {
    if (!answer) return [];
    if (Array.isArray(answer)) return answer;
    return [answer];
  }

  formatFileSize(size: number | undefined): string {
    if (!size || size <= 0) return '';
    if (size < 1024) return `${size} o`;
    const kb = size / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} Ko`;
    const mb = kb / 1024;
    return `${mb.toFixed(1)} Mo`;
  }

  // IMAGE PICKER
  isImagePickerType(question: any): boolean {
    return question.type === 'imagepicker';
  }

  getImagePickerValues(question: any): { value: string; text?: string; imageLink?: string }[] {
    const answer = question.answer;
    if (!question.choices || !answer) return [];

    const answers = Array.isArray(answer) ? answer : [answer];

    return answers.map((val: any) => {
      const choice = question.choices.find((c: any) => {
        if (typeof c === 'string') return c === val;
        return c.value === val;
      });

      if (!choice) {
        return { value: String(val), text: String(val) };
      }

      if (typeof choice === 'string') {
        return { value: choice, text: choice };
      }

      return {
        value: choice.value ?? choice.text ?? String(val),
        text: choice.text ?? choice.value ?? String(val),
        imageLink: choice.imageLink
      };
    });
  }

  // SIGNATURE
  isSignatureType(question: any): boolean {
    return question.type === 'signaturepad';
  }

  isSignatureValue(val: any): boolean {
    return typeof val === 'string' && val.startsWith('data:image');
  }

  // RANKING
  isRankingType(question: any): boolean {
    return question.type === 'ranking';
  }

  // RATING
  getRatingMax(question: any): number {
    return question.rateMax || 5;
  }

  getRatingScale(question: any): number[] {
    const max = this.getRatingMax(question);
    return Array.from({ length: max }, (_, i) => i + 1);
  }

  // MATRIX
  isMatrixType(question: any): boolean {
    return ['matrix', 'matrixdropdown', 'matrixdynamic', 'matrixdetail'].includes(question.type);
  }

  getMatrixColumns(rows: any[]): string[] {
    if (!rows || rows.length === 0) return [];
    const colsSet = new Set<string>();
    rows.forEach(row => {
      Object.keys(row || {}).forEach(k => colsSet.add(k));
    });
    return Array.from(colsSet);
  }

  formatMatrixCell(value: any): string {
    if (value === null || value === undefined) return '';
    if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
    if (Array.isArray(value)) return value.join(', ');
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  // OBJETS (multipletext, JSON, etc.)
  getObjectEntries(obj: any): { key: string; value: string }[] {
    if (!obj || typeof obj !== 'object') return [];
    return Object.entries(obj).map(([key, value]) => ({
      key: this.formatObjectKey(key),
      value: this.formatObjectValue(value)
    }));
  }

  private formatObjectKey(key: string): string {
    return key
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase());
  }

  private formatObjectValue(value: any): string {
    if (value === null || value === undefined) return 'N/A';
    if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
    if (Array.isArray(value)) return value.join(', ');
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  // ───────────────────────────────── EXPORT
  exportData(): void {
    const responses = this.getFormattedResponses().map(q => ({
      question: q.title,
      type: q.type,
      reponse: this.formatExportAnswer(q)
    }));

    const dataToExport = {
      participant: {
        nom: this.getUserName(),
        email: this.data.response.user?.email
      },
      reponses: responses,
      exportDate: new Date().toISOString()
    };

    const blob = new Blob(
      [JSON.stringify(dataToExport, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reponse_${this.data.response.id}_${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private formatExportAnswer(question: any): any {
    if (!question.answered) return 'Non répondu';

    if (this.isBoolean(question.answer)) {
      return question.answer ? 'Oui' : 'Non';
    }

    return question.answer;
  }
}
