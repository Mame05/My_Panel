import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { ReferenceDataService } from 'shared-services/lib/reference-data/reference-data.service';

@Component({
  selector: 'app-education-level-edit',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ],
  templateUrl: './education-level-edit.html',
  styleUrl: './education-level-edit.scss',
})
export class EducationLevelEdit implements OnInit {
  educationForm!: FormGroup;
  isLoading = false;
  isSaving = false;

  icons: string[] = [];
  isOtherIconSelected = false;
  levelId!: number;

  constructor(
    private fb: FormBuilder,
    private referenceDataService: ReferenceDataService,
    private router: Router,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.levelId = Number(this.route.snapshot.paramMap.get('id'));
    this.initForm();
    this.loadExistingIcons();
    this.loadEducationLevel();
  }

  initForm(): void {
    this.educationForm = this.fb.group({
      key: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/^[a-z0-9_]+$/)]],
      name: ['', [Validators.required, Validators.maxLength(100)]],
      icon: ['school'],
      customIcon: [''],
      level: [0, [Validators.required, Validators.min(0)]],
      sort_order: [0, [Validators.min(0)]],
      is_active: [true]
    });
  }

  loadExistingIcons(): void {
    this.isLoading = true;
    this.referenceDataService.getEducationLevels().subscribe({
      next: (levels) => {
        this.icons = Array.from(new Set(levels.map((l: any) => l.icon).filter(Boolean)));
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement des icônes', err);
        this.isLoading = false;
      }
    });
  }

  loadEducationLevel(): void {
    this.isLoading = true;
    this.referenceDataService.getEducationLevelById(this.levelId).subscribe({
    next: (level) => {
      if (level) {
        this.educationForm.patchValue({
          key: level.key || '',
          name: level.name || '',
          icon: this.icons.includes(level.icon || '') ? level.icon : 'other',
          customIcon: this.icons.includes(level.icon || '') ? '' : level.icon,
          level: level.level_order ?? 0,
          sort_order: level.sort_order ?? 0,
          is_active: level.is_active ?? true
        });
        this.isOtherIconSelected = !this.icons.includes(level.icon || '');
       }
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement du niveau', err);
        this.snackBar.open('Erreur lors du chargement du niveau', 'Fermer', { duration: 3000, panelClass: ['error-snackbar'] });
        this.isLoading = false;
      }
    });
  }

  onIconSelection(value: string): void {
    this.isOtherIconSelected = value === 'other';
    if (this.isOtherIconSelected) {
      this.educationForm.get('customIcon')?.setValidators([Validators.required, Validators.maxLength(50)]);
    } else {
      this.educationForm.get('customIcon')?.clearValidators();
      this.educationForm.patchValue({ customIcon: '' });
    }
    this.educationForm.get('customIcon')?.updateValueAndValidity();
  }

  onSubmit(): void {
    if (this.educationForm.invalid) {
      this.educationForm.markAllAsTouched();
      this.snackBar.open('Veuillez corriger les erreurs du formulaire', 'Fermer', {
        duration: 3000,
        panelClass: ['error-snackbar']
      });
      return;
    }

    const formValue = { ...this.educationForm.value };
    if (this.isOtherIconSelected) {
      formValue.icon = formValue.customIcon;
    }
    delete formValue.customIcon;

    this.isSaving = true;
    this.referenceDataService.updateEducationLevel(this.levelId, formValue).subscribe({
      next: () => {
        this.snackBar.open('Niveau d’éducation modifié avec succès ✓', 'Fermer', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
        this.router.navigate(['/reference-data/education-levels']);
      },
      error: (err) => {
        console.error('Erreur lors de la modification', err);
        const message = err.error?.message || (err.status === 409 ? 'Cette clé existe déjà' : 'Erreur lors de la modification');
        this.snackBar.open(message, 'Fermer', {
          duration: 4000,
          panelClass: ['error-snackbar']
        });
        this.isSaving = false;
      }
    });
  }

  onCancel(): void {
    if (this.educationForm.dirty) {
      if (!confirm('Voulez-vous vraiment quitter ? Les modifications non enregistrées seront perdues.')) {
        return;
      }
    }
    this.router.navigate(['/reference-data/education-levels']);
  }

  generateKey(): void {
    const name = this.educationForm.get('name')?.value;
    if (name) {
      const key = name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .substring(0, 100);
      this.educationForm.patchValue({ key });
    }
  }

  getErrorMessage(fieldName: string): string {
    const field = this.educationForm.get(fieldName);
    if (field?.hasError('required')) return 'Ce champ est obligatoire';
    if (field?.hasError('maxlength')) return `Maximum ${field.errors?.['maxlength'].requiredLength} caractères`;
    if (field?.hasError('pattern')) return 'Format invalide (lettres minuscules, chiffres et _ uniquement)';
    if (field?.hasError('min')) return 'La valeur doit être positive';
    return '';
  }

}
