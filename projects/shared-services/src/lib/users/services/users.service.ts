// users.service.ts - Version corrigée

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import {
  User,
  UserStats,
  UsersResponse,
} from '../models/user.interface';
import { UserQueryParams } from '../dto/user-query.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { UpdateUserStatusDto } from '../dto/update-user-status.dto';
import { ChangePasswordDto } from '../dto/change-password.dto';
import {UserSession} from '../../auth/auth.service';
import {environment} from '@env/admin';
import {CreateUserDto} from '@services/users/dto/create-user.dto';


export interface AvatarUrls {
  thumbnail: string;  // 50x50
  small: string;      // 100x100
  medium: string;     // 200x200
  large: string;      // 400x400
}

export interface UploadAvatarResponse {
  message: string;
  user: {
    id: number;
    firstname: string;
    lastname: string;
    email: string;
    avatar_url: string;
    avatar_metadata: {
      width: number;
      height: number;
      format: string;
      size: number;
      createdAt: string;
    };
  };
  avatarUrls: AvatarUrls;
}

@Injectable({
  providedIn: 'root'
})
export class UsersService {
  private readonly apiUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) {}

  // ================================================================
  // ADMIN ENDPOINTS - Gestion complète des utilisateurs
  // ================================================================

  /**
   * Récupérer tous les utilisateurs avec pagination et filtres (ADMIN)
   */
  getAllUsers(params?: UserQueryParams): Observable<UsersResponse> {
    let httpParams = new HttpParams();

    if (params) {
      // Gestion spéciale pour page et limit - s'assurer qu'ils sont des strings
      if (params.page !== undefined && params.page !== null) {
        httpParams = httpParams.set('page', params.page.toString());
      }
      if (params.limit !== undefined && params.limit !== null) {
        httpParams = httpParams.set('limit', params.limit.toString());
      }

      // Autres paramètres
      if (params.search) {
        httpParams = httpParams.set('search', params.search);
      }
      if (params.status) {
        httpParams = httpParams.set('status', params.status);
      }
      if (params.role) {
        httpParams = httpParams.set('role', params.role);
      }
      if (params.region) {
        httpParams = httpParams.set('region', params.region);
      }
      if (params.sort) {
        httpParams = httpParams.set('sort', params.sort);
      }
      if (params.order) {
        httpParams = httpParams.set('order', params.order);
      }
    }

    return this.http.get<UsersResponse>(this.apiUrl, { params: httpParams });
  }

  /**
   * Statistiques des utilisateurs (ADMIN)
   * Transforme la réponse du backend vers le format attendu par le frontend
   */
  getUserStats(): Observable<UserStats> {
    return this.http.get<any>(`${this.apiUrl}/statistics`).pipe(
      map((response) => this.transformStatsResponse(response))
    );
  }

  /**
   * Transforme la réponse des stats du backend vers le format frontend
   */
  private transformStatsResponse(response: any): UserStats {
    // Créer un objet by_status à partir de status_distribution
    const byStatus: any = {
      active: 0,
      inactive: 0,
      suspended: 0,
      banned: 0
    };

    if (response.status_distribution) {
      response.status_distribution.forEach((item: any) => {
        if (byStatus.hasOwnProperty(item.status)) {
          byStatus[item.status] = item.count;
        }
      });
    }

    // Si overview existe, utiliser aussi ces valeurs
    if (response.overview) {
      byStatus.active = response.overview.active_users || byStatus.active;
      byStatus.inactive = response.overview.inactive_users || byStatus.inactive;
      byStatus.banned = response.overview.banned_users || byStatus.banned;
    }

    return {
      total_users: response.overview?.total_users || 0,
      active_users: response.overview?.active_users || 0,
      inactive_users: response.overview?.inactive_users || 0,
      banned_users: response.overview?.banned_users || 0,
      new_users_today: 0, // Pas fourni par le backend
      new_users_week: 0,  // Pas fourni par le backend
      new_users_month: response.overview?.new_users_last_30_days || 0,
      by_status: byStatus,
      by_country: response.countries || [],
      by_level: [] // Pas fourni par le backend
    };
  }

  /**
   * Récupérer un utilisateur par ID (ADMIN)
   */
  getUserById(id: number): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/${id}`);
  }

  /**
   * Mettre à jour un utilisateur (ADMIN)
   */
  updateUser(id: number, data: UpdateUserDto): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/${id}`, data);
  }

  /**
   * Changer le statut d'un utilisateur (ADMIN)
   */
  updateUserStatus(id: number, data: UpdateUserStatusDto): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/${id}/status`, data);
  }

  /**
   * Supprimer un utilisateur (ADMIN)
   */
  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  /**
   * Changer le mot de passe d'un utilisateur (ADMIN)
   */
  changeUserPassword(id: number, data: ChangePasswordDto): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}/password`, data);
  }

  /**
   * Récupérer les sessions d'un utilisateur (ADMIN)
   */
  getUserSessions(id: number): Observable<UserSession[]> {
    return this.http.get<UserSession[]>(`${this.apiUrl}/${id}/sessions`);
  }

  /**
   * Déconnecter toutes les sessions d'un utilisateur (ADMIN)
   */
  logoutUserAllSessions(id: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/${id}/logout-all`, {});
  }

  /**
   * Récupérer les badges d'un utilisateur
   */
  getUserBadges(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}/badges`);
  }

  /**
   * Récupérer l'historique des sondages d'un utilisateur
   */
  getUserSurveys(id: number, page: number = 1, limit: number = 20): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());
    return this.http.get(`${this.apiUrl}/${id}/surveys`, { params });
  }

  /**
   * Récupérer l'historique des paiements d'un utilisateur
   */
  getUserPayments(id: number, status?: string): Observable<any> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get(`${this.apiUrl}/${id}/payments`, { params });
  }

  /**
   * Rechercher des utilisateurs
   */
  searchUsers(searchTerm: string, limit: number = 10): Observable<any> {
    const params = new HttpParams()
      .set('q', searchTerm)
      .set('limit', limit.toString());
    return this.http.get(`${this.apiUrl}/search`, { params });
  }

  /**
   * Exporter les utilisateurs (ADMIN)
   * @param params - Filtres de requête
   * @param format - Format d'export: 'xlsx' ou 'csv'
   */
  exportUsers(params?: UserQueryParams, format: 'xlsx' | 'csv' = 'xlsx'): Observable<Blob> {
    let httpParams = new HttpParams();

    // ✅ Ajouter le format
    httpParams = httpParams.set('format', format);

    if (params) {
      Object.keys(params).forEach(key => {
        const value = params[key as keyof UserQueryParams];
        if (value !== undefined && value !== null && value !== '') {
          httpParams = httpParams.set(key, value.toString());
        }
      });
    }

    return this.http.get(`${this.apiUrl}/export`, {
      params: httpParams,
      responseType: 'blob'
    });
  }

  // ================================================================
  // BULK OPERATIONS - Opérations en masse
  // ================================================================

  /**
   * Mettre à jour le statut de plusieurs utilisateurs
   */
  bulkUpdateStatus(userIds: number[], status: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/bulk/status`, {
      userIds,
      status
    });
  }

  /**
   * Supprimer plusieurs utilisateurs
   */
  bulkDelete(userIds: number[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/bulk/delete`, {
      userIds
    });
  }

  /**
   * Envoyer un message à plusieurs utilisateurs
   */
  bulkSendMessage(userIds: number[], message: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/bulk/message`, {
      userIds,
      message
    });
  }

  // ================================================================
  // PANEL ENDPOINTS - Pour l'interface panélistes
  // ================================================================

  /**
   * Récupérer son propre profil (PANEL)
   */
  getMyProfile(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/me`);
  }

  /**
   * Mettre à jour son propre profil (PANEL)
   */
  updateMyProfile(data: UpdateUserDto): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/me`, data);
  }

  /**
   * Changer son propre mot de passe (PANEL)
   */
  changeMyPassword(data: ChangePasswordDto): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/me/password`, data);
  }

  /**
   * Mes sessions actives (PANEL)
   */
  getMySessions(): Observable<UserSession[]> {
    return this.http.get<UserSession[]>(`${this.apiUrl}/me/sessions`);
  }

  /**
   * Révoquer mes autres sessions (PANEL)
   */
  revokeMyOtherSessions(): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/me/sessions/others`);
  }

  /**
   * Supprimer mon compte (PANEL)
   */
  deleteMyAccount(password: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/me`, {
      body: { password }
    });
  }

  // ================================================================
  // HELPER METHODS
  // ================================================================

  /**
   * Formater le nom complet
   */
  getFullName(user: User): string {
    const firstname = user.firstname || '';
    const lastname = user.lastname || '';
    return `${firstname} ${lastname}`.trim() || 'Utilisateur';
  }

  /**
   * Obtenir le badge de statut avec couleur
   */
  getStatusBadge(status: string): { label: string; color: string; class: string } {
    const badges = {
      active: {
        label: 'Actif',
        color: '#10b981',
        class: 'bg-green-100 text-green-800 border-green-200'
      },
      inactive: {
        label: 'Inactif',
        color: '#6b7280',
        class: 'bg-gray-100 text-gray-800 border-gray-200'
      },
      suspended: {
        label: 'Suspendu',
        color: '#f59e0b',
        class: 'bg-yellow-100 text-yellow-800 border-yellow-200'
      },
      banned: {
        label: 'Banni',
        color: '#ef4444',
        class: 'bg-red-100 text-red-800 border-red-200'
      }
    };
    return badges[status as keyof typeof badges] || badges.inactive;
  }

  /**
   * Formater les points avec séparateurs
   */
  formatPoints(points: number | undefined): string {
    if (points === undefined || points === null) return '0';
    return new Intl.NumberFormat('fr-FR').format(points);
  }

  /**
   * Calculer le pourcentage de progression vers le niveau suivant
   */
  getLevelProgress(user: User): number {
    if (!user.next_level_xp || user.next_level_xp === 0) return 100;
    if (!user.xp) return 0;
    return Math.min(100, Math.max(0, (user.xp / user.next_level_xp) * 100));
  }

  /**
   * Obtenir la couleur du niveau
   */
  getLevelColor(level: number): string {
    if (level >= 50) return '#8b5cf6'; // Purple - Expert
    if (level >= 30) return '#3b82f6'; // Blue - Advanced
    if (level >= 15) return '#10b981'; // Green - Intermediate
    if (level >= 5) return '#f59e0b';  // Yellow - Beginner
    return '#6b7280'; // Gray - Novice
  }

  /**
   * Formater la durée depuis la dernière connexion
   */
  getLastLoginText(lastLogin?: string): string {
    if (!lastLogin) return 'Jamais connecté';

    try {
      const now = new Date();
      const login = new Date(lastLogin);
      const diffMs = now.getTime() - login.getTime();

      if (diffMs < 0) return 'Date invalide';

      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffMinutes = Math.floor(diffMs / (1000 * 60));

      if (diffDays > 365) return 'Plus d\'un an';
      if (diffDays > 30) return `Il y a ${Math.floor(diffDays / 30)} mois`;
      if (diffDays > 0) return `Il y a ${diffDays} jour${diffDays > 1 ? 's' : ''}`;
      if (diffHours > 0) return `Il y a ${diffHours}h`;
      if (diffMinutes > 0) return `Il y a ${diffMinutes}min`;
      return 'À l\'instant';
    } catch (error) {
      console.error('Erreur parsing date:', error);
      return 'Date invalide';
    }
  }

  /**
   * Obtenir les initiales d'un utilisateur
   */
  getInitials(user: User): string {
    const first = user.firstname?.charAt(0) || '';
    const last = user.lastname?.charAt(0) || '';
    return `${first}${last}`.toUpperCase() || 'U';
  }










  // ================================================================
  // AVATAR MANAGEMENT - Gestion des avatars utilisateurs
  // ================================================================

  /**
   * 📸 Upload mon avatar (utilisateur connecté)
   */
  uploadMyAvatar(file: File): Observable<UploadAvatarResponse> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<UploadAvatarResponse>(
      `${this.apiUrl}/me/avatar`,
      formData
    );
  }

  /**
   * 🗑️ Supprimer mon avatar (utilisateur connecté)
   */
  deleteMyAvatar(): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${this.apiUrl}/me/avatar`
    );
  }

  /**
   * 🖼️ Obtenir les URLs de mon avatar en différentes tailles
   */
  getMyAvatarUrls(): Observable<AvatarUrls | null> {
    return this.http.get<AvatarUrls | null>(
      `${this.apiUrl}/me/avatar/urls`
    );
  }

  /**
   * 📸 Upload avatar d'un utilisateur (Admin)
   */
  uploadUserAvatar(userId: number, file: File): Observable<UploadAvatarResponse> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<UploadAvatarResponse>(
      `${this.apiUrl}/${userId}/avatar`,
      formData
    );
  }

  /**
   * 🗑️ Supprimer avatar d'un utilisateur (Admin)
   */
  deleteUserAvatar(userId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${this.apiUrl}/${userId}/avatar`
    );
  }


  /**
   * 🔐 Réinitialiser le mot de passe d'un utilisateur (Admin)
   * Ne nécessite pas l'ancien mot de passe
   */
  adminResetPassword(userId: number, newPassword: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${userId}/reset-password`, {
      new_password: newPassword
    });
  }



  /**
   * Créer un nouvel utilisateur (ADMIN)
   */
  createUser(data: CreateUserDto): Observable<User> {
    return this.http.post<User>(this.apiUrl, data);
  }



}
