// projects/shared-services/src/lib/auth/auth.service.ts - VERSION MISE À JOUR
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { tap, catchError, map } from 'rxjs/operators';
import {environment} from '../../../../admin-app/src/environments/environment';


// Interfaces basées sur EXACTEMENT votre backend
export interface Permission {
  id: number;
  name: string;
  key: string;
  resource: string;
  description?: string;
  is_active: boolean;
}

export interface RolePermission {
  id: number;
  role_id: number;
  permission_id: number;
  can_create: boolean;
  can_read: boolean;
  can_update: boolean;
  can_delete: boolean;
  can_export: boolean;
  can_approve: boolean;
  can_publish: boolean;
  constraints?: any;
  is_active: boolean;
  permission: Permission;
}

export interface Role {
  id: number;
  name: string;
  description?: string;
  key: string;
  is_active: boolean;
  priority: number;
  permissions: RolePermission[];
}

export interface User {
  // Identité de base
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  phone?: string;

  // Profil personnel
  gender?: string; // ✅ AJOUTÉ
  birth_date?: string; // ✅ AJOUTÉ - Format ISO: "1990-12-25"
  address?: string; // ✅ AJOUTÉ
  city?: string; // Champ texte libre

  // IDs des relations
  profession_id?: number; // ✅ AJOUTÉ
  education_level_id?: number; // ✅ AJOUTÉ
  region_id?: number; // ✅ AJOUTÉ
  city_id?: number; // ✅ AJOUTÉ - ID de la city_ref
  country_id?: number;
  role_id?: number;
  parent_user_id?: number; // ✅ AJOUTÉ - ID du parrain

  // Relations peuplées (optionnelles, si backend les inclut)
  role?: Role;
  country?: { // ✅ COMPLÉTÉ
    id: number;
    name: string;
    short_name?: string;
    code?: string;
  };
  region?: { // ✅ AJOUTÉ
    id: number;
    code: string;
    name: string;
    country_id: number;
  };
  city_ref?: { // ✅ AJOUTÉ - Relation avec la table cities
    id: number;
    code: string;
    name: string;
    region_id: number;
  };
  profession?: { // ✅ AJOUTÉ
    id: number;
    key: string;
    name: string;
    icon?: string;
    category?: string;
  };
  education_level?: { // ✅ AJOUTÉ
    id: number;
    key: string;
    name: string;
    level: number;
    icon?: string;
  };
  parent_user?: Partial<User>; // ✅ AJOUTÉ - Parrain

  // Données complémentaires
  profile_data?: any; // ✅ AJOUTÉ - JSON du backend

  // Gamification
  xp: number;
  level: number;
  next_level_xp: number;
  total_points: number;
  available_points: number;

  // Status & Vérification
  status: string;
  email_verified: boolean;
  phone_verified: boolean;
  phone_verified_at?: string; // ✅ AJOUTÉ
  email_verified_at?: string; // ✅ AJOUTÉ

  // Parrainage
  referral_code?: string;

  // Préférences
  language?: string; // ✅ AJOUTÉ - "fr", "en", etc.
  timezone?: string; // ✅ AJOUTÉ - "Africa/Dakar"
  notification_prefs?: any; // ✅ AJOUTÉ

  // Timestamps
  created_at: string;
  updated_at?: string; // ✅ AJOUTÉ
  last_login_at?: string;

  // Sécurité (Admin)
  failed_login_attempts?: number; // ✅ AJOUTÉ
  account_locked_until?: string; // ✅ AJOUTÉ
  two_factor_enabled?: boolean; // ✅ AJOUTÉ
  last_password_change?: string; // ✅ AJOUTÉ

  // Compteurs calculés (optionnels)
  surveys_completed?: number; // ✅ AJOUTÉ
  badges_count?: number; // ✅ AJOUTÉ
  referrals_count?: number; // ✅ AJOUTÉ


  // ✅ AJOUTEZ CES 3 CHAMPS POUR L'AVATAR :
  avatar_url?: string | null;         // URL de l'avatar
  avatar_public_id?: string | null;   // ID Cloudinary pour suppression
  avatar_metadata?: {                 // Métadonnées de l'image
    width: number;
    height: number;
    format: string;
    size: number;
    createdAt: string;
  } | null;


}

export interface LoginDto {
  login: string; // Email ou téléphone
  password: string;
}

export interface AuthResponse {
  message: string;
  user: User;
  tokens: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  };
  fraudScore: number;
  isFirstLogin: boolean;
}

