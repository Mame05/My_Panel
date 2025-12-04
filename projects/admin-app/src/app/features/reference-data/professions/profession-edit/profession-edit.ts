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
import { Profession, ReferenceDataService } from 'shared-services/lib/reference-data/reference-data.service';
import Swal from 'sweetalert2';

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

  // Pour les icon qui ne sont pas dans material icon
    invalidMaterialIcon = false;
  
    // pour les doublons de l'order d'affichage
    professions: Profession[] = [];
    ordreExiste = false;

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

     // 🔍 Vérifie automatiquement lorsqu’on tape un ordre
  this.professionForm.get('sort_order')?.valueChanges.subscribe(value => {
    const control = this.professionForm.get('sort_order');
     if (control?.dirty && value !== null && value !== '') {
      this.checkOrder(Number(value));
     } else {
      this.ordreExiste = false;
    }
  });

  // 🔍 Charger toutes les professions pour détecter les doublons
  this.referenceDataService.getProfessions().subscribe(p => {
    this.professions = p;
  });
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
      this.professionForm.get('customIcon')?.setValidators([Validators.required, Validators.maxLength(100)]);
    } else {
      this.invalidMaterialIcon = false;
      this.professionForm.get('customIcon')?.clearValidators();
      this.professionForm.patchValue({ customIcon: '' });
    }
    this.professionForm.get('customIcon')?.updateValueAndValidity();
  }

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

  onSubmit(): void {
    if (this.professionForm.invalid) {
      this.professionForm.markAllAsTouched();
       Swal.fire({
        icon: 'warning',
        title: 'Formulaire invalide',
        text: 'Veuillez corriger les erreurs',
        confirmButtonText: 'OK'
        });
      return;
    }

    const formValue = { ...this.professionForm.value };

    if (this.isOtherIconSelected) formValue.icon = formValue.customIcon;
    if (this.isOtherCategorySelected) formValue.category = formValue.customCategory;

    delete formValue.customIcon;
    delete formValue.customCategory;
    
    console.log('Données envoyées pour la mise à jour:', formValue);

    this.isSaving = true;

    this.referenceDataService.updateProfession(this.professionId, formValue).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: 'Profession mise à jour',
          text: 'La profession a été modifiée avec succès',
          timer: 2500,
          timerProgressBar: true,
          showConfirmButton: false
          });
          // Naviguer vers la liste 
         this.router.navigate(['/reference-data/professions']);
      },
      error: (err:any) => {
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
    if (this.professionForm.dirty) {
      Swal.fire({
        title: 'Êtes-vous sûr ?',
        text: 'Quitter sans enregistrer les modifications ?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Oui, quitter',
        cancelButtonText: 'Annuler'
        }).then((result) => {
            if (result.isConfirmed) { 
            this.router.navigate(['/reference-data/professions']);
          }
        });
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

  // Message d'erreur pour les doublons d'ordre d'affichage
  checkOrder(order: number) {
    this.ordreExiste = this.professions.some(p => p.sort_order === order && p.id !== this.professionId);
  }

  validateCustomIcon(): void {
    const value = this.professionForm.get('customIcon')?.value?.trim()?.toLowerCase();
    
    
  // Tant que l’utilisateur n’a pas tapé au moins 3 caractères → aucun avertissement
    if (!value || value.length < 4) {
      this.invalidMaterialIcon = false;
    return;
    }

  // Vérifier si l’icône existe dans la liste Material connue
  const materialIcons = new Set(this.icons.map(i => i.toLowerCase())); // icônes déjà utilisées
  this.invalidMaterialIcon = !materialIcons.has(value);
  }

}

