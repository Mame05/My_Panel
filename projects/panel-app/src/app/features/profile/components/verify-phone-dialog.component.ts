// ================================================================
// VERIFY PHONE DIALOG - Dialog pour vérifier le téléphone par OTP
// projects/panel-app/src/app/features/profile/components/verify-phone-dialog.component.ts
// VERSION AMÉLIORÉE
// ================================================================

import { Component, OnInit, OnDestroy, Inject, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '@services/auth/auth.service';

@Component({
  selector: 'panel-verify-phone-dialog',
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
  templateUrl: './verify-phone-dialog.component.html',
  styleUrls: ['./verify-phone-dialog.component.scss']
})
export class VerifyPhoneDialogComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('codeInput') codeInput?: ElementRef<HTMLInputElement>;

  otpForm!: FormGroup;
  step: 'send' | 'verify' | 'success' = 'send';
  loading = false;
  sendingOTP = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  phone: string = '';

  countdown = 0;
  private countdownInterval: any;

  // Limite de tentatives
  attempts = 0;
  maxAttempts = 5;
  resendCount = 0;
  maxResends = 3;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    public dialogRef: MatDialogRef<VerifyPhoneDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { phone: string }
  ) {
    this.phone = data.phone || '';
  }

  ngOnInit() {
    this.initForm();

    // Vérifier que le téléphone est défini
    if (!this.phone) {
      this.errorMessage = 'Aucun numéro de téléphone associé au compte';
      return;
    }
  }

  ngAfterViewInit() {
    // Auto-focus sur le champ code quand on passe à l'étape verify
    if (this.step === 'verify' && this.codeInput) {
      setTimeout(() => this.codeInput?.nativeElement.focus(), 300);
    }
  }

  ngOnDestroy() {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
  }

  /**
   * Initialiser le formulaire
   */
  private initForm() {
    this.otpForm = this.fb.group({
      code: ['', [
        Validators.required,
        Validators.minLength(6),
        Validators.maxLength(6),
        Validators.pattern(/^\d{6}$/)
      ]]
    });
  }

  /**
   * Envoyer le code OTP
   */
  async sendOTP() {
    this.sendingOTP = true;
    this.errorMessage = null;

    try {
      // ✅ APPEL API RÉEL
      await this.authService.requestPhoneVerification().toPromise();

      console.log('✅ OTP SENT SUCCESSFULLY');

      this.step = 'verify';
      this.startCountdown();

      // Auto-focus sur le champ après changement d'étape
      setTimeout(() => this.codeInput?.nativeElement.focus(), 300);

    } catch (error: any) {
      console.error('❌ ERROR SENDING OTP:', error);

      // Gestion d'erreurs spécifiques
      if (error?.status === 400) {
        this.errorMessage = error?.error?.message || 'Téléphone déjà vérifié ou données invalides';
      } else if (error?.status === 429) {
        this.errorMessage = 'Trop de tentatives. Veuillez réessayer plus tard.';
      } else {
        this.errorMessage = 'Erreur lors de l\'envoi du code. Veuillez réessayer.';
      }
    } finally {
      this.sendingOTP = false;
    }
  }

  /**
   * Renvoyer le code OTP
   */
  async resendOTP() {
    // Vérifier la limite de renvois
    if (this.resendCount >= this.maxResends) {
      this.errorMessage = `Limite de ${this.maxResends} renvois atteinte. Réessayez plus tard.`;
      return;
    }

    this.sendingOTP = true;
    this.errorMessage = null;
    this.otpForm.reset();
    this.attempts = 0; // Réinitialiser les tentatives

    try {
      // ✅ APPEL API RÉEL
      await this.authService.resendPhoneOtp(this.phone).toPromise();

      console.log('✅ OTP RESENT SUCCESSFULLY');

      this.resendCount++;
      this.startCountdown();

      // Message de succès temporaire
      this.successMessage = 'Nouveau code envoyé !';
      setTimeout(() => this.successMessage = null, 3000);

    } catch (error: any) {
      console.error('❌ ERROR RESENDING OTP:', error);

      if (error?.status === 400) {
        this.errorMessage = error?.error?.message || 'Limite de renvoi quotidienne dépassée (3 max)';
      } else if (error?.status === 429) {
        this.errorMessage = 'Trop de tentatives. Veuillez réessayer plus tard.';
      } else {
        this.errorMessage = 'Erreur lors du renvoi du code';
      }
    } finally {
      this.sendingOTP = false;
    }
  }

  /**
   * Vérifier le code OTP
   */
  async verifyOTP() {
    if (this.otpForm.invalid) {
      return;
    }

    // Vérifier la limite de tentatives
    if (this.attempts >= this.maxAttempts) {
      this.errorMessage = `Limite de ${this.maxAttempts} tentatives atteinte. Demandez un nouveau code.`;
      return;
    }

    this.loading = true;
    this.errorMessage = null;
    this.attempts++;

    try {
      const code = this.otpForm.get('code')?.value;

      // ✅ APPEL API RÉEL
      const result = await this.authService.verifyPhone(code).toPromise();

      console.log('✅ PHONE VERIFIED SUCCESSFULLY:', result);

      // Afficher message de succès
      this.step = 'success';
      this.successMessage = result?.message || 'Téléphone vérifié avec succès !';

      // Fermer après 2 secondes
      setTimeout(() => {
        this.dialogRef.close({
          success: true,
          verified: true,
          bonusXp: result?.bonusXp,
          bonusPoints: result?.bonusPoints,
          accountActivated: result?.accountActivated
        });
      }, 2000);

    } catch (error: any) {
      console.error('❌ ERROR VERIFYING OTP:', error);

      // Gestion d'erreurs spécifiques
      if (error?.status === 400) {
        const message = error?.error?.message || '';

        if (message.includes('invalide') || message.includes('incorrect')) {
          this.errorMessage = `Code incorrect (${this.attempts}/${this.maxAttempts} tentatives)`;
        } else if (message.includes('expiré')) {
          this.errorMessage = 'Code expiré. Demandez un nouveau code.';
        } else if (message.includes('déjà vérifié')) {
          this.errorMessage = 'Téléphone déjà vérifié';
          setTimeout(() => this.dialogRef.close({ success: false }), 2000);
        } else {
          this.errorMessage = message || 'Code invalide';
        }
      } else if (error?.status === 401) {
        this.errorMessage = 'Session expirée. Veuillez vous reconnecter.';
      } else {
        this.errorMessage = 'Erreur lors de la vérification. Veuillez réessayer.';
      }

      // Si toutes les tentatives sont épuisées
      if (this.attempts >= this.maxAttempts) {
        this.errorMessage = `Limite de ${this.maxAttempts} tentatives atteinte. Demandez un nouveau code.`;
        this.otpForm.disable();
      }

    } finally {
      this.loading = false;
    }
  }

  /**
   * Démarrer le compte à rebours de 60 secondes
   */
  private startCountdown() {
    this.countdown = 60;

    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }

    this.countdownInterval = setInterval(() => {
      this.countdown--;

      if (this.countdown <= 0) {
        clearInterval(this.countdownInterval);
      }
    }, 1000);
  }

  /**
   * Masquer partiellement le numéro de téléphone
   */
  get maskedPhone(): string {
    if (!this.phone || this.phone.length < 8) return this.phone;

    const visible = 4;
    const start = this.phone.substring(0, visible);
    const end = this.phone.substring(this.phone.length - visible);
    const middle = '*'.repeat(this.phone.length - visible * 2);

    return `${start}${middle}${end}`;
  }

  /**
   * Texte du bouton de renvoi
   */
  get resendButtonText(): string {
    const remaining = this.maxResends - this.resendCount;
    return `Renvoyer le code (${remaining} restant${remaining > 1 ? 's' : ''})`;
  }

  /**
   * Annuler et fermer
   */
  cancel() {
    this.dialogRef.close({ success: false });
  }
}