export interface UserSession {
  id: number;
  user_id: number;
  token_id: string;
  ip_address: string;
  user_agent: string;
  device_type?: string;
  browser?: string;
  os?: string;
  country?: string;
  city?: string;
  is_active: boolean;
  login_at: string;
  last_activity: string;
  is_suspicious: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private readonly apiUrl = `${environment.apiUrl}/auth`;
  private readonly tokenKey = 'afrik_survey_token';
  private readonly refreshTokenKey = 'afrik_survey_refresh_token';

  // State management
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
  private permissionsSubject = new BehaviorSubject<RolePermission[]>([]);

  // Public observables
  public currentUser$ = this.currentUserSubject.asObservable();
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();
  public permissions$ = this.permissionsSubject.asObservable();

  constructor() {
    this.initializeAuth();
  }

  // ==========================================
  // GETTERS
  // ==========================================

  get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  get isAuthenticated(): boolean {
    return this.isAuthenticatedSubject.value;
  }

  get permissions(): RolePermission[] {
    return this.permissionsSubject.value;
  }

  get token(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  // ==========================================
  // AUTHENTIFICATION
  // ==========================================

   /**
   * Inscription utilisateur
   */
  register(userData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, userData);
  }

  verifyOtp(data: any) {
  return this.http.post(`${this.apiUrl}/verify-otp`, data);
}

resendOtp(data: any) {
  return this.http.post(`${this.apiUrl}/resend-otp`, data);
}


  /**
   * Connexion utilisateur
   */
  login(credentials: LoginDto): Observable<AuthResponse> {
    console.log('🔐 LOGIN ATTEMPT:', credentials.login);

    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials)
      .pipe(
        tap(response => {
          console.log('✅ LOGIN SUCCESS RESPONSE:', {
            hasTokens: !!response.tokens,
            hasUser: !!response.user,
            userRole: response.user.role?.key
          });

          this.setSession(response);
          this.updateUserState(response.user);
        }),
        catchError(error => {
          console.error('❌ LOGIN ERROR:', error);
          return this.handleError(error);
        })
      );
  }

  /**
   * Mot de passe oublié
   */
  forgotPassword(data: { login: string }) {
  return this.http.post(`${this.apiUrl}/forgot-password`, data)
    .pipe(catchError(this.handleError));
}

/**
   * Initialiser Mot de passe
   */
