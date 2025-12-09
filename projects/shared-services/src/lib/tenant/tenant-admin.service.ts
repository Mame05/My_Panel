// ================================================================
// TENANT ADMIN SERVICE - Gestion des tenants côté Admin
// projects/shared-services/src/lib/tenant/tenant-admin.service.ts
// ================================================================

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '@env/admin';

// ================================================================
// INTERFACES
// ================================================================

export interface Tenant {
  id: number;
  code: string;
  name: string;
  domain: string | null;
  custom_domain: string | null;
  type: 'master' | 'client' | 'partner' | 'demo';
  is_master: boolean;
  status: 'active' | 'inactive' | 'suspended' | 'deleted';
  max_panelists: number;
  max_surveys: number;
  max_admins: number;
  parent_id: number | null;
  metadata: any;
  created_at: string;
  updated_at: string;
  // Relations
  theme?: TenantTheme;
  settings?: TenantSettings;
  _count?: {
    panelists: number;
    admins: number;
    modules: number;
    surveys?: number;
    activities?: number;
  };
}

export interface TenantTheme {
  id: number;
  tenant_id: number;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  background_color: string;
  text_color: string;
  error_color: string;
  success_color: string;
  warning_color: string;
  logo_url: string | null;
  logo_public_id: string | null;
  favicon_url: string | null;
  login_bg_url: string | null;
  icon_pack: string;
  border_radius: string;
  font_family: string;
  dark_mode_enabled: boolean;
  dark_primary: string | null;
  dark_background: string | null;
  metadata: any;
}

export interface TenantSettings {
  id: number;
  tenant_id: number;
  default_language: string;
  supported_languages: string[];
  supported_countries: number[];
  reward_system: 'points' | 'xp' | 'both';
  points_to_xp_ratio: number;
  allow_point_transfer: boolean;
  allow_shared_surveys: boolean;
  can_create_surveys: boolean;
  default_survey_reward: number;
  require_profile_complete: boolean;
  registration_mode: 'open' | 'invite' | 'approval';
  require_phone_verify: boolean;
  require_email_verify: boolean;
  min_age: number;
  enable_comments: boolean;
  enable_likes: boolean;
  enable_shares: boolean;
  enable_leaderboard: boolean;
  enable_push: boolean;
  enable_email: boolean;
  enable_sms: boolean;
}

export interface TenantModule {
  id: number;
  tenant_id: number;
  module_type: string;
  is_enabled: boolean;
  default_points_reward: number;
  default_xp_reward: number;
  config: any;
}

export interface TenantNavigationConfig {
  id: number;
  tenant_id: number;
  navigation_type: string;
  nav_style: string;
  nav_background_color: string;
  nav_active_color: string;
  nav_inactive_color: string;
  icon_style: string;
  icon_size: string;
  show_labels: boolean;
  show_labels_active_only: boolean;
  enable_animations: boolean;
  animation_type: string;
  show_badges: boolean;
  badge_style: string;
  hide_on_scroll: boolean;
  haptic_feedback: boolean;
  menu_items?: TenantMenuItem[];
}

export interface TenantMenuItem {
  id: number;
  tenant_id: number;
  nav_config_id: number;
  key: string;
  label_fr: string;
  label_en: string;
  icon_name: string;
  icon_active: string | null;
  icon_library: string;
  custom_icon_url: string | null;
  route: string;
  position: string;
  sort_order: number;
  is_visible: boolean;
  require_auth: boolean;
  depends_on_module: string | null;
  min_level: number;
  show_badge: boolean;
  badge_source: string | null;
  custom_color: string | null;
  highlight: boolean;
}

export interface TenantHomeConfig {
  id: number;
  tenant_id: number;
  layout_type: string;
  sections_config: any;
  welcome_section_enabled: boolean;
  welcome_show_avatar: boolean;
  welcome_show_level: boolean;
  welcome_show_points: boolean;
  quick_actions_enabled: boolean;
  quick_actions_style: string;
  quick_actions_config: any;
  carousel_enabled: boolean;
  carousel_autoplay: boolean;
  carousel_interval: number;
  section_spacing: string;
  card_style: string;
  card_border_radius: string;
}

export interface TenantContent {
  id: number;
  tenant_id: number;
  content_type: string;
  content_key: string;
  title_fr: string | null;
  title_en: string | null;
  content_fr: string | null;
  content_en: string | null;
  image_url: string | null;
  video_url: string | null;
  cta_text_fr: string | null;
  cta_text_en: string | null;
  cta_link: string | null;
  is_active: boolean;
  start_date: string | null;
  end_date: string | null;
  sort_order: number;
}

