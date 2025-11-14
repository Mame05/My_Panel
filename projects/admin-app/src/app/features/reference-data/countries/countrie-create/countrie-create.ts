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
import { ReferenceDataService } from 'shared-services';

@Component({
  selector: 'app-countrie-create',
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
  templateUrl: './countrie-create.html',
  styleUrl: './countrie-create.scss',
})
export class CountrieCreate implements OnInit {
  countryForm!: FormGroup;
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private referenceDataService: ReferenceDataService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.countryForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(50)]],
      code: ['', [Validators.maxLength(20)]],
      short_name: ['', [Validators.maxLength(15)]],
      is_active: [true]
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
      return;
    }

    this.isLoading = true;
    this.referenceDataService.addCountry(this.countryForm.value).subscribe({
      next: () => {
        this.snackBar.open('Pays créé avec succès', 'Fermer', { duration: 3000, panelClass: ['success-snackbar'] });
        this.router.navigate(['/reference-data/countries']);
      },
      error: (err) => {
        console.error(err);
        this.snackBar.open('Erreur lors de la création', 'Fermer', { duration: 4000, panelClass: ['error-snackbar'] });
        this.isLoading = false;
      }
    });
  }

  onCancel(): void {
    if (this.countryForm.dirty) {
      if (confirm('Voulez-vous vraiment quitter ? Les modifications non enregistrées seront perdues.')) {
        this.router.navigate(['/reference-data/countries']);
      }
    } else {
      this.router.navigate(['/reference-data/countries']);
    }
  }

}
