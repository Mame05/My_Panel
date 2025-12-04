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
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { ReferenceDataService } from 'shared-services';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-categorie-edit',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule
  ],
  templateUrl: './categorie-edit.html',
  styleUrl: './categorie-edit.scss',
})
export class CategorieEdit implements OnInit {
  categoryForm!: FormGroup;
  isLoading = true;
  isSaving = false;
  categoryId!: number;

  icons: string[] = [];
  isOtherIconSelected = false;

  constructor(
    private fb: FormBuilder,
    private referenceDataService: ReferenceDataService,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.categoryId = Number(this.route.snapshot.paramMap.get('id'));
    this.initForm();
    this.loadIconsAndCategory();
    
  }

  initForm(): void {
    this.categoryForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(100)]],
      key: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/^[a-z0-9_]+$/)]],
      description: [''],
      icon: ['category'],
      customIcon: [''],
      color: ['#ff8838'],
      is_active: [true],
      sort_order: [0, [Validators.min(0)]]
    });
  }

  loadIconsAndCategory(): void {
    this.isLoading = true;
    this.referenceDataService.getCategories().subscribe({
      next: (cats: any[]) => {
        this.icons = Array.from(new Set(cats.map(c => c.icon).filter(Boolean)));

        // ensuite charge la category à éditer
        this.referenceDataService.getCategoryById(this.categoryId).subscribe({
          next: (data: any) => {
            // patchValue; si icon non présent dans icons -> set isOtherIconSelected true et place la valeur dans customIcon
            const iconVal = data.icon;
            if (iconVal && !this.icons.includes(iconVal)) {
              this.isOtherIconSelected = true;
              this.categoryForm.patchValue({ ...data, customIcon: iconVal });
            } else {
              this.categoryForm.patchValue(data);
            }
            this.isLoading = false;
          },
          error: (err: any) => {
            console.error('Erreur chargement catégorie', err);
            this.snackBar.open('Impossible de charger la catégorie', 'Fermer', { duration: 3000 });
            this.router.navigate(['/reference-data/categories']);
            this.isLoading = false;
          }
        });
      },
      error: (err) => {
        console.error('Erreur chargement icônes', err);
        this.isLoading = false;
      }
    });
  }

  onIconSelection(value: string): void {
    this.isOtherIconSelected = value === 'other';
    const ctrl = this.categoryForm.get('customIcon');
    if (this.isOtherIconSelected) {
      ctrl?.setValidators([Validators.required, Validators.maxLength(100)]);
    } else {
      ctrl?.clearValidators();
      ctrl?.setValue('');
    }
    ctrl?.updateValueAndValidity();
  }

  generateKey(): void {
    const name = this.categoryForm.get('name')?.value;
    if (name) {
      const key = name.toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .substring(0, 100);
      this.categoryForm.patchValue({ key });
    }
  }

  onSubmit(): void {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      Swal.fire({
      icon: 'warning',
      title: 'Formulaire invalide',
      text: 'Veuillez corriger les erreurs',
      confirmButtonText: 'OK'
    });
      return;
    }

    let payload = { ...this.categoryForm.value };
    if (this.isOtherIconSelected) payload.icon = payload.customIcon;
    delete payload.customIcon;

    this.isSaving = true;
    this.referenceDataService.updateCategory(this.categoryId, payload).subscribe({
      next: () => {
        this.isSaving = false;

        Swal.fire({
        icon: 'success',
        title: 'Catégorie mise à jour',
        text: 'La catégorie a été modifiée avec succès',
        timer: 3000,
        timerProgressBar: true,
        showConfirmButton: false
        });
          // Naviguer vers la liste 
          this.router.navigate(['/surveys/categories']);
      },
      error: (err) => {
        console.error(err);
        const msg = err?.error?.message || 'Erreur lors de la mise à jour';
        Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: msg,
        confirmButtonText: 'Fermer'
        });
        this.isSaving = false;
      }
    });
  }

  onCancel(): void {
    if (this.categoryForm.dirty)  {
    Swal.fire({
      title: 'Êtes-vous sûr ?',
      text: 'Quitter sans enregistrer les modifications ?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Oui, quitter',
      cancelButtonText: 'Annuler'
    }).then((result) => {
      if (result.isConfirmed) { 
      this.router.navigate(['/surveys/categories']);
      }
    });
    } else {
      this.router.navigate(['/surveys/categories']);
    }
  }

  getErrorMessage(field: string): string {
    const ctrl = this.categoryForm.get(field);
    if (!ctrl) return '';
    if (ctrl.hasError('required')) return 'Ce champ est obligatoire';
    if (ctrl.hasError('maxlength')) return `Maximum ${ctrl.errors?.['maxlength'].requiredLength} caractères`;
    if (ctrl.hasError('pattern')) return 'Format invalide';
    return '';
  }

}
