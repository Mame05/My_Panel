// ================================================================
// PROFILE COMPONENT - AVEC TENANT SERVICE
// projects/panel-app/src/app/features/profile/profile.component.ts
// ================================================================
// ✅ MODIF: Utilise TenantService pour XP/Level/Points par tenant
// ================================================================

import { Component, OnInit, inject, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService, User } from '@services/auth/auth.service';
import { TenantService } from '@services/tenant/tenant.service';  // ✅ AJOUT
import { EditProfileDialogComponent } from './components/edit-profile-dialog.component';
import { ChangePasswordDialogComponent } from './components/change-password-dialog.component';
import { VerifyPhoneDialogComponent } from './components/verify-phone-dialog.component';
import { AvatarUploadComponent } from './components/avatar-upload.component';
import { ProfileCompletionCardComponent } from './components/profile-completion-card.component';

const LEVEL_CONFIG = {
  XP_PER_LEVEL: 100,
  MAX_LEVEL: 999,
};

@Component({
  selector: 'panel-profile',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatProgressBarModule,
    MatSnackBarModule,
    MatTooltipModule,
    AvatarUploadComponent,
    ProfileCompletionCardComponent
  ],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  // Services
  private authService = inject(AuthService);
  private tenantService = inject(TenantService);  // ✅ AJOUT
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  // State
  user: User | null = null;
  loading = true;
  error: string | null = null;

  // ================================================================
  // ✅ COMPUTED - XP/LEVEL/POINTS DU TENANT (via TenantService)
  // ================================================================

  /** XP total du tenant */
  get tenantXp(): number {
    return this.tenantService.xp();
  }

  /** Niveau du tenant */
  get tenantLevel(): number {
    return this.tenantService.level();
  }

  /** Points disponibles du tenant */
  get tenantAvailablePoints(): number {
    return this.tenantService.availablePoints();
  }

  /** Points totaux du tenant */
  get tenantTotalPoints(): number {
    return this.tenantService.totalPoints();
  }

  /** Progression XP vers prochain niveau (%) */
  get tenantXpProgress(): number {
    return this.tenantService.xpProgress();
  }

  /** Seuil XP du prochain niveau */
  get tenantNextLevelThreshold(): number {
    return this.tenantLevel * LEVEL_CONFIG.XP_PER_LEVEL;
  }

  // ================================================================
  // LIFECYCLE
  // ================================================================

  ngOnInit() {
    this.loadProfile();

    // ✅ AJOUT: Charger le balance du tenant si pas encore chargé
    if (!this.tenantService.balanceLoaded()) {
      this.tenantService.loadBalance().subscribe({
        next: (balance) => {
          console.log('💰 Profile: Tenant balance loaded:', balance);
        }
      });
    }
  }

  loadProfile() {
    this.loading = true;
    this.error = null;

    this.authService.getProfile().subscribe({
      next: (user) => {
        this.user = user;
        console.log('✅ Profile loaded:', this.user);

        // ✅ LOG pour debug - compare données globales vs tenant
        console.log('📊 Profile XP Data:', {
          fromUser: {
            xp: user.xp,
            level: user.level,
            points: user.available_points,
          },
          fromTenantService: {
            xp: this.tenantXp,
            level: this.tenantLevel,
            points: this.tenantAvailablePoints,
          },
          note: 'TenantService = données spécifiques au tenant'
        });

        this.loading = false;
      },
      error: (err) => {
        console.error('❌ Erreur chargement profil:', err);
        this.error = 'Impossible de charger le profil';
        this.loading = false;
      }
    });
  }

  // ================================================================
  // MÉTHODES XP/LEVEL (utilisent maintenant TenantService)
  // ================================================================

  /** ✅ CORRIGÉ : Utilise TenantService */
  getLevelProgress(): number {
    return this.tenantXpProgress;
  }

  /** ✅ CORRIGÉ : Utilise TenantService */
  getCalculatedLevel(): number {
    return this.tenantLevel;
  }

  /** ✅ CORRIGÉ : Utilise TenantService */
  getNextLevelThreshold(): number {
    return this.tenantNextLevelThreshold;
  }

  /** ✅ NOUVEAU : XP du tenant */
  getTenantXp(): number {
    return this.tenantXp;
  }

  /** ✅ NOUVEAU : Points disponibles du tenant */
  getTenantAvailablePoints(): number {
    return this.tenantAvailablePoints;
  }

  /** ✅ NOUVEAU : Points totaux du tenant */
  getTenantTotalPoints(): number {
    return this.tenantTotalPoints;
  }

  // ================================================================
  // UTILITAIRES FORMAT
  // ================================================================

  formatPoints(points: number | undefined): string {
    if (!points && points !== 0) return '0';
    return new Intl.NumberFormat('fr-FR').format(points);
  }

  formatDate(date: string | undefined): string {
    if (!date) return 'N/A';
    try {
      return new Date(date).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return 'N/A';
    }
  }

  getInitials(): string {
    if (!this.user) return 'U';
    const first = this.user.firstname?.charAt(0) || '';
    const last = this.user.lastname?.charAt(0) || '';
    return `${first}${last}`.toUpperCase();
  }

  getStatusColor(): string {
    if (!this.user) return '#9ca3af';
    return {
      'active': '#10b981',
      'inactive': '#f59e0b',
      'suspended': '#f59e0b',
      'banned': '#ef4444'
    }[this.user.status] || '#9ca3af';
  }

  getGenderLabel(gender: string): string {
    const labels: { [key: string]: string } = {
      'male': 'Homme',
      'female': 'Femme',
      'other': 'Autre',
      'homme': 'Homme',
      'femme': 'Femme'
    };
    return labels[gender.toLowerCase()] || gender;
  }

  // ================================================================
  // ACTIONS
  // ================================================================

  editProfile() {
    const dialogRef = this.dialog.open(EditProfileDialogComponent, {
      width: '600px',
      maxWidth: '95vw',
      data: { user: this.user }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result?.success) {
        this.loadProfile();
        this.showSuccess('Profil mis à jour avec succès');
      }
    });
  }

  changePassword() {
    console.log('🔒 Opening Change Password Dialog');

    const dialogRef = this.dialog.open(ChangePasswordDialogComponent, {
      width: '550px',
      maxWidth: '95vw',
      disableClose: false
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result?.success) {
        console.log('✅ Mot de passe changé avec succès');
        this.showSuccess('Mot de passe modifié avec succès !');
      }
    });
  }

  verifyPhone() {
    console.log('📱 Opening Verify Phone Dialog');

    if (!this.user?.phone) {
      this.showError('Aucun numéro de téléphone associé à votre compte');
      return;
    }

    if (this.user.phone_verified) {
      this.showSuccess('Votre téléphone est déjà vérifié !');
      return;
    }

    const dialogRef = this.dialog.open(VerifyPhoneDialogComponent, {
      width: '500px',
      maxWidth: '95vw',
      disableClose: false,
      data: {
        phone: this.user.phone
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result?.success && result?.verified) {
        console.log('✅ Téléphone vérifié !', result);
        this.loadProfile();

        // ✅ Recharger le balance tenant (bonus XP peut avoir été attribué)
        this.tenantService.reloadBalance().subscribe();

        let message = 'Téléphone vérifié avec succès !';
        if (result.bonusXp) {
          message += ` 🎁 Bonus: +${result.bonusXp} XP et +${result.bonusPoints} points`;
        }
        if (result.accountActivated) {
          message += ' ✨ Compte activé !';
        }

        this.showSuccess(message);
      }
    });
  }

  handleCompletionAction(action: string): void {
    console.log('🎯 Profile completion action:', action);

    switch (action) {
      case 'verify-email':
        this.showInfo('Un email de vérification va vous être envoyé');
        break;

      case 'verify-phone':
        this.verifyPhone();
        break;

      case 'upload-avatar':
        this.scrollToAvatar();
        break;

      case 'edit-profile':
        this.editProfile();
        break;

      default:
        this.editProfile();
    }
  }

  private scrollToAvatar(): void {
    const avatarSection = document.querySelector('.avatar-section');
    if (avatarSection) {
      avatarSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
      avatarSection.classList.add('highlight');
      setTimeout(() => avatarSection.classList.remove('highlight'), 2000);
    }
  }

  copyReferralCode() {
    if (!this.user?.referral_code) {
      this.showError('Aucun code de parrainage disponible');
      return;
    }

    navigator.clipboard.writeText(this.user.referral_code).then(() => {
      this.showSuccess('Code de parrainage copié dans le presse-papier !');
    }).catch(err => {
      console.error('❌ Erreur lors de la copie:', err);
      this.fallbackCopyToClipboard(this.user?.referral_code!);
    });
  }

  private fallbackCopyToClipboard(text: string) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    try {
      const successful = document.execCommand('copy');
      if (successful) {
        this.showSuccess('Code de parrainage copié !');
      } else {
        this.showError('Erreur lors de la copie');
      }
    } catch (err) {
      console.error('❌ Fallback copy failed:', err);
      this.showError('Impossible de copier le code');
    }

    document.body.removeChild(textArea);
  }

  // ================================================================
  // NOTIFICATIONS
  // ================================================================

  showSuccess(message: string) {
    this.snackBar.open(message, 'Fermer', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['success-snackbar']
    });
  }

  showError(message: string) {
    this.snackBar.open(message, 'Fermer', {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['error-snackbar']
    });
  }

  showInfo(message: string) {
    this.snackBar.open(message, 'OK', {
      duration: 4000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['info-snackbar']
    });
  }

  onAvatarUpdated(newAvatarUrl: string) {
    console.log('🖼️ Avatar updated:', newAvatarUrl);

    if (this.user) {
      this.user.avatar_url = newAvatarUrl;
      this.loadProfile();
    }
  }
}
