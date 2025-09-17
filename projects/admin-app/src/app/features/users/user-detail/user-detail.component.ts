// user-detail.component.ts - Version finale de production
import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatListModule } from '@angular/material/list';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSnackBarModule } from '@angular/material/snack-bar';

// Services & Models - Vos vrais types
import {
  UsersService,
  type User,
  type UserSession,
  type UserBadge,
  type UserSurveyHistory,
  type UserPaymentHistory, UpdateUserStatusDto
} from '../../../../../../shared-services/src/lib/users';


@Component({
  selector: 'admin-user-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    MatChipsModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatMenuModule,
    MatBadgeModule,
    MatListModule,
    MatExpansionModule,
    MatProgressBarModule,
    MatTableModule,
    MatPaginatorModule,
    MatSnackBarModule
  ],
  templateUrl: './user-detail.component.html',
  styleUrls: ['./user-detail.component.scss']
})
export class UserDetailComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private usersService = inject(UsersService);
  private snackBar = inject(MatSnackBar);

  // ✅ Signals
  user = signal<User | null>(null);
  sessions = signal<UserSession[]>([]);
  badges = signal<UserBadge[]>([]);
  surveys = signal<UserSurveyHistory[]>([]);
  payments = signal<UserPaymentHistory[]>([]);
  isLoading = signal(false);
  activeTab = signal(0);
  isUpdating = signal(false);

  // ✅ Configuration
  userId!: number;

  ngOnInit(): void {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
      this.userId = +params['id'];

      if (this.userId) {
        this.loadUserData();
      } else {
        this.showNotification('ID utilisateur invalide', 'error');
        this.goBack();
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private async loadUserData(): Promise<void> {
    this.isLoading.set(true);

    try {
      // ✅ Chargement depuis votre vraie API
      this.usersService.getUserById(this.userId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (user) => {
            this.user.set(user);
            this.isLoading.set(false);
            this.loadAdditionalData();
          },
          error: (error) => {
            console.error('Erreur lors du chargement de l\'utilisateur:', error);
            this.showNotification('Erreur lors du chargement des données utilisateur', 'error');
            this.isLoading.set(false);
            this.goBack();
          }
        });
    } catch (error) {
      console.error('Erreur:', error);
      this.isLoading.set(false);
    }
  }

  private loadAdditionalData(): void {
    // ✅ Charger les sessions (si la méthode existe)
    if (this.usersService.getUserSessions) {
      this.usersService.getUserSessions(this.userId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (sessions) => this.sessions.set(sessions || []),
          error: (error) => console.error('Erreur sessions:', error)
        });
    }

    // ✅ Charger les badges (si la méthode existe)
    if (this.usersService.getUserBadges) {
      this.usersService.getUserBadges(this.userId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (response) => this.badges.set(response?.badges || response || []),
          error: (error) => console.error('Erreur badges:', error)
        });
    }

    // ✅ Charger l'historique des sondages (si la méthode existe)
    if (this.usersService.getUserSurveys) {
      this.usersService.getUserSurveys(this.userId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (response) => this.surveys.set(response?.surveys || response || []),
          error: (error) => console.error('Erreur surveys:', error)
        });
    }

    // ✅ Charger l'historique des paiements (si la méthode existe)
    if (this.usersService.getUserPayments) {
      this.usersService.getUserPayments(this.userId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (response) => this.payments.set(response?.payments || response || []),
          error: (error) => console.error('Erreur payments:', error)
        });
    }
  }

  // ✅ Méthodes d'affichage
  getStatusColor(status: string): string {
    const colors: { [key: string]: string } = {
      'active': 'var(--success-color)',
      'inactive': 'var(--warning-color)',
      'suspended': 'var(--warning-color)',
      'banned': 'var(--error-color)'
    };
    return colors[status] || 'var(--primary-500)';
  }

  getStatusIcon(status: string): string {
    const icons: { [key: string]: string } = {
      'active': 'check_circle',
      'inactive': 'cancel',
      'suspended': 'pause_circle',
      'banned': 'block'
    };
    return icons[status] || 'help';
  }

  getRoleColor(role: string): string {
    const colors: { [key: string]: string } = {
      'panelist': 'var(--primary-500)',
      'moderator': 'var(--info-color)',
      'admin': 'var(--error-color)'
    };
    return colors[role] || 'var(--primary-500)';
  }

  getUserAvatarGradient(user: User): string {
    const gradients = [
      'linear-gradient(135deg, var(--primary-500) 0%, var(--primary-600) 100%)',
      'linear-gradient(135deg, #ec4899 0%, #be185d 100%)',
      'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
      'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)'
    ];
    return gradients[user.id % gradients.length];
  }

  getInitials(user: User): string {
    const firstname = user.firstname || '';
    const lastname = user.lastname || '';
    return `${firstname.charAt(0)}${lastname.charAt(0)}`.toUpperCase() || 'U';
  }

  getFullName(user: User): string {
    return `${user.firstname || ''} ${user.lastname || ''}`.trim() || 'Utilisateur';
  }

  formatDate(date: string | undefined): string {
    if (!date) return 'N/A';
    try {
      return new Date(date).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Date invalide';
    }
  }

  calculateAge(birthDate: string | undefined): number {
    if (!birthDate) return 0;
    try {
      const today = new Date();
      const birth = new Date(birthDate);
      let age = today.getFullYear() - birth.getFullYear();
      const monthDiff = today.getMonth() - birth.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
      }
      return age;
    } catch {
      return 0;
    }
  }

  getLevelProgress(user: User): number {
    if (!user.next_level_xp || user.next_level_xp <= 0) return 100;
    return Math.min(100, Math.max(0, (user.xp / user.next_level_xp) * 100));
  }

  getActivityStatus(lastLogin?: string): string {
    if (!lastLogin) return 'never';

    try {
      const now = new Date();
      const login = new Date(lastLogin);
      const diffHours = (now.getTime() - login.getTime()) / (1000 * 60 * 60);

      if (diffHours <= 1) return 'online';
      if (diffHours <= 24) return 'today';
      if (diffHours <= 168) return 'week';
      return 'inactive';
    } catch {
      return 'inactive';
    }
  }

  getActivityStatusText(lastLogin?: string): string {
    const status = this.getActivityStatus(lastLogin);
    const texts: { [key: string]: string } = {
      'online': 'En ligne',
      'today': 'Actif aujourd\'hui',
      'week': 'Actif cette semaine',
      'inactive': 'Inactif',
      'never': 'Jamais connecté'
    };
    return texts[status] || 'Statut inconnu';
  }

  formatPoints(points: number): string {
    if (points >= 1000000) return `${(points / 1000000).toFixed(1)}M`;
    if (points >= 1000) return `${(points / 1000).toFixed(1)}K`;
    return points.toString();
  }

  formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes === 0) {
      return `${remainingSeconds}s`;
    } else if (remainingSeconds === 0) {
      return `${minutes}min`;
    } else {
      return `${minutes}min ${remainingSeconds}s`;
    }
  }

  getPaymentStatusText(status: string): string {
    const statusTexts: { [key: string]: string } = {
      'pending': 'En attente',
      'approved': 'Approuvé',
      'rejected': 'Rejeté',
      'paid': 'Payé'
    };
    return statusTexts[status] || status;
  }

  // ✅ Actions avec votre vraie API
  async editUser(): Promise<void> {
    this.router.navigate(['/admin/users', this.userId, 'edit']);
  }

  async toggleUserStatus(): Promise<void> {
    const user = this.user();
    if (!user || this.isUpdating()) return;

    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    const actionText = newStatus === 'active' ? 'activer' : 'désactiver';

    if (!confirm(`Êtes-vous sûr de vouloir ${actionText} cet utilisateur ?`)) return;

    this.isUpdating.set(true);

    try {
      const statusDto: UpdateUserStatusDto = {
        status: newStatus,
        reason: `Changement de statut depuis l'interface admin`
      };

      this.usersService.updateUserStatus(this.userId, statusDto)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.showNotification(`Utilisateur ${actionText} avec succès`, 'success');
            this.loadUserData();
            this.isUpdating.set(false);
          },
          error: (error) => {
            console.error('Erreur lors du changement de statut:', error);
            this.showNotification(`Erreur lors du changement de statut`, 'error');
            this.isUpdating.set(false);
          }
        });
    } catch (error) {
      console.error('Erreur:', error);
      this.isUpdating.set(false);
    }
  }

  async suspendUser(): Promise<void> {
    if (!confirm('Êtes-vous sûr de vouloir suspendre cet utilisateur ?')) return;

    this.isUpdating.set(true);

    try {
      const statusDto: UpdateUserStatusDto = {
        status: 'suspended',
        reason: 'Suspension temporaire depuis l\'interface admin'
      };

      this.usersService.updateUserStatus(this.userId, statusDto)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.showNotification('Utilisateur suspendu avec succès', 'success');
            this.loadUserData();
            this.isUpdating.set(false);
          },
          error: (error) => {
            console.error('Erreur lors de la suspension:', error);
            this.showNotification('Erreur lors de la suspension', 'error');
            this.isUpdating.set(false);
          }
        });
    } catch (error) {
      console.error('Erreur:', error);
      this.isUpdating.set(false);
    }
  }

  async banUser(): Promise<void> {
    if (!confirm('Êtes-vous sûr de vouloir bannir définitivement cet utilisateur ?')) return;

    this.isUpdating.set(true);

    try {
      const statusDto: UpdateUserStatusDto = {
        status: 'banned',
        reason: 'Bannissement pour violation des conditions d\'utilisation'
      };

      this.usersService.updateUserStatus(this.userId, statusDto)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.showNotification('Utilisateur banni avec succès', 'success');
            this.loadUserData();
            this.isUpdating.set(false);
          },
          error: (error) => {
            console.error('Erreur lors du bannissement:', error);
            this.showNotification('Erreur lors du bannissement', 'error');
            this.isUpdating.set(false);
          }
        });
    } catch (error) {
      console.error('Erreur:', error);
      this.isUpdating.set(false);
    }
  }

  async deleteUser(): Promise<void> {
    const user = this.user();
    if (!user) return;

    const confirmText = `Supprimer définitivement l'utilisateur "${this.getFullName(user)}" ?\n\nCette action est irréversible et supprimera :\n- Toutes ses données personnelles\n- Son historique de sondages\n- Ses points et badges\n\nTapez "SUPPRIMER" pour confirmer:`;

    const confirmation = prompt(confirmText);
    if (confirmation !== 'SUPPRIMER') return;

    this.isUpdating.set(true);

    try {
      this.usersService.deleteUser(this.userId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.showNotification('Utilisateur supprimé avec succès', 'success');
            this.router.navigate(['/admin/users']);
          },
          error: (error) => {
            console.error('Erreur lors de la suppression:', error);
            this.showNotification('Erreur lors de la suppression', 'error');
            this.isUpdating.set(false);
          }
        });
    } catch (error) {
      console.error('Erreur:', error);
      this.isUpdating.set(false);
    }
  }

  async logoutAllSessions(): Promise<void> {
    if (!confirm('Déconnecter toutes les sessions actives de cet utilisateur ?')) return;

    this.isUpdating.set(true);

    try {
      if (this.usersService.logoutUserAllSessions) {
        this.usersService.logoutUserAllSessions(this.userId)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: () => {
              this.showNotification('Sessions déconnectées avec succès', 'success');
              this.loadAdditionalData();
              this.isUpdating.set(false);
            },
            error: (error) => {
              console.error('Erreur lors de la déconnexion des sessions:', error);
              this.showNotification('Erreur lors de la déconnexion', 'error');
              this.isUpdating.set(false);
            }
          });
      } else {
        this.showNotification('Fonctionnalité non disponible', 'info');
        this.isUpdating.set(false);
      }
    } catch (error) {
      console.error('Erreur:', error);
      this.isUpdating.set(false);
    }
  }

  async sendMessage(): Promise<void> {
    // ✅ TODO: Implémenter l'envoi de message selon votre logique métier
    this.showNotification('Fonctionnalité de messagerie à implémenter', 'info');
  }

  async exportUserData(): Promise<void> {
    const user = this.user();
    if (!user || this.isUpdating()) return;

    this.isUpdating.set(true);

    try {

    } catch (error) {
      console.error('Erreur:', error);
      this.isUpdating.set(false);
    }
  }

  goBack(): void {
    this.router.navigate(['/admin/users']);
  }

  // ✅ Helpers
  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 5000,
      panelClass: [`${type}-snackbar`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }
}
