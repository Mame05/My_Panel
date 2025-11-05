// ========================================================================
// COMPOSANT - SurveyImageUploadComponent
// projects/admin-app/src/app/features/surveys/components/survey-image-upload.component.ts
// ========================================================================

import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SurveysService } from 'shared-services';

@Component({
  selector: 'admin-survey-image-upload',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ],
  template: `
    <div class="survey-image-upload">
      <!-- Preview -->
      <div class="image-preview" [class.has-image]="imageUrl()">
        @if (imageUrl()) {
          <img [src]="imageUrl()!" [alt]="label" />
        } @else {
          <div class="placeholder">
            <mat-icon>image</mat-icon>
            <span>{{ label }}</span>
          </div>
        }

        <!-- Loading overlay -->
        @if (uploading()) {
          <div class="loading-overlay">
            <mat-spinner diameter="40"></mat-spinner>
          </div>
        }

        <!-- Hover overlay -->
        @if (imageUrl() && !uploading() && !disabled) {
          <div class="hover-overlay" (click)="triggerFileInput()">
            <mat-icon>photo_camera</mat-icon>
            <span>Changer</span>
          </div>
        }
      </div>

      <!-- Actions -->
      <div class="image-actions">
        <button
          mat-raised-button
          color="primary"
          (click)="triggerFileInput()"
          [disabled]="uploading() || disabled">
          <mat-icon>{{ imageUrl() ? 'edit' : 'add_photo_alternate' }}</mat-icon>
          {{ imageUrl() ? 'Changer' : 'Ajouter' }}
        </button>

        @if (imageUrl()) {
          <button
            mat-button
            color="warn"
            (click)="deleteImage()"
            [disabled]="uploading() || disabled">
            <mat-icon>delete</mat-icon>
            Supprimer
          </button>
        }
      </div>

      <!-- File input -->
      <input
        #fileInput
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        (change)="onFileSelected($event)"
        style="display: none" />

      <!-- Info -->
      @if (showInfo) {
        <div class="image-info">
          <mat-icon>info</mat-icon>
          <span>Formats : JPG, PNG, WEBP, GIF • Max 5MB • Recommandé : 1200x630px</span>
        </div>
      }
    </div>
  `,
  styles: [`
    .survey-image-upload {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .image-preview {
      position: relative;
      width: 100%;
      height: 300px;
      border-radius: 12px;
      border: 2px dashed #e0e0e0;
      overflow: hidden;
      background: #f5f5f5;
      transition: all 0.3s;

      &.has-image {
        border: 2px solid #e0e0e0;
      }

      &:hover {
        border-color: #f97316;
      }

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      .placeholder {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12px;
        color: #9ca3af;

        mat-icon {
          font-size: 64px;
          width: 64px;
          height: 64px;
        }

        span {
          font-size: 14px;
          font-weight: 500;
        }
      }

      .loading-overlay {
        position: absolute;
        inset: 0;
        background: rgba(255, 255, 255, 0.9);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10;
      }

      .hover-overlay {
        position: absolute;
        inset: 0;
        background: rgba(0, 0, 0, 0.6);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        opacity: 0;
        transition: opacity 0.3s;
        cursor: pointer;
        color: white;

        mat-icon {
          font-size: 48px;
          width: 48px;
          height: 48px;
        }

        span {
          font-size: 16px;
          font-weight: 600;
        }
      }

      &:hover .hover-overlay {
        opacity: 1;
      }
    }

    .image-actions {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;

      button {
        mat-icon {
          margin-right: 8px;
        }
      }
    }

    .image-info {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px;
      background: #f5f5f5;
      border-radius: 8px;
      font-size: 13px;
      color: #6b7280;

      mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
        color: #3b82f6;
      }
    }

    @media (max-width: 768px) {
      .image-preview {
        height: 200px;
      }

      .image-actions {
        flex-direction: column;

        button {
          width: 100%;
        }
      }
    }
  `]
})
export class SurveyImageUploadComponent {
  @Input({ required: true }) surveyId!: number;
  @Input() imageUrl = signal<string | null>(null);
  @Input() label = 'Image de couverture';
  @Input() showInfo = true;
  @Input() disabled = false;

  @Output() imageUploaded = new EventEmitter<{
    url: string;
    urls: any;
  }>();
  @Output() imageDeleted = new EventEmitter<void>();

  uploading = signal(false);

  constructor(
    private surveysService: SurveysService,
    private snackBar: MatSnackBar
  ) {}

  triggerFileInput() {
    if (this.uploading() || this.disabled) return;
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    input?.click();
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!this.validateFile(file)) {
      input.value = '';
      return;
    }

    this.uploadFile(file);
    input.value = '';
  }

  private validateFile(file: File): boolean {
    // Vérifier le type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      this.showError('Format non supporté. Utilisez JPG, PNG, WEBP ou GIF.');
      return false;
    }

    // Vérifier la taille (5MB max)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      this.showError('Fichier trop volumineux. Taille maximale : 5MB');
      return false;
    }

    return true;
  }

  private uploadFile(file: File) {
    this.uploading.set(true);

    this.surveysService.uploadCoverImage(this.surveyId, file).subscribe({
      next: (response) => {
        console.log('✅ Cover image uploaded:', response);
        this.imageUrl.set(response.imageUrls.large);
        this.imageUploaded.emit({
          url: response.survey.cover_image_url,
          urls: response.imageUrls
        });
        this.showSuccess('Image de couverture mise à jour !');
        this.uploading.set(false);
      },
      error: (error) => {
        console.error('❌ Error uploading cover image:', error);
        this.showError(error?.error?.message || 'Erreur lors de l\'upload');
        this.uploading.set(false);
      }
    });
  }

  deleteImage() {
    if (this.uploading() || this.disabled) return;

    if (!confirm('Voulez-vous vraiment supprimer cette image ?')) {
      return;
    }

    this.uploading.set(true);

    this.surveysService.deleteCoverImage(this.surveyId).subscribe({
      next: () => {
        console.log('✅ Cover image deleted');
        this.imageUrl.set(null);
        this.imageDeleted.emit();
        this.showSuccess('Image supprimée avec succès');
        this.uploading.set(false);
      },
      error: (error) => {
        console.error('❌ Error deleting cover image:', error);
        this.showError(error?.error?.message || 'Erreur lors de la suppression');
        this.uploading.set(false);
      }
    });
  }

  private showSuccess(message: string) {
    this.snackBar.open(message, 'Fermer', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['success-snackbar']
    });
  }

  private showError(message: string) {
    this.snackBar.open(message, 'Fermer', {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['error-snackbar']
    });
  }
}


// ========================================================================
// 📝 INSTRUCTIONS DE CRÉATION DU FICHIER
// ========================================================================

/*
1. Créer le fichier :
   projects/admin-app/src/app/features/surveys/components/survey-image-upload.component.ts

2. Si le dossier 'components' n'existe pas, créez-le :
   mkdir -p projects/admin-app/src/app/features/surveys/components

3. Copier tout le contenu ci-dessus dans le fichier

4. Le composant est standalone, pas besoin de l'ajouter à un module
*/
