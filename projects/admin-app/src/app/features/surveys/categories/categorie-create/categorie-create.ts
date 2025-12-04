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
import { Router } from '@angular/router';
import { ReferenceDataService } from 'shared-services';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-categorie-create',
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
  templateUrl: './categorie-create.html',
  styleUrl: './categorie-create.scss',
})
export class CategorieCreate implements OnInit {
  categoryForm!: FormGroup;
  isLoading = false;
  isSaving = false;

  icons: string[] = [];
  isOtherIconSelected = false;

  // Pour les icon qui ne sont pas dans material icon
  invalidMaterialIcon = false;

  constructor(
    private fb: FormBuilder,
    private referenceService: ReferenceDataService,
    private snackBar: MatSnackBar,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadIcons();
    
  }

  initForm() {
    this.categoryForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(100)]],
      key: ['', [Validators.required, Validators.maxLength(100)]],
      description: [''],
      icon: ['category'],
      customIcon: [''],
      color: ['#ff5722'],
      is_active: [true],
      sort_order: [0]
    });
  }

  loadIcons() {
    this.referenceService.getCategories().subscribe({
      next: (cats) => {
        this.icons = Array.from(new Set(cats.map((c: any) => c.icon).filter(Boolean)));
      }
    });
  }

  onIconSelection(icon: string) {
    this.isOtherIconSelected = icon === 'other';
    if (!this.isOtherIconSelected) {
      this.categoryForm.patchValue({ customIcon: '' });
    }
  }

  generateKey() {
    const name = this.categoryForm.get('name')?.value;

    if (!name) return;

    const key = name.toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_");

    this.categoryForm.patchValue({ key });
  }

  onSubmit() {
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

    if (this.isOtherIconSelected) {
      payload.icon = payload.customIcon;
    }

    delete payload.customIcon;

    this.isSaving = true;

    this.referenceService.createCategory(payload).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: 'Catégorie créée',
          text: 'La catégorie a été ajoutée avec succès',
          timer: 3000,
          timerProgressBar: true,
          showConfirmButton: false
        });
        // Naviguer vers la liste
        this.router.navigate(['/surveys/categories']);
      },
      error: () => {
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

  onCancel() {
    if (this.categoryForm.dirty)  {
    Swal.fire({
      title: 'Êtes-vous sûr ?',
      text: 'Vous allez quitter cette page? Les informations saisies pour la nouvelle catégorie ne seront pas sauvegardées.',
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

  validateCustomIcon(): void {
    const value = this.categoryForm.get('customIcon')?.value?.trim()?.toLowerCase();
    
    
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
