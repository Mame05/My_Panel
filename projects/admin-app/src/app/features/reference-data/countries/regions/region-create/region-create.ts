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
  selector: 'app-region-create',
  standalone: true,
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
  templateUrl: './region-create.html',
  styleUrl: './region-create.scss',
})
export class RegionCreate implements OnInit {
  regionForm!: FormGroup;
  countryId!: number;
  countryName: string = '';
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
    this.initForm();
    this.loadCountryInfo();
  }

  /** FORMULAIRE **/
  initForm(): void {
    this.regionForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(100)]],
      code: ['', [Validators.required, Validators.maxLength(20)]],
      is_capital: [false],
      is_urban: [true],
      population: [null, [Validators.min(0)]],
      is_active: [true],
      sort_order: [0, [Validators.min(0)]]
    });
  }
  /** CHARGER LE PAYS POUR AFFICHER LE NOM */
  loadCountryInfo(): void {
    console.log('countryId:', this.countryId);
    this.referenceDataService.getCountryById(this.countryId).subscribe({
      next: (country) => {
        this.countryName = country.name;
        this.isLoading = false;
      },
      error: () => {
        this.snackBar.open('Impossible de charger le pays', 'Fermer', { duration: 3000 });
        this.router.navigate(['/reference-data/countries']);
      }
    });
  }

  /** SUBMIT DU FORMULAIRE */
  onSubmit(): void {
    if (this.regionForm.invalid) {
      this.regionForm.markAllAsTouched();
      Swal.fire({
        icon: 'warning',
        title: 'Formulaire invalide',
        text: 'Veuillez corriger les erreurs'
      });
      return;
    }

    const payload = {
      ...this.regionForm.value,
      country_id: this.countryId
    };

    this.isSaving = true;

    this.referenceDataService.createRegion(payload).subscribe({
      next: () => {
        this.isSaving = false;
        Swal.fire({
          icon: 'success',
          title: 'Région créée',
          text: 'La région a été ajoutée avec succès',
          timer: 2500,
          showConfirmButton: false
        });

        // Retour à la liste des régions du pays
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
 
  /** ANNULER */
  onCancel(): void {
    if (this.regionForm.dirty) {
      Swal.fire({
        title: 'Annuler ?',
        text: 'Les modifications non enregistrées seront perdues.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Oui',
        cancelButtonText: 'Non'
      }).then((res) => {
        if (res.isConfirmed) {
          this.router.navigate([`/reference-data/countries/${this.countryId}`]);
        }
      });
    } else {
      this.router.navigate([`/reference-data/countries/${this.countryId}`]);
    }
  }

  /** ERREURS FORMULAIRE */
  getErrorMessage(field: string): string {
    const ctrl = this.regionForm.get(field);
    if (!ctrl || !ctrl.errors) return '';

    if (ctrl.hasError('required')) return 'Ce champ est obligatoire';
    if (ctrl.hasError('maxlength')) return `Maximum ${ctrl.errors['maxlength'].requiredLength} caractères`;
    if (ctrl.hasError('min')) return 'Valeur trop petite';

    return '';
  }
}
