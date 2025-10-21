
// EDIT PROFILE DIALOG - Version Corrigée (Sans Email/Tel modifiable)
// projects/panel-app/src/app/features/profile/components/edit-profile-dialog.component.ts
// ================================================================

import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {AuthService, User} from '@services/auth/auth.service';

@Component({
  selector: 'panel-edit-profile-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule
  ],
  template: `
    <div class="dialog-container">
      <h2 mat-dialog-title>
        <mat-icon>edit</mat-icon>
        Modifier le profil
      </h2>

      <mat-dialog-content>
        <form [formGroup]="profileForm" class="profile-form">

          <!-- Prénom & Nom -->
          <div class="form-row">
            <mat-form-field appearance="outline">
              <mat-label>Prénom</mat-label>
              <input matInput formControlName="firstname" placeholder="Votre prénom">
              <mat-icon matPrefix>person</mat-icon>
              <mat-error *ngIf="profileForm.get('firstname')?.hasError('required')">
                Le prénom est requis
              </mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Nom</mat-label>
              <input matInput formControlName="lastname" placeholder="Votre nom">
              <mat-icon matPrefix>person</mat-icon>
              <mat-error *ngIf="profileForm.get('lastname')?.hasError('required')">
                Le nom est requis
              </mat-error>
            </mat-form-field>
          </div>

          <!-- Info non modifiables -->
          <div class="info-notice">
            <mat-icon>info</mat-icon>
            <div>
              <strong>Email et téléphone</strong> ne sont pas modifiables ici.
              <br>
              <small>Pour les informations complètes (pays, profession, etc.), rendez-vous dans "Compléter mon profil".</small>
            </div>
          </div>

          <!-- Email (lecture seule) -->
          <mat-form-field appearance="outline">
            <mat-label>Email</mat-label>
            <input matInput [value]="data.user.email" readonly>
            <mat-icon matPrefix>email</mat-icon>
            <mat-icon matSuffix class="lock-icon">lock</mat-icon>
          </mat-form-field>

          <!-- Téléphone (lecture seule) -->
          <mat-form-field appearance="outline" *ngIf="data.user.phone">
            <mat-label>Téléphone</mat-label>
            <input matInput [value]="data.user.phone" readonly>
            <mat-icon matPrefix>phone</mat-icon>
            <mat-icon matSuffix class="lock-icon">lock</mat-icon>
          </mat-form-field>

          <div *ngIf="errorMessage" class="error-message">
            <mat-icon>error</mat-icon>
            {{ errorMessage }}
          </div>
        </form>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button (click)="cancel()" [disabled]="loading">
          Annuler
        </button>
        <button
          mat-raised-button
          color="primary"
          (click)="save()"
          [disabled]="!profileForm.valid || loading">
          <mat-spinner *ngIf="loading" diameter="20"></mat-spinner>
          <span>{{ loading ? 'Enregistrement...' : 'Enregistrer' }}</span>
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .dialog-container {
      min-width: 300px;
      max-width: 600px;
    }

    h2[mat-dialog-title] {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 0 0 16px 0;
      font-size: 20px;
      font-weight: 600;
      color: var(--text-primary);

      mat-icon {
        color: var(--primary-500);
      }
    }

    mat-dialog-content {
      padding: 0 24px !important;
      margin: 0;
      max-height: 70vh;
      overflow-y: auto;
    }

    .profile-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 16px 0;

      .form-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;

        @media (max-width: 600px) {
          grid-template-columns: 1fr;
        }
      }

      mat-form-field {
        width: 100%;

        input[readonly] {
          cursor: not-allowed;
          color: var(--text-secondary) !important;
          background: var(--bg-gray-50);
        }
      }

      mat-icon[matPrefix] {
        margin-right: 8px;
        color: var(--text-secondary);
      }

      .lock-icon {
        color: var(--text-light);
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
    }

    .info-notice {
      display: flex;
      gap: 12px;
      padding: 12px;
      background: rgba(59, 130, 246, 0.05);
      border: 1px solid rgba(59, 130, 246, 0.2);
      border-radius: 8px;
      margin: 8px 0;

      mat-icon {
        color: #3b82f6;
        font-size: 20px;
        width: 20px;
        height: 20px;
        flex-shrink: 0;
      }

      div {
        flex: 1;
        font-size: 13px;
        color: var(--text-secondary);

        strong {
          color: var(--text-primary);
        }

        small {
          display: block;
          margin-top: 4px;
          font-size: 12px;
        }
      }
    }

    .error-message {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      border-radius: 8px;
      color: #dc2626;
      font-size: 14px;

      mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
      }
    }

    mat-dialog-actions {
      padding: 16px 24px;
      margin: 0;
      gap: 12px;

      button {
        min-width: 100px;

        mat-spinner {
          display: inline-block;
          margin-right: 8px;
        }
      }
    }
  `]
})
export class EditProfileDialogComponent implements OnInit {
  profileForm!: FormGroup;
  loading = false;
  errorMessage: string | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    public dialogRef: MatDialogRef<EditProfileDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { user: User }
  ) {}

  ngOnInit() {
    // Seulement prénom et nom modifiables
    this.profileForm = this.fb.group({
      firstname: [this.data.user.firstname, [Validators.required, Validators.minLength(2)]],
      lastname: [this.data.user.lastname, [Validators.required, Validators.minLength(2)]]
    });
  }

  async save() {
    if (!this.profileForm.valid) return;

    this.loading = true;
    this.errorMessage = null;

    try {
      const updates = this.profileForm.value;
      await this.authService.updateProfile(updates).toPromise();

      this.dialogRef.close({ success: true });
    } catch (error: any) {
      console.error('Erreur modification profil:', error);
      this.errorMessage = error?.error?.message || 'Erreur lors de la modification du profil';
    } finally {
      this.loading = false;
    }
  }

  cancel() {
    this.dialogRef.close();
  }
}

