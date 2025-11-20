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
import Swal from 'sweetalert2';

@Component({
  selector: 'app-countrie-edit',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
    MatSnackBarModule
  ],
  templateUrl: './countrie-edit.html',
  styleUrl: './countrie-edit.scss',
})
export class CountrieEdit implements OnInit {
  countryForm!: FormGroup;
  isLoading = false;
  countryId!: number;

  constructor(
    private fb: FormBuilder,
    private referenceDataService: ReferenceDataService,
    private route: ActivatedRoute,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.countryId = +this.route.snapshot.paramMap.get('id')!;
    this.initForm();
    this.loadCountry();
  }

  private initForm(): void {
    this.countryForm = this.fb.group({
      code: ['', [Validators.required, Validators.maxLength(20)]],
      name: ['', [Validators.required, Validators.maxLength(50)]],
      short_name: ['', [Validators.maxLength(15)]],
      is_active: [true]
    });
  }

  loadCountry(): void {
    this.isLoading = true;
    this.referenceDataService.getCountryById(this.countryId).subscribe({
      next: (data) => {
        this.countryForm.patchValue(data);
        this.isLoading = false;
      },
      error: (err) => {
        console.error(err);
        this.isLoading = false;
      }
    });
  }

  // =========================================================
  // 🔥 MESSAGES D'ERREUR DYNAMIQUES
  // =========================================================
  getErrorMessage(field: string): string {
    const control = this.countryForm.get(field);
    if (!control || !control.errors) return '';

    if (control.hasError('required')) {
      if (field === 'name') return 'Le nom est obligatoire';
    }

    if (control.hasError('maxlength')) {
      const max = control.getError('maxlength').requiredLength;

      switch (field) {
        case 'name':
          return `Maximum ${max} caractères`;
        case 'code':
          return `Maximum ${max} caractères`;
        case 'short_name':
          return `Maximum ${max} caractères`;
      }
    }

    return '';
  }

  onSubmit(): void {
    if (this.countryForm.invalid) {
      this.countryForm.markAllAsTouched();
       Swal.fire({
        icon: 'warning',
        title: 'Formulaire invalide',
        text: 'Veuillez corriger les erreurs',
        confirmButtonText: 'OK'
          });
      return;
    }

    this.isLoading = true;
    this.referenceDataService.updateCountry(this.countryId, this.countryForm.value).subscribe({
      next: () => {
         Swal.fire({
            icon: 'success',
            title: 'Pays mise à jour',
            text: 'Le pays a été modifiée avec succès',
            timer: 3000,
            timerProgressBar: true,
            showConfirmButton: false
            });
        // Naviguer vers la liste 
        this.router.navigate(['/reference-data/countries']);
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
        this.isLoading = false;
      }
    });
  }

  onCancel(): void {
    if (this.countryForm.dirty) { 
      Swal.fire({
        title: 'Êtes-vous sûr ?',
        text: 'Quitter sans enregistrer les modifications ?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Oui, quitter',
        cancelButtonText: 'Annuler'
        }).then((result) => {
          if (result.isConfirmed) { 
          this.router.navigate(['/reference-data/countries']);
          }
        });
    } else {
      this.router.navigate(['/reference-data/countries']);
    }
  }

}
