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

  availableIcons = [
    { value: 'work', label: 'Travail', category: 'Général' },
    { value: 'medical_services', label: 'Services médicaux', category: 'Santé' },
    { value: 'local_hospital', label: 'Hôpital', category: 'Santé' },
    { value: 'medication', label: 'Médicaments', category: 'Santé' },
    { value: 'vaccines', label: 'Vaccins', category: 'Santé' },
    { value: 'gavel', label: 'Marteau de juge', category: 'Juridique' },
    { value: 'balance', label: 'Balance', category: 'Juridique' },
    { value: 'policy', label: 'Politique', category: 'Juridique' },
    { value: 'engineering', label: 'Ingénierie', category: 'Technique' },
    { value: 'construction', label: 'Construction', category: 'Technique' },
    { value: 'build', label: 'Construire', category: 'Technique' },
    { value: 'code', label: 'Code', category: 'Technique' },
    { value: 'computer', label: 'Ordinateur', category: 'Technique' },
    { value: 'school', label: 'École', category: 'Éducation' },
    { value: 'menu_book', label: 'Livre', category: 'Éducation' },
    { value: 'science', label: 'Science', category: 'Éducation' },
    { value: 'business', label: 'Business', category: 'Commercial' },
    { value: 'storefront', label: 'Magasin', category: 'Commercial' },
    { value: 'shopping_cart', label: 'Panier', category: 'Commercial' },
    { value: 'agriculture', label: 'Agriculture', category: 'Artisanat' },
    { value: 'restaurant', label: 'Restaurant', category: 'Services' },
    { value: 'store', label: 'Boutique', category: 'Services' },
    { value: 'home_repair_service', label: 'Réparation', category: 'Services' },
    { value: 'design_services', label: 'Design', category: 'Services' },
    { value: 'brush', label: 'Pinceau', category: 'Artisanat' },
    { value: 'palette', label: 'Palette', category: 'Artisanat' }
  ];

  categories = [
    'Santé',
    'Juridique',
    'Technique',
    'Commercial',
    'Éducation',
    'Artisanat',
    'Services',
    'Agriculture',
    'Transport',
    'Finance',
    'Autre'
  ];

  filteredIcons = [...this.availableIcons];

  constructor(
    private fb: FormBuilder,
    private referenceDataService: ReferenceDataService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.setupCategoryFilter();
  }

  initForm(): void {
    this.professionForm = this.fb.group({
      key: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/^[a-z0-9_]+$/)]],
      name: ['', [Validators.required, Validators.maxLength(100)]],
      icon: ['work'],
      category: [''],
      is_active: [true],
      sort_order: [0, [Validators.min(0)]]
    });
  }

  setupCategoryFilter(): void {
    this.professionForm.get('category')?.valueChanges.subscribe(category => {
      if (category) {
        this.filteredIcons = this.availableIcons.filter(icon => icon.category === category);
      } else {
        this.filteredIcons = [...this.availableIcons];
      }
    });
  }

  onSubmit(): void {
    if (this.professionForm.invalid) {
      this.professionForm.markAllAsTouched();
      this.snackBar.open('Veuillez corriger les erreurs du formulaire', 'Fermer', {
        duration: 3000,
        panelClass: ['error-snackbar']
      });
      return;
    }

    this.isSaving = true;
    const professionData = this.professionForm.value;

    this.referenceDataService.createProfession(professionData).subscribe({
      next: () => {
        this.snackBar.open('Profession créée avec succès ✓', 'Fermer', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
        this.router.navigate(['/reference-data/professions']);
      },
      error: (err) => {
        console.error('Erreur lors de la création', err);
        let errorMessage = 'Erreur lors de la création';

        if (err.error?.message) {
          errorMessage = err.error.message;
        } else if (err.status === 409) {
          errorMessage = 'Cette clé existe déjà';
        }

        this.snackBar.open(errorMessage, 'Fermer', {
          duration: 4000,
          panelClass: ['error-snackbar']
        });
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

  getErrorMessage(fieldName: string): string {
    const field = this.professionForm.get(fieldName);
    if (field?.hasError('required')) return 'Ce champ est obligatoire';
    if (field?.hasError('maxlength')) return `Maximum ${field.errors?.['maxlength'].requiredLength} caractères`;
    if (field?.hasError('pattern')) return 'Format invalide (lettres minuscules, chiffres et _ uniquement)';
    if (field?.hasError('min')) return 'La valeur doit être positive';
    return '';
  }
}

