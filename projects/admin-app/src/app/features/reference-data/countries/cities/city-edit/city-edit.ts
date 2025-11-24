import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { ReferenceDataService } from 'shared-services';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-city-edit',
  standalone:true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSlideToggleModule,
  ],
  templateUrl: './city-edit.html',
  styleUrl: './city-edit.scss',
})
export class CityEdit implements OnInit {
  cityForm!: FormGroup;
  cityId!: number;
  regionId!: number;
  countryId!: number;
  regionName: string = '';
  isLoading = true;
  isSaving = false;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private referenceDataService: ReferenceDataService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.countryId = Number(this.route.snapshot.paramMap.get('id'));
  this.regionId = Number(this.route.snapshot.paramMap.get('regionId'));
  this.cityId = Number(this.route.snapshot.paramMap.get('cityId'));

    this.initForm();
    this.loadCity();
    this.loadRegionInfo();
  }

  initForm(): void {
    this.cityForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(100)]],
      code: ['', [Validators.required, Validators.maxLength(20)]],
      population: [null, [Validators.min(0)]],
      postal_code: [''],
      is_major: [false],
      is_active: [true]
    });
  }

  loadCity(): void {
    this.referenceDataService.getCityById(this.cityId).subscribe({
  next: (city) => {
    this.cityForm.patchValue(city);
    this.isLoading = false;
  },
  error: () => {
    this.snackBar.open('Ville introuvable', 'Fermer', { duration: 3000 });
    this.router.navigate([`/reference-data/countries/${this.countryId}`]);
  }
});
  }

  loadRegionInfo(): void {
    this.referenceDataService.getRegionById(this.regionId).subscribe({
      next: (region) => this.regionName = region.name,
      error: () => {}
    });
  }

  onSubmit(): void {
    if (this.cityForm.invalid) {
      this.cityForm.markAllAsTouched();
      Swal.fire({
        icon: 'warning',
        title: 'Formulaire invalide',
        text: 'Veuillez corriger les erreurs'
      });
      return;
    }

    const payload = {
      ...this.cityForm.value,
      region_id: this.regionId
    };

    this.isSaving = true;

    this.referenceDataService.updateCity(this.cityId, payload).subscribe({
      next: () => {
        this.isSaving = false;
        Swal.fire({
          icon: 'success',
          title: 'Ville modifiée',
          text: 'La ville a été mise à jour avec succès',
          timer: 2500,
          showConfirmButton: false
        });

        this.router.navigate([`/reference-data/countries/${this.countryId}`]);
      },
      error: (err) => {
        this.isSaving = false;
        Swal.fire({
          icon: 'error',
          title: 'Erreur',
          text: err?.error?.message || 'Une erreur est survenue'
        });
      }
    });
  }

  onCancel(): void {
    if (this.cityForm.dirty) {
      Swal.fire({
        title: 'Annuler ?',
        text: 'Les modifications non enregistrées seront perdues.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Oui',
        cancelButtonText: 'Non'
      }).then((res) => {
        if (res.isConfirmed) this.router.navigate([`/reference-data/countries/${this.countryId}`]);
      });
    } else {
      this.router.navigate([`/reference-data/countries/${this.countryId}`]);
    }
  }

  getErrorMessage(field: string): string {
    const ctrl = this.cityForm.get(field);
    if (!ctrl || !ctrl.errors) return '';
    if (ctrl.hasError('required')) return 'Ce champ est obligatoire';
    if (ctrl.hasError('maxlength')) return `Maximum ${ctrl.errors['maxlength'].requiredLength} caractères`;
    if (ctrl.hasError('min')) return 'Valeur trop petite';
    return '';
  }

}