export interface TenantFull extends Tenant {
  theme?: TenantTheme;
  settings?: TenantSettings;
  modules: TenantModule[];
  navigation_config?: TenantNavigationConfig;
  home_config?: TenantHomeConfig;
  contents: TenantContent[];
}

// DTOs
export interface CreateTenantDto {
  code: string;
  name: string;
  domain?: string;
  custom_domain?: string;
  max_panelists?: number;
  max_surveys?: number;
  max_admins?: number;
  parent_id?: number;
}

export interface UpdateTenantDto {
  name?: string;
  domain?: string;
  custom_domain?: string;
  max_panelists?: number;
  max_surveys?: number;
  max_admins?: number;
  status?: 'active' | 'inactive' | 'suspended';
}

export interface TenantQueryParams {
  page?: number;
  limit?: number;
  status?: string;
  type?: string;
  search?: string;
}

export interface TenantsResponse {
  data: Tenant[];
  meta: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}

export interface TenantGlobalStats {
  total_tenants: number;
  active_tenants: number;
  total_panelists: number;
  total_surveys: number;
  by_status: Record<string, number>;
  by_type: Record<string, number>;
  top_tenants: {
    id: number;
    code: string;
    name: string;
    panelists_count: number;
  }[];
}

export interface TenantStats {
  panelists: {
    total: number;
    active: number;
    recent_signups: number;
  };
  content: {
    surveys: number;
    activities: number;
    news: number;
  };
  engagement: {
    total_xp: number;
    total_points: number;
    avg_xp: number;
  };
  level_distribution: {
    level: number;
    count: number;
  }[];
}

// Module types valides
export const VALID_MODULE_TYPES = [
  'survey',
  'quiz',
  'vote',
  'debate',
  'activity',
  'news',
  'analysis',
  'badges',
  'payments'
] as const;

export type ModuleType = typeof VALID_MODULE_TYPES[number];

// ================================================================
// SERVICE
// ================================================================

@Injectable({
  providedIn: 'root'
})
export class TenantAdminService {
  private readonly apiUrl = `${environment.apiUrl}/admin/tenants`;

  constructor(private http: HttpClient) {}

  // ================================================================
  // CRUD TENANTS
  // ================================================================

  /**
   * Lister tous les tenants avec pagination et filtres
   */
  getAll(params?: TenantQueryParams): Observable<TenantsResponse> {
    let httpParams = new HttpParams();

    if (params) {
      if (params.page) httpParams = httpParams.set('page', params.page.toString());
      if (params.limit) httpParams = httpParams.set('limit', params.limit.toString());
      if (params.status && params.status !== 'all') httpParams = httpParams.set('status', params.status);
      if (params.type && params.type !== 'all') httpParams = httpParams.set('type', params.type);
      if (params.search) httpParams = httpParams.set('search', params.search);
    }

    return this.http.get<TenantsResponse>(this.apiUrl, { params: httpParams });
  }

  /**
   * Récupérer un tenant par ID avec toutes ses relations
   */
  getById(id: number): Observable<TenantFull> {
    return this.http.get<TenantFull>(`${this.apiUrl}/${id}`);
  }

  /**
   * Créer un nouveau tenant
   */
  create(data: CreateTenantDto): Observable<TenantFull> {
    return this.http.post<TenantFull>(this.apiUrl, data);
  }

  /**
   * Mettre à jour un tenant
   */
  update(id: number, data: UpdateTenantDto): Observable<Tenant> {
    return this.http.put<Tenant>(`${this.apiUrl}/${id}`, data);
  }

  /**
   * Supprimer un tenant (soft delete)
   */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  /**
   * Restaurer un tenant supprimé
   */
  restore(id: number): Observable<Tenant> {
    return this.http.post<Tenant>(`${this.apiUrl}/${id}/restore`, {});
  }

  /**
   * Dupliquer un tenant
   */
  duplicate(id: number, newCode: string, newName: string): Observable<TenantFull> {
    return this.http.post<TenantFull>(`${this.apiUrl}/${id}/duplicate`, {
      new_code: newCode,
      new_name: newName
    });
  }

  // ================================================================
  // STATISTIQUES
  // ================================================================

  /**
   * Statistiques globales
   */
  getGlobalStats(): Observable<TenantGlobalStats> {
    return this.http.get<TenantGlobalStats>(`${this.apiUrl}/stats`);
  }

  /**
   * Statistiques d'un tenant
   */
  getTenantStats(id: number): Observable<TenantStats> {
    return this.http.get<TenantStats>(`${this.apiUrl}/${id}/stats`);
  }

  // ================================================================
  // GESTION DU THÈME
  // ================================================================

  /**
   * Récupérer le thème
   */
  getTheme(tenantId: number): Observable<TenantTheme> {
    return this.http.get<TenantTheme>(`${this.apiUrl}/${tenantId}/theme`);
  }

