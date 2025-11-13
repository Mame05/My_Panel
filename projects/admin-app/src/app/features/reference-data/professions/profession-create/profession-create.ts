import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { ReferenceDataService } from 'shared-services/lib/reference-data/reference-data.service';

@Component({
  selector: 'app-profession-create',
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
    MatCheckboxModule,
    MatSlideToggleModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatChipsModule
  ],
  templateUrl: './profession-create.html',
  styleUrl: './profession-create.scss',
})
export class ProfessionCreate implements OnInit{

  professionForm!: FormGroup;
  isLoading = false;
  isSaving = false;

  categories: string[] = [];
  icons: string[] = [];

// 🔹 États pour "Autre..."
  isOtherIconSelected = false;
  isOtherCategorySelected = false;
  
  constructor(
    private fb: FormBuilder,
    private referenceDataService: ReferenceDataService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadExistingData();
  }
  
  /** 🔹 Initialise le formulaire */
  initForm(): void {
    this.professionForm = this.fb.group({
      key: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/^[a-z0-9_]+$/)]],
      name: ['', [Validators.required, Validators.maxLength(100)]],
      icon: ['work'],
      customIcon: [''],
      category: [''],
      customCategory: [''],
      is_active: [true],
      sort_order: [0, [Validators.min(0)]]
    });
  }

  /** 🔹 Charge les catégories et icônes existantes depuis les professions déjà créées */
  loadExistingData(): void {
    this.isLoading = true;
    this.referenceDataService.getProfessions().subscribe({
      next: (professions) => {
        this.categories = Array.from(new Set(professions.map((p: any) => p.category).filter(Boolean)));
        this.icons = Array.from(new Set(professions.map((p: any) => p.icon).filter(Boolean)));
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement des données', err);
        this.isLoading = false;
      }
    });
  }

  /** 🔹 Lorsqu’on sélectionne une icône */
  onIconSelection(value: string): void {
    this.isOtherIconSelected = value === 'other';
    if (this.isOtherIconSelected) {
      this.professionForm.get('customIcon')?.setValidators([Validators.required, Validators.maxLength(100)]);
    } else {
      this.professionForm.get('customIcon')?.clearValidators();
      this.professionForm.patchValue({ customIcon: '' });
    }
    this.professionForm.get('customIcon')?.updateValueAndValidity();
  }

  /** 🔹 Lorsqu’on sélectionne une catégorie */
  onCategorySelection(value: string): void {
    this.isOtherCategorySelected = value === 'other';
    if (this.isOtherCategorySelected) {
      this.professionForm.get('customCategory')?.setValidators([Validators.required, Validators.maxLength(100)]);
    } else {
      this.professionForm.get('customCategory')?.clearValidators();
      this.professionForm.patchValue({ customCategory: '' });
    }
    this.professionForm.get('customCategory')?.updateValueAndValidity();
  }

  /** 🔹 Soumission du formulaire */
  onSubmit(): void {
    if (this.professionForm.invalid) {
      this.professionForm.markAllAsTouched();
      this.snackBar.open('Veuillez corriger les erreurs du formulaire', 'Fermer', {
        duration: 3000,
        panelClass: ['error-snackbar']
      });
      return;
    }

    // 🧠 Fusion des champs personnalisés si "Autre..." choisi
    const formValue = { ...this.professionForm.value };
    if (this.isOtherIconSelected) {
      formValue.icon = formValue.customIcon;
    }
    if (this.isOtherCategorySelected) {
      formValue.category = formValue.customCategory;
    }

    // Suppression des champs inutiles avant envoi
    delete formValue.customIcon;
    delete formValue.customCategory;

    this.isSaving = true;
    //const professionData = this.professionForm.value;

    this.referenceDataService.createProfession(formValue).subscribe({
      next: () => {
        this.snackBar.open('Profession créée avec succès ✓', 'Fermer', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
        this.router.navigate(['/reference-data/professions']);
      },
      error: (err) => {
        console.error('Erreur lors de la création', err);
        const message =
          err.error?.message ||
          (err.status === 409 ? 'Cette clé existe déjà' : 'Erreur lors de la création');

        this.snackBar.open(message, 'Fermer', {
          duration: 4000,
          panelClass: ['error-snackbar']
        });
        this.isSaving = false;
      }
    });
  }

 /** 🔹 Annule et revient à la liste */
  onCancel(): void {
    if (this.professionForm.dirty) {
      if (confirm('Voulez-vous vraiment quitter ? Les modifications non enregistrées seront perdues.')) {
        this.router.navigate(['/reference-data/professions']);
      }
    } else {
      this.router.navigate(['/reference-data/professions']);
    }
  }

  /** 🔹 Génère la clé automatiquement à partir du nom */
  generateKey(): void {
    const name = this.professionForm.get('name')?.value;
    if (name) {
      const key = name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .substring(0, 100);
      this.professionForm.patchValue({ key });
    }
  }
   
  /** 🔹 Message d’erreur dynamique */
  getErrorMessage(fieldName: string): string {
    const field = this.professionForm.get(fieldName);
    if (field?.hasError('required')) return 'Ce champ est obligatoire';
    if (field?.hasError('maxlength')) return `Maximum ${field.errors?.['maxlength'].requiredLength} caractères`;
    if (field?.hasError('pattern')) return 'Format invalide (lettres minuscules, chiffres et _ uniquement)';
    if (field?.hasError('min')) return 'La valeur doit être positive';
    return '';
  }
}

