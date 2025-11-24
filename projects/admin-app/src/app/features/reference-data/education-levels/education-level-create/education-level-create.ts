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
import { Router } from '@angular/router';
import { EducationLevel, ReferenceDataService } from 'shared-services';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-education-level-create',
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
  templateUrl: './education-level-create.html',
  styleUrl: './education-level-create.scss',
})
export class EducationLevelCreate implements OnInit {

educationForm!: FormGroup;
  isLoading = false;
  isSaving = false;

  icons: string[] = [];
  isOtherIconSelected = false;

  // Pour les icon qui ne sont pas dans material icon
  invalidMaterialIcon = false;

  // pour les doublons de l'order d'affichage
    levels: EducationLevel[] = [];
    ordreExiste = false;

  constructor(
    private fb: FormBuilder,
    private referenceDataService: ReferenceDataService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadExistingIcons();

    // 🔍 Vérifie automatiquement lorsqu’on tape un ordre
  this.educationForm.get('sort_order')?.valueChanges.subscribe(value => {
     if (value !== null && value !== '') {
      this.checkOrder(Number(value));
     } else {
      this.ordreExiste = false;
    }
  });

  // 🔍 Charger toutes les professions pour détecter les doublons
  this.referenceDataService.getEducationLevels().subscribe(p => {
    this.levels = p;
  });
  }

  /** 🔹 Initialise le formulaire */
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

  /** 🔹 Charge les icônes existantes depuis les niveaux déjà créés */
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

  /** 🔹 Lorsqu’on sélectionne une icône */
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

  /** 🔹 Soumission du formulaire */
  onSubmit(): void {
    if (this.educationForm.invalid) {
      this.educationForm.markAllAsTouched();
      Swal.fire({
        icon: 'warning',
        title: 'Formulaire invalide',
        text: 'Veuillez corriger les erreurs',
        confirmButtonText: 'OK'
        });
      return;
    }

    const formValue = { ...this.educationForm.value };
    if (this.isOtherIconSelected) {
      formValue.icon = formValue.customIcon;
    }
    delete formValue.customIcon;

    this.isSaving = true;

    this.referenceDataService.createEducationLevel(formValue).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: 'Niveau d\'éducation créé',
          text: 'Le Niveau d\'éducation a été ajouté avec succès',
          timer: 2500,
          timerProgressBar: true,
          showConfirmButton: false
          });
        // Naviguer vers la liste
        this.router.navigate(['/reference-data/education-levels']);
      },
      error: (err) => {
        console.error('Erreur lors de la création', err);
        Swal.fire({
          icon: 'error',
          title: 'Erreur',
          text: 'Erreur lors de la création',
          confirmButtonText: 'Fermer'
        });
        this.isSaving = false;
      }
    });
  }

  /** 🔹 Annule et revient à la liste */
  onCancel(): void {
    if (this.educationForm.dirty) {
      Swal.fire({
        title: 'Êtes-vous sûr ?',
        text: 'Vous allez quitter cette page? Les informations saisies pour le nouveau niveau d\'éducation ne seront pas sauvegardées.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Oui, quitter',
        cancelButtonText: 'Annuler'
        }).then((result) => {
            if (result.isConfirmed) { 
            this.router.navigate(['/reference-data/education-levels']);
        }
      });
    } else {
      this.router.navigate(['/reference-data/education-levels']);
    }
  }

  /** 🔹 Génère la clé automatiquement à partir du nom */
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

  /** 🔹 Message d’erreur dynamique */
  getErrorMessage(fieldName: string): string {
    const field = this.educationForm.get(fieldName);
    if (field?.hasError('required')) return 'Ce champ est obligatoire';
    if (field?.hasError('maxlength')) return `Maximum ${field.errors?.['maxlength'].requiredLength} caractères`;
    if (field?.hasError('pattern')) return 'Format invalide (lettres minuscules, chiffres et _ uniquement)';
    if (field?.hasError('min')) return 'La valeur doit être positive';
    return '';
  }

  validateCustomIcon(): void {
    const value = this.educationForm.get('customIcon')?.value?.trim()?.toLowerCase();
    
    
  // Tant que l’utilisateur n’a pas tapé au moins 3 caractères → aucun avertissement
    if (!value || value.length < 4) {
      this.invalidMaterialIcon = false;
    return;
    }

  // Vérifier si l’icône existe dans la liste Material connue
  const materialIcons = new Set(this.icons.map(i => i.toLowerCase())); // icônes déjà utilisées
  this.invalidMaterialIcon = !materialIcons.has(value);
  }

  // Message d'erreur pour les doublons d'ordre d'affichage
  checkOrder(order: number) {
    this.ordreExiste = this.levels.some(p => p.sort_order === order);
  }

}