resetPassword(data: { phone: string; code: string; newPassword: string; confirmPassword: string }) {
  return this.http.post(`${this.apiUrl}/reset-password-otp`, data)
    .pipe(catchError(this.handleError));
}


  /**
   * Déconnexion
   */
  logout(): Observable<any> {
    return this.http.post(`${this.apiUrl}/logout`, {})
      .pipe(
        tap(() => this.clearSession()),
        catchError(() => {
          // Même si l'API échoue, on déconnecte localement
          this.clearSession();
          return throwError('Déconnexion forcée');
        })
      );
  }

  /**
   * Rafraîchir le token
   */
  refreshToken(): Observable<AuthResponse> {
    const refreshToken = localStorage.getItem(this.refreshTokenKey);

    if (!refreshToken) {
      console.error('❌ REFRESH TOKEN - No refresh token available');
      return throwError(() => new Error('Pas de refresh token disponible'));
    }

    console.log('🔄 REFRESHING TOKEN...');
    console.log('🔄 Using refresh token:', refreshToken.substring(0, 50) + '...');

    return this.http.post<AuthResponse>(`${this.apiUrl}/refresh-token`, {
      refreshToken: refreshToken  // ✅ Nom correct du paramètre
    }).pipe(
      tap(response => {
        console.log('📋 RAW REFRESH RESPONSE:', response);
        console.log('📋 RESPONSE STRUCTURE CHECK:', {
          hasMessage: !!response.message,
          hasTokens: !!response.tokens,
          hasUser: !!response.user,
          tokenStructure: response.tokens ? {
            hasAccessToken: !!response.tokens.accessToken,
            hasRefreshToken: !!response.tokens.refreshToken,
            expiresIn: response.tokens.expiresIn
          } : 'NO_TOKENS_OBJECT',
          userStructure: response.user ? {
            hasId: !!response.user.id,
            hasEmail: !!response.user.email,
            hasRole: !!response.user.role,
            permissionsCount: response.user.role?.permissions?.length || 0
          } : 'NO_USER_OBJECT'
        });

        // ✅ VÉRIFIER LA STRUCTURE EXACTE DE VOTRE BACKEND
        if (!response.tokens || !response.tokens.accessToken) {
          console.error('❌ INVALID REFRESH RESPONSE - Missing tokens structure');
          console.error('📋 Available response keys:', Object.keys(response));
          throw new Error('Structure de réponse refresh token invalide');
        }

        console.log('✅ TOKEN REFRESH SUCCESS');

        // ✅ SAUVEGARDER LES NOUVEAUX TOKENS
        this.setSession(response);

        // ✅ METTRE À JOUR L'UTILISATEUR AVEC SES PERMISSIONS
        if (response.user) {
          this.updateUserState(response.user);
          console.log('✅ USER STATE UPDATED after refresh:', {
            email: response.user.email,
            role: response.user.role?.key,
            permissionsCount: response.user.role?.permissions?.length || 0
          });
        }
      }),
      catchError(error => {
        console.error('❌ TOKEN REFRESH FAILED:', error);
        console.error('❌ Error details:', {
          status: error.status,
          statusText: error.statusText,
          message: error.error?.message,
          url: error.url
        });

        // ✅ NE PAS DÉCONNECTER AUTOMATIQUEMENT - LAISSER L'INTERCEPTOR GÉRER
        // this.clearSession(); // ❌ SUPPRIMÉ

        return throwError(() => error);
      })
    );
  }


  // ==========================================
  // PROFIL UTILISATEUR
  // ==========================================

  /**
   * Récupérer le profil complet
   */
  getProfile(): Observable<User> {
    console.log('🔍 FETCHING PROFILE from:', `${this.apiUrl}/profile/me`);

    return this.http.get<User>(`${this.apiUrl}/profile/me`)
      .pipe(
        tap(user => {
          console.log('✅ PROFILE RESPONSE:', {
            userId: user.id,
            email: user.email,
            role: user.role?.key,
            permissions: user.role?.permissions?.length || 0
          });
          this.updateUserState(user);
        }),
        catchError(error => {
          console.error('❌ PROFILE ERROR:', error);
          // 🚨 NE PAS DÉCONNECTER ICI - laisser le composant gérer
          return throwError(error);
        })
      );
  }


  /**
   * Récupérer les statistiques
   */
  getStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/profile/stats`)
      .pipe(catchError(this.handleError));
  }

  /**
   * Mettre à jour le profil
   */
  updateProfile(profileData: Partial<User>): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/profile/update`, profileData)
      .pipe(
        tap(user => this.updateUserState(user)),
        catchError(this.handleError)
      );
  }

  /**
   * Changer le mot de passe
   */
  /**
   * Changer le mot de passe
   * ✅ CORRIGÉ : Envoie maintenant en camelCase pour matcher le backend
   */
  changePassword(passwordData: {
    currentPassword: string;   // ✅ camelCase (pas current_password)
    newPassword: string;       // ✅ camelCase (pas new_password)
    confirmPassword?: string;  // ✅ Optionnel mais recommandé
  }): Observable<any> {
    return this.http.post(`${this.apiUrl}/change-password`, passwordData)
      .pipe(catchError(this.handleError));
  }

  // ==========================================
  // SESSIONS
  // ==========================================

  /**
   * Récupérer les sessions actives
   */
  getSessions(): Observable<UserSession[]> {
    return this.http.get<UserSession[]>(`${this.apiUrl}/sessions`)
      .pipe(catchError(this.handleError));
  }

  /**
   * Terminer une session
   */
  terminateSession(sessionId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/sessions/${sessionId}`)
      .pipe(catchError(this.handleError));
  }

  /**
   * Terminer toutes les autres sessions
   */
  terminateAllOtherSessions(): Observable<any> {
    return this.http.delete(`${this.apiUrl}/sessions/terminate-all`)
      .pipe(catchError(this.handleError));
  }

  // ==========================================
  // RBAC - PERMISSIONS
  // ==========================================

  /**
   * Vérifier une permission spécifique
   */
  hasPermission(resource: string, action: 'create' | 'read' | 'update' | 'delete' | 'export' | 'approve' | 'publish'): boolean {
    const user = this.currentUser;
    if (!user?.role?.permissions) return false;

    // Super admin a tous les droits
    if (user.role.key === 'super-admin') return true;

    return user.role.permissions.some(rolePermission =>
      rolePermission.permission.resource === resource &&
      rolePermission.permission.is_active &&
      rolePermission.is_active &&
      rolePermission[`can_${action}`] === true
    );
  }

  /**
   * Vérifier si l'utilisateur a AU MOINS UNE des actions
   */
  hasAnyPermission(resource: string, actions: string[]): boolean {
    return actions.some(action =>
      this.hasPermission(resource, action as any)
    );
  }

  /**
   * Vérifier le rôle
   */
  hasRole(roleKeys: string | string[]): boolean {
    const user = this.currentUser;
    if (!user?.role) return false;

    const roles = Array.isArray(roleKeys) ? roleKeys : [roleKeys];
    return roles.includes(user.role.key);
  }

  /**
   * Obtenir toutes les permissions pour une ressource
   */
  getResourcePermissions(resource: string): string[] {
    const user = this.currentUser;
    if (!user?.role?.permissions) return [];

    // Super admin a tous les droits
    if (user.role.key === 'super-admin') {
      return ['create', 'read', 'update', 'delete', 'export', 'approve', 'publish'];
    }

    const resourcePermissions = user.role.permissions.filter(rp =>
      rp.permission.resource === resource &&
      rp.permission.is_active &&
      rp.is_active
    );

    const actions: string[] = [];
    resourcePermissions.forEach(rp => {
      if (rp.can_create) actions.push('create');
      if (rp.can_read) actions.push('read');
      if (rp.can_update) actions.push('update');
      if (rp.can_delete) actions.push('delete');
      if (rp.can_export) actions.push('export');
      if (rp.can_approve) actions.push('approve');
      if (rp.can_publish) actions.push('publish');
    });

    return [...new Set(actions)];
  }

  /**
   * Vérifier si super admin
   */
  isSuperAdmin(): boolean {
    return this.hasRole('super-admin');
  }

  /**
   * Vérifier si admin
   */
  isAdmin(): boolean {
    return this.hasRole(['admin', 'super-admin']);
  }

  // ==========================================
  // UTILITAIRES
  // ==========================================

  /**
   * Récupérer le nom complet
   */
  getFullName(user?: User): string {
    const u = user || this.currentUser;
    if (!u) return '';
    return `${u.firstname} ${u.lastname}`.trim();
  }

  /**
   * Récupérer le code de parrainage
   */
  getReferralCode(): Observable<any> {
    return this.http.get(`${this.apiUrl}/referral/my-code`)
      .pipe(catchError(this.handleError));
  }

  /**
   * Récupérer les événements de sécurité
   */
  getSecurityEvents(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/security/events`)
      .pipe(catchError(this.handleError));
  }

  // ==========================================
  // MÉTHODES PRIVÉES
  // ==========================================

  /**
   * Initialiser l'authentification au démarrage
   */
  private initializeAuth(): void {
    const token = this.token;
    if (token) {
      console.log('🔍 INITIALIZING AUTH - Token found, verifying...');

      // 🚨 IMPORTANT : Ne pas appeler getProfile() ici car ça cause une boucle
      // À la place, marquer comme authentifié et laisser les composants charger le profil
      this.isAuthenticatedSubject.next(true);
      console.log('✅ AUTH STATE: Set to authenticated (token present)');

      // Optionnel : vérifier la validité du token de manière silencieuse
      // this.verifyTokenSilently();
    } else {
      console.log('❌ AUTH STATE: No token found, user not authenticated');
      this.isAuthenticatedSubject.next(false);
    }
  }

  /**
   * Configurer la session après connexion
   */
  private setSession(authResult: AuthResponse): void {
    console.log('💾 SETTING SESSION WITH:', {
      hasTokens: !!authResult.tokens,
      hasAccessToken: !!authResult.tokens?.accessToken,
      hasRefreshToken: !!authResult.tokens?.refreshToken,
      hasUser: !!authResult.user
    });

    try {
      // ✅ VÉRIFICATION STRUCTURE BACKEND
      if (!authResult.tokens) {
        console.error('❌ NO TOKENS OBJECT in response!');
        console.error('📋 AVAILABLE KEYS:', Object.keys(authResult));
        return;
      }

      const { accessToken, refreshToken } = authResult.tokens;

      if (!accessToken) {
        console.error('❌ NO ACCESS TOKEN in tokens object!');
        console.error('📋 TOKENS KEYS:', Object.keys(authResult.tokens));
        return;
      }

      if (!refreshToken) {
        console.error('⚠️ NO REFRESH TOKEN in tokens object!');
        console.error('📋 TOKENS KEYS:', Object.keys(authResult.tokens));
        // ✅ CONTINUER AVEC JUSTE L'ACCESS TOKEN SI NÉCESSAIRE
      }

      // ✅ SAUVEGARDER LES TOKENS
      localStorage.setItem(this.tokenKey, accessToken);
      console.log('✅ Access token saved:', accessToken.substring(0, 50) + '...');

      if (refreshToken) {
        localStorage.setItem(this.refreshTokenKey, refreshToken);
        console.log('✅ Refresh token saved:', refreshToken.substring(0, 50) + '...');
      }

      // ✅ METTRE À JOUR L'ÉTAT D'AUTHENTIFICATION
      this.isAuthenticatedSubject.next(true);
      console.log('✅ Authentication state updated to: true');

      // ✅ VÉRIFIER LA SAUVEGARDE
      const savedAccessToken = localStorage.getItem(this.tokenKey);
      const savedRefreshToken = localStorage.getItem(this.refreshTokenKey);

      console.log('💾 SAVED TOKENS CHECK:', {
        accessTokenSaved: !!savedAccessToken,
        refreshTokenSaved: !!savedRefreshToken,
        accessTokenLength: savedAccessToken?.length || 0,
        refreshTokenLength: savedRefreshToken?.length || 0
      });

    } catch (error) {
      console.error('❌ ERROR SETTING SESSION:', error);
      throw error;
    }
  }


  /**
   * Vider la session
   */
  public clearSession(): void {
    console.log('🧹 CLEARING SESSION...');

    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.refreshTokenKey);
    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
    this.permissionsSubject.next([]);

    console.log('✅ Session cleared, redirecting to login');
    this.router.navigate(['/login']);
  }

  /**
   * Mettre à jour l'état utilisateur
   */
  private updateUserState(user: User): void {
    console.log('👤 UPDATING USER STATE:', {
      userId: user.id,
      email: user.email,
      role: user.role?.key,
      permissionsCount: user.role?.permissions?.length || 0
    });

    if (!user) {
      console.error('⚠️ NO USER DATA PROVIDED');
      return;
    }

    // ✅ VÉRIFIER QUE L'USER A UN ID
    if (!user.id) {
      console.error('❌ USER MISSING ID:', user);
      console.error('📋 AVAILABLE USER KEYS:', Object.keys(user));
      return;
    }

    // ✅ METTRE À JOUR L'UTILISATEUR
    this.currentUserSubject.next(user);

    // ✅ METTRE À JOUR LES PERMISSIONS
    const permissions = user.role?.permissions || [];
    this.permissionsSubject.next(permissions);

    console.log('✅ USER STATE UPDATED SUCCESSFULLY:', {
      email: user.email,
      role: user.role?.key,
      permissionsLoaded: permissions.length,
      hasId: !!user.id
    });
  }

  /**
   * Gestionnaire d'erreurs
   */
  private handleError = (error: HttpErrorResponse): Observable<never> => {
    console.error('🚨 AUTH SERVICE ERROR:', error);

     // On renvoie l'objet complet, le composant pourra analyser le status et le message
    return throwError(() => error);

    /*let errorMessage = 'Une erreur est survenue';

    if (error.status === 401) {
      errorMessage = 'Identifiants incorrects';
      // 🚨 NE PAS DÉCONNECTER AUTOMATIQUEMENT - laisser le composant décider
    } else if (error.status === 403) {
      errorMessage = 'Accès non autorisé';
    } else if (error.error?.message) {
      errorMessage = error.error.message;
    }

    return throwError(errorMessage);*/
  }


// ==========================================
// MÉTHODES À AJOUTER DANS auth.service.ts
// Section: VÉRIFICATION TÉLÉPHONE (OTP)
// ==========================================

  /**
   * Demander un code OTP pour vérifier le téléphone
   */
  requestPhoneVerification(): Observable<any> {
    return this.http.post(`${this.apiUrl}/request-phone-verification`, {})
      .pipe(catchError(this.handleError));
  }

  /**
   * Vérifier le téléphone avec le code OTP
   */
  verifyPhone(code: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/verify-phone`, { code })
      .pipe(
        tap(() => {
          // Mettre à jour l'état local si besoin
          const currentUser = this.currentUser;
          if (currentUser) {
            currentUser.phone_verified = true;
            this.updateUserState(currentUser);
          }
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Renvoyer un code OTP
   */
  resendPhoneOtp(phone: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/resend-otp`, {
      phone,
      type: 'phone_verification'
    }).pipe(catchError(this.handleError));
  }





}
