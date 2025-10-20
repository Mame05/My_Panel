// ================================================================
// COMPONENT - ANALYSIS EDIT
// projects/admin-app/src/app/features/survey-analysis/components/analysis-edit/analysis-edit.component.ts
// ================================================================

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MarkdownModule } from 'ngx-markdown';
import Swal from 'sweetalert2';

import { SurveyAnalysisService } from '../../services/survey-analysis.service';
import { SurveyAnalysis, UpdateAnalysisDto } from '../../models/survey-analysis.model';

@Component({
  selector: 'app-analysis-edit',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatTabsModule,
    MatTooltipModule,
    MarkdownModule
  ],
  templateUrl: './analysis-edit.component.html',
  styleUrls: ['./analysis-edit.component.scss']
})
export class AnalysisEditComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private analysisService = inject(SurveyAnalysisService);

  // Signals
  analysis = signal<SurveyAnalysis | null>(null);
  loading = signal(true);
  saving = signal(false);
  previewMode = signal<'edit' | 'preview'>('edit');

  // Form
  editForm!: FormGroup;

  // Expose pour le template
  get hasChanges(): boolean {
    return this.editForm?.dirty || false;
  }

  ngOnInit(): void {
    this.initForm();

    const id = this.route.snapshot.params['id'];
    if (id) {
      this.loadAnalysis(+id);
    }
  }

  // ===== INITIALISATION =====

  private initForm(): void {
    this.editForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(255)]],
      content: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(5000)]]
    });
  }

  // ===== CHARGEMENT =====

  private async loadAnalysis(id: number): Promise<void> {
    this.loading.set(true);

    try {
      const analysis = await this.analysisService.getOne(id).toPromise();
      if (analysis) {
        this.analysis.set(analysis);
        this.editForm.patchValue({
          title: analysis.title,
          content: analysis.content
        });
      }
    } catch (error) {
      console.error('Erreur chargement analyse:', error);
      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: 'Impossible de charger l\'analyse'
      });
      this.router.navigate(['/survey-analysis']);
    } finally {
      this.loading.set(false);
    }
  }

  // ===== ACTIONS =====

  async save(): Promise<void> {
    if (this.editForm.invalid) {
      Object.keys(this.editForm.controls).forEach(key => {
        this.editForm.get(key)?.markAsTouched();
      });

      Swal.fire({
        icon: 'warning',
        title: 'Formulaire invalide',
        text: 'Veuillez corriger les erreurs avant de sauvegarder'
      });
      return;
    }

    const analysis = this.analysis();
    if (!analysis) return;

    const dto: UpdateAnalysisDto = {
      title: this.editForm.value.title,
      content: this.editForm.value.content
    };

    this.saving.set(true);

    try {
      const updated = await this.analysisService.update(analysis.id, dto).toPromise();

      if (updated) {
        this.analysis.set(updated);
        this.editForm.markAsPristine();

        await Swal.fire({
          icon: 'success',
          title: 'Analyse sauvegardée !',
          text: 'Les modifications ont été enregistrées',
          timer: 2000,
          showConfirmButton: false
        });

        this.router.navigate(['/survey-analysis', analysis.id]);
      }
    } catch (error: any) {
      console.error('Erreur sauvegarde:', error);

      let errorMessage = 'Impossible de sauvegarder l\'analyse';
      if (error.error?.message) {
        errorMessage = error.error.message;
      }

      Swal.fire({
        icon: 'error',
        title: 'Erreur de sauvegarde',
        text: errorMessage
      });
    } finally {
      this.saving.set(false);
    }
  }

  async cancel(): Promise<void> {
    if (this.hasChanges) {
      const result = await Swal.fire({
        title: 'Modifications non sauvegardées',
        text: 'Voulez-vous vraiment quitter sans sauvegarder ?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Quitter sans sauvegarder',
        cancelButtonText: 'Continuer l\'édition',
        confirmButtonColor: '#ef4444'
      });

      if (!result.isConfirmed) return;
    }

    const analysis = this.analysis();
    if (analysis) {
      this.router.navigate(['/survey-analysis', analysis.id]);
    } else {
      this.router.navigate(['/survey-analysis']);
    }
  }

  togglePreview(): void {
    this.previewMode.set(this.previewMode() === 'edit' ? 'preview' : 'edit');
  }

  // ===== HELPERS =====

  getErrorMessage(fieldName: string): string {
    const control = this.editForm.get(fieldName);
    if (!control) return '';

    if (control.hasError('required')) {
      return 'Ce champ est obligatoire';
    }

    if (control.hasError('minlength')) {
      const minLength = control.errors?.['minlength']?.requiredLength;
      return `Minimum ${minLength} caractères`;
    }

    if (control.hasError('maxlength')) {
      const maxLength = control.errors?.['maxlength']?.requiredLength;
      return `Maximum ${maxLength} caractères`;
    }

    return '';
  }

  get characterCount(): number {
    return this.editForm.get('content')?.value?.length || 0;
  }

  get maxCharacters(): number {
    return 5000;
  }

  get characterCountColor(): string {
    const count = this.characterCount;
    const max = this.maxCharacters;
    const percentage = (count / max) * 100;

    if (percentage >= 90) return 'var(--error)';
    if (percentage >= 75) return 'var(--warning)';
    return 'var(--text-secondary)';
  }

  // Helpers pour le template
  insertMarkdown(type: 'bold' | 'italic' | 'heading' | 'list' | 'link'): void {
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    const currentContent = this.editForm.get('content')?.value || '';

    let newText = '';
    let cursorOffset = 0;

    switch (type) {
      case 'bold':
        newText = `**${selectedText || 'texte en gras'}**`;
        cursorOffset = selectedText ? 0 : -2;
        break;
      case 'italic':
        newText = `*${selectedText || 'texte en italique'}*`;
        cursorOffset = selectedText ? 0 : -1;
        break;
      case 'heading':
        newText = `## ${selectedText || 'Titre'}`;
        cursorOffset = selectedText ? 0 : -6;
        break;
      case 'list':
        newText = `\n- ${selectedText || 'Élément de liste'}`;
        cursorOffset = selectedText ? 0 : -17;
        break;
      case 'link':
        newText = `[${selectedText || 'texte du lien'}](url)`;
        cursorOffset = -1;
        break;
    }

    const before = currentContent.substring(0, start);
    const after = currentContent.substring(end);
    const updatedContent = before + newText + after;

    this.editForm.patchValue({ content: updatedContent });
    this.editForm.markAsDirty();

    // Repositionner le curseur
    setTimeout(() => {
      const newPosition = start + newText.length + cursorOffset;
      textarea.focus();
      textarea.setSelectionRange(newPosition, newPosition);
    });
  }
}
