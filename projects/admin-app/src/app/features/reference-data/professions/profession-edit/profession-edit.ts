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
import { ActivatedRoute, Router } from '@angular/router';
import { ReferenceDataService } from 'shared-services';

@Component({
  selector: 'app-profession-edit',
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
  templateUrl: './profession-edit.html',
  styleUrl: './profession-edit.scss',
})
export class ProfessionEdit implements OnInit {
  professionForm!: FormGroup;
  isLoading = true;
  isSaving = false;
  professionId!: number;

  categories: string[] = [];
  icons: string[] = [];

  isOtherIconSelected = false;
  isOtherCategorySelected = false;

  constructor(
    private fb: FormBuilder,
    private referenceDataService: ReferenceDataService,
    private route: ActivatedRoute,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.professionId = Number(this.route.snapshot.paramMap.get('id'));
    this.initForm();
    this.loadExistingData();
  }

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

  loadExistingData(): void {
    this.referenceDataService.getProfessions().subscribe({
      next: (professions: any[]) => {
        this.categories = Array.from(new Set(professions.map(p => p.category).filter(Boolean)));
        this.icons = Array.from(new Set(professions.map(p => p.icon).filter(Boolean)));

        // Charger la profession à modifier
        this.referenceDataService.getProfessionById(this.professionId).subscribe({
          next: (data: any) => {
            this.professionForm.patchValue(data);
            this.isLoading = false;
          },
          error: (err: any) => {
            console.error(err);
            this.snackBar.open('Erreur lors du chargement de la profession', 'Fermer', { duration: 3000 });
            this.router.navigate(['/reference-data/professions']);
          }
        });
      },
      error: (err: any) => {
        console.error('Erreur chargement des professions', err);
        this.isLoading = false;
      }
    });
  }

  onIconSelection(value: string): void {
    this.isOtherIconSelected = value === 'other';
    if (this.isOtherIconSelected) {
      this.professionForm.get('customIcon')?.setValidators([Validators.required]);
    } else {
      this.professionForm.get('customIcon')?.clearValidators();
      this.professionForm.patchValue({ customIcon: '' });
    }
    this.professionForm.get('customIcon')?.updateValueAndValidity();
  }

  onCategorySelection(value: string): void {
    this.isOtherCategorySelected = value === 'other';
    if (this.isOtherCategorySelected) {
      this.professionForm.get('customCategory')?.setValidators([Validators.required]);
    } else {
      this.professionForm.get('customCategory')?.clearValidators();
      this.professionForm.patchValue({ customCategory: '' });
    }
    this.professionForm.get('customCategory')?.updateValueAndValidity();
  }

  onSubmit(): void {
    if (this.professionForm.invalid) {
      this.professionForm.markAllAsTouched();
      this.snackBar.open('Veuillez corriger les erreurs du formulaire', 'Fermer', { duration: 3000, panelClass: ['error-snackbar'] });
      return;
    }

    const formValue = { ...this.professionForm.value };

    if (this.isOtherIconSelected) formValue.icon = formValue.customIcon;
    if (this.isOtherCategorySelected) formValue.category = formValue.customCategory;

    delete formValue.customIcon;
    delete formValue.customCategory;

    this.isSaving = true;

    this.referenceDataService.updateProfession(this.professionId, formValue).subscribe({
      next: () => {
        this.snackBar.open('Profession mise à jour avec succès ✓', 'Fermer', { duration: 3000, panelClass: ['success-snackbar'] });
        this.router.navigate(['/reference-data/professions']);
      },
      error: (err:any) => {
        console.error(err);
        this.snackBar.open('Erreur lors de la mise à jour', 'Fermer', { duration: 4000, panelClass: ['error-snackbar'] });
        this.isSaving = false;
      }
    });
  }

  onCancel(): void {
    if (this.professionForm.dirty) {
      if (confirm('Voulez-vous vraiment quitter ? Les modifications non enregistrées seront perdues.')) {
        this.router.navigate(['/reference-data/professions']);
      }
    } else {
      this.router.navigate(['/reference-data/professions']);
    }
  }

  generateKey(): void {
    const name = this.professionForm.get('name')?.value;
    if (name) {
      const key = name.toLowerCase().normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .substring(0, 100);
      this.professionForm.patchValue({ key });
    }
  }

  getErrorMessage(fieldName: string): string {
    const field = this.professionForm.get(fieldName);
    if (field?.hasError('required')) return 'Ce champ est obligatoire';
    if (field?.hasError('maxlength')) return `Maximum ${field.errors?.['maxlength'].requiredLength} caractères`;
    if (field?.hasError('pattern')) return 'Format invalide (lettres minuscules, chiffres et _ uniquement)';
    if (field?.hasError('min')) return 'La valeur doit être positive';
    return '';
  }
}