  /**
   * Mettre à jour le thème
   */
  updateTheme(tenantId: number, theme: Partial<TenantTheme>): Observable<TenantTheme> {
    return this.http.put<TenantTheme>(`${this.apiUrl}/${tenantId}/theme`, theme);
  }

  /**
   * Réinitialiser le thème aux valeurs par défaut
   */
  resetTheme(tenantId: number): Observable<TenantTheme> {
    return this.http.post<TenantTheme>(`${this.apiUrl}/${tenantId}/theme/reset`, {});
  }

  /**
   * Upload du logo
   */
  uploadLogo(tenantId: number, file: File): Observable<{ url: string; public_id: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ url: string; public_id: string }>(
      `${this.apiUrl}/${tenantId}/theme/logo`,
      formData
    );
  }

  // ================================================================
  // GESTION DES SETTINGS
  // ================================================================

  /**
   * Récupérer les settings
   */
  getSettings(tenantId: number): Observable<TenantSettings> {
    return this.http.get<TenantSettings>(`${this.apiUrl}/${tenantId}/settings`);
  }

  /**
   * Mettre à jour les settings
   */
  updateSettings(tenantId: number, settings: Partial<TenantSettings>): Observable<TenantSettings> {
    return this.http.put<TenantSettings>(`${this.apiUrl}/${tenantId}/settings`, settings);
  }

  // ================================================================
  // GESTION DES MODULES
  // ================================================================

  /**
   * Récupérer les modules
   */
  getModules(tenantId: number): Observable<TenantModule[]> {
    return this.http.get<TenantModule[]>(`${this.apiUrl}/${tenantId}/modules`);
  }

  /**
   * Mettre à jour tous les modules
   */
  updateModules(tenantId: number, modules: Partial<TenantModule>[]): Observable<TenantModule[]> {
    return this.http.put<TenantModule[]>(`${this.apiUrl}/${tenantId}/modules`, modules);
  }

  /**
   * Mettre à jour un module spécifique
   */
  updateModule(tenantId: number, moduleType: string, data: Partial<TenantModule>): Observable<TenantModule> {
    return this.http.put<TenantModule>(`${this.apiUrl}/${tenantId}/modules/${moduleType}`, data);
  }

  // ================================================================
  // GESTION DE LA NAVIGATION
  // ================================================================

  /**
   * Récupérer la navigation avec les menu items
   */
  getNavigation(tenantId: number): Observable<TenantNavigationConfig> {
    return this.http.get<TenantNavigationConfig>(`${this.apiUrl}/${tenantId}/navigation`);
  }

  /**
   * Mettre à jour la navigation
   */
  updateNavigation(tenantId: number, config: Partial<TenantNavigationConfig>): Observable<TenantNavigationConfig> {
    return this.http.put<TenantNavigationConfig>(`${this.apiUrl}/${tenantId}/navigation`, config);
  }

  /**
   * Récupérer les menu items
   */
  getMenuItems(tenantId: number): Observable<TenantMenuItem[]> {
    return this.http.get<TenantMenuItem[]>(`${this.apiUrl}/${tenantId}/menu-items`);
  }

  /**
   * Ajouter un menu item
   */
  addMenuItem(tenantId: number, item: Partial<TenantMenuItem>): Observable<TenantMenuItem> {
    return this.http.post<TenantMenuItem>(`${this.apiUrl}/${tenantId}/menu-items`, item);
  }

  /**
   * Mettre à jour un menu item
   */
  updateMenuItem(tenantId: number, itemId: number, data: Partial<TenantMenuItem>): Observable<TenantMenuItem> {
    return this.http.put<TenantMenuItem>(`${this.apiUrl}/${tenantId}/menu-items/${itemId}`, data);
  }

  /**
   * Supprimer un menu item
   */
  removeMenuItem(tenantId: number, itemId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${tenantId}/menu-items/${itemId}`);
  }

  /**
   * Réordonner les menu items
   */
  reorderMenuItems(tenantId: number, items: { id: number; sort_order: number }[]): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${tenantId}/menu-items/reorder`, items);
  }

  // ================================================================
  // GESTION DU HOME CONFIG
  // ================================================================

  /**
   * Récupérer la config home
   */
  getHomeConfig(tenantId: number): Observable<TenantHomeConfig> {
    return this.http.get<TenantHomeConfig>(`${this.apiUrl}/${tenantId}/home-config`);
  }

  /**
   * Mettre à jour la config home
   */
  updateHomeConfig(tenantId: number, config: Partial<TenantHomeConfig>): Observable<TenantHomeConfig> {
    return this.http.put<TenantHomeConfig>(`${this.apiUrl}/${tenantId}/home-config`, config);
  }

  // ================================================================
  // GESTION DES CONTENUS
  // ================================================================

  /**
   * Récupérer les contenus
   */
  getContents(tenantId: number, contentType?: string): Observable<TenantContent[]> {
    let params = new HttpParams();
    if (contentType) params = params.set('content_type', contentType);
    return this.http.get<TenantContent[]>(`${this.apiUrl}/${tenantId}/contents`, { params });
  }

  /**
   * Ajouter un contenu
   */
  addContent(tenantId: number, content: Partial<TenantContent>): Observable<TenantContent> {
    return this.http.post<TenantContent>(`${this.apiUrl}/${tenantId}/contents`, content);
  }

  /**
   * Mettre à jour un contenu
   */
  updateContent(tenantId: number, contentId: number, data: Partial<TenantContent>): Observable<TenantContent> {
    return this.http.put<TenantContent>(`${this.apiUrl}/${tenantId}/contents/${contentId}`, data);
  }

  /**
   * Supprimer un contenu
   */
  removeContent(tenantId: number, contentId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${tenantId}/contents/${contentId}`);
  }

  // ================================================================
  // GESTION DES PANÉLISTES
  // ================================================================

  /**
   * Récupérer les panélistes d'un tenant
   */
  getPanelists(tenantId: number, params?: { page?: number; limit?: number; status?: string }): Observable<any> {
    let httpParams = new HttpParams();
    if (params?.page) httpParams = httpParams.set('page', params.page.toString());
    if (params?.limit) httpParams = httpParams.set('limit', params.limit.toString());
    if (params?.status) httpParams = httpParams.set('status', params.status);

    return this.http.get(`${this.apiUrl}/${tenantId}/panelists`, { params: httpParams });
  }

  // ================================================================
  // HELPERS
  // ================================================================

  /**
   * Obtenir le badge de statut
   */
  getStatusBadge(status: string): { label: string; color: string; icon: string; class: string } {
    const badges: Record<string, { label: string; color: string; icon: string; class: string }> = {
      active: {
        label: 'Actif',
        color: '#10b981',
        icon: 'check_circle',
        class: 'status-active'
      },
      inactive: {
        label: 'Inactif',
        color: '#6b7280',
        icon: 'pause_circle',
        class: 'status-inactive'
      },
      suspended: {
        label: 'Suspendu',
        color: '#f59e0b',
        icon: 'warning',
        class: 'status-suspended'
      },
      deleted: {
        label: 'Supprimé',
        color: '#ef4444',
        icon: 'delete',
        class: 'status-deleted'
      }
    };
    return badges[status] || badges['inactive'];
  }

  /**
   * Obtenir le badge de type
   */
  getTypeBadge(type: string): { label: string; color: string; icon: string } {
    const badges: Record<string, { label: string; color: string; icon: string }> = {
      master: {
        label: 'Master',
        color: '#8b5cf6',
        icon: 'star'
      },
      client: {
        label: 'Client',
        color: '#3b82f6',
        icon: 'business'
      },
      partner: {
        label: 'Partenaire',
        color: '#10b981',
        icon: 'handshake'
      },
      demo: {
        label: 'Démo',
        color: '#f59e0b',
        icon: 'science'
      }
    };
    return badges[type] || badges['client'];
  }

  /**
   * Obtenir l'info d'un module
   */
  getModuleInfo(moduleType: string): { label: string; icon: string; description: string } {
    const modules: Record<string, { label: string; icon: string; description: string }> = {
      survey: {
        label: 'Sondages',
        icon: 'poll',
        description: 'Participation aux sondages'
      },
      quiz: {
        label: 'Quiz',
        icon: 'quiz',
        description: 'Quiz interactifs'
      },
      vote: {
        label: 'Votes',
        icon: 'how_to_vote',
        description: 'Votes et sondages rapides'
      },
      debate: {
        label: 'Débats',
        icon: 'forum',
        description: 'Discussions et débats'
      },
      activity: {
        label: 'Activités',
        icon: 'sports_esports',
        description: 'Activités diverses'
      },
      news: {
        label: 'Actualités',
        icon: 'newspaper',
        description: 'Articles et actualités'
      },
      analysis: {
        label: 'Analyses',
        icon: 'analytics',
        description: 'Analyses de sondages'
      },
      badges: {
        label: 'Badges',
        icon: 'military_tech',
        description: 'Système de badges'
      },
      payments: {
        label: 'Paiements',
        icon: 'payments',
        description: 'Retrait des gains'
      }
    };
    return modules[moduleType] || { label: moduleType, icon: 'extension', description: '' };
  }

  /**
   * Formater le nombre
   */
  formatNumber(value: number): string {
    return new Intl.NumberFormat('fr-FR').format(value);
  }
}
