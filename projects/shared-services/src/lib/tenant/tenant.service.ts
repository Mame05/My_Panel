// ================================================================
// TENANT SERVICE - AVEC RÉSOLUTION PAR URL
// projects/shared-services/src/lib/tenant/tenant.service.ts
// ================================================================

import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of, tap, catchError, map } from 'rxjs';

import {
  TenantConfig,
  TenantModule,
  TenantBalance
} from './tenant.models';
import {environment} from '@env/admin';


// ================================================================
// CONSTANTES
// ================================================================
export const LEVEL_CONFIG = {
  XP_PER_LEVEL: 100,
  MAX_LEVEL: 999,
};

const TENANT_STORAGE_KEY = 'panel_tenant_code';
const DEFAULT_TENANT = 'panel';

@Injectable({
  providedIn: 'root'
})
export class TenantService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/tenant`;

  // ================================================================
  // STATE - Tenant Code (résolu depuis URL/Storage)
  // ================================================================

  private _resolvedCode = signal<string>(DEFAULT_TENANT);

  // ================================================================
  // STATE - Config (Signals)
  // ================================================================

  private _config = signal<TenantConfig | null>(null);
  private _loaded = signal<boolean>(false);
  private _loading = signal<boolean>(false);
  private _error = signal<string | null>(null);

  // ================================================================
  // STATE - Balance (Signals)
  // ================================================================

  private _balance = signal<TenantBalance | null>(null);
  private _balanceLoaded = signal<boolean>(false);
  private _balanceLoading = signal<boolean>(false);

  // ================================================================
  // PUBLIC SIGNALS (readonly) - Config
  // ================================================================

  readonly config = this._config.asReadonly();
  readonly loaded = this._loaded.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  // ================================================================
  // PUBLIC SIGNALS (readonly) - Balance
  // ================================================================

  readonly balance = this._balance.asReadonly();
  readonly balanceLoaded = this._balanceLoaded.asReadonly();
  readonly balanceLoading = this._balanceLoading.asReadonly();

  // ================================================================
  // COMPUTED SIGNALS - Config
  // ================================================================

  /** Code du tenant résolu (depuis URL, storage ou défaut) */
  readonly tenantCode = computed(() => this._config()?.code ?? this._resolvedCode());

  readonly tenantId = computed(() => this._config()?.id ?? null);
  readonly tenantName = computed(() => this._config()?.name ?? 'PANEL');
  readonly isMaster = computed(() => this._config()?.is_master ?? true);
  readonly theme = computed(() => this._config()?.theme ?? null);
  readonly settings = computed(() => this._config()?.settings ?? null);
  readonly modules = computed(() => this._config()?.modules ?? []);
  readonly navigation = computed(() => this._config()?.navigation ?? null);

  readonly menuItems = computed(() => {
    const nav = this._config()?.navigation;
    if (!nav?.items) return [];

    return nav.items
      .filter(item => {
        if (item.dependsOnModule) {
          return this.isModuleEnabled(item.dependsOnModule);
        }
        return true;
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  });

  readonly mainMenuItems = computed(() =>
    this.menuItems().filter(item => item.position === 'main' || !item.position)
  );

  readonly homeConfig = computed(() => this._config()?.home ?? null);
  readonly contents = computed(() => this._config()?.contents ?? []);
  readonly primaryColor = computed(() => this._config()?.theme?.colors?.primary ?? '#f97316');
  readonly logoUrl = computed(() => this._config()?.theme?.logo?.url ?? null);

  // ================================================================
  // COMPUTED SIGNALS - Balance
  // ================================================================

  readonly xp = computed(() => this._balance()?.xp ?? 0);
  readonly level = computed(() => this._balance()?.level ?? 1);
  readonly availablePoints = computed(() => this._balance()?.available_points ?? 0);
  readonly totalPoints = computed(() => this._balance()?.total_points ?? 0);
  readonly surveysCompleted = computed(() => this._balance()?.surveys_completed ?? 0);
  readonly activitiesCompleted = computed(() => this._balance()?.activities_completed ?? 0);

  readonly xpInLevel = computed(() => {
    const totalXp = this.xp();
    const currentLevel = this.level();
    return totalXp - (currentLevel - 1) * LEVEL_CONFIG.XP_PER_LEVEL;
  });

  readonly xpProgress = computed(() => {
    return (this.xpInLevel() / LEVEL_CONFIG.XP_PER_LEVEL) * 100;
  });

  readonly xpToNextLevel = computed(() => {
    return LEVEL_CONFIG.XP_PER_LEVEL - this.xpInLevel();
  });

  readonly nextLevel = computed(() => Math.min(this.level() + 1, LEVEL_CONFIG.MAX_LEVEL));

  // ================================================================
  // CONSTRUCTEUR - Résolution initiale du tenant
  // ================================================================

  constructor() {
    // Résoudre le tenant au démarrage
    this.resolveTenantCode();
  }

  // ================================================================
  // RÉSOLUTION DU TENANT (NOUVEAU)
  // ================================================================

  /**
   * Résoudre le code tenant depuis plusieurs sources (priorité décroissante) :
   * 1. Query param: ?tenant=larcher
   * 2. Subdomain: larcher.panel.sn ou larcher.localhost
   * 3. LocalStorage: panel_tenant_code
   * 4. Défaut: panel
   */
  private resolveTenantCode(): void {
    let code: string | null = null;

    // 1. Query param ?tenant=xxx
    code = this.getTenantFromQueryParam();
    if (code) {
      console.log('🔍 Tenant résolu depuis query param:', code);
      this.setTenantCode(code);
      return;
    }

    // 2. Subdomain (larcher.panel.sn ou larcher.localhost)
    code = this.getTenantFromSubdomain();
    if (code) {
      console.log('🔍 Tenant résolu depuis subdomain:', code);
      this.setTenantCode(code);
      return;
    }

    // 3. LocalStorage
    code = this.getTenantFromStorage();
    if (code) {
      console.log('🔍 Tenant résolu depuis localStorage:', code);
      this._resolvedCode.set(code);
      return;
    }

    // 4. Défaut
    console.log('🔍 Tenant par défaut:', DEFAULT_TENANT);
    this._resolvedCode.set(DEFAULT_TENANT);
  }

  /**
   * Extraire le tenant depuis le query param ?tenant=xxx
   */
  private getTenantFromQueryParam(): string | null {
    if (typeof window === 'undefined') return null;

    const urlParams = new URLSearchParams(window.location.search);
    const tenant = urlParams.get('tenant');

    return tenant && tenant.trim() !== '' ? tenant.toLowerCase() : null;
  }

  /**
   * Extraire le tenant depuis le subdomain
   * Ex: larcher.panel.sn → larcher
   * Ex: larcher.localhost → larcher
   */
  private getTenantFromSubdomain(): string | null {
    if (typeof window === 'undefined') return null;

    const hostname = window.location.hostname;

    // Liste des domaines principaux à ignorer
    const mainDomains = [
      'panel.sn',
      'afriksurvey.com',
      'localhost',
      '127.0.0.1'
    ];

    // Vérifier si c'est un subdomain
    for (const domain of mainDomains) {
      if (hostname.endsWith(`.${domain}`)) {
        // Extraire le subdomain
        const subdomain = hostname.replace(`.${domain}`, '');

        // Ignorer certains subdomains réservés
        const reserved = ['www', 'api', 'admin', 'app', 'panel'];
        if (!reserved.includes(subdomain) && subdomain.length > 0) {
          return subdomain.toLowerCase();
        }
      }
    }

    // Cas spécial: localhost avec subdomain (ex: larcher.localhost:4200)
    if (hostname !== 'localhost' && hostname.endsWith('.localhost')) {
      const subdomain = hostname.replace('.localhost', '');
      const reserved = ['www', 'api', 'admin', 'app', 'panel'];
      if (!reserved.includes(subdomain) && subdomain.length > 0) {
        return subdomain.toLowerCase();
      }
    }

    return null;
  }

  /**
   * Récupérer le tenant depuis localStorage
   */
  private getTenantFromStorage(): string | null {
    if (typeof window === 'undefined') return null;

    try {
      return localStorage.getItem(TENANT_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  /**
   * Sauvegarder le tenant dans localStorage
   */
  private saveTenantToStorage(code: string): void {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem(TENANT_STORAGE_KEY, code);
    } catch (e) {
      console.warn('❌ Impossible de sauvegarder le tenant:', e);
    }
  }

  /**
   * Définir le code tenant et le persister
   */
  setTenantCode(code: string): void {
    const normalizedCode = code.toLowerCase().trim();
    this._resolvedCode.set(normalizedCode);
    this.saveTenantToStorage(normalizedCode);
    console.log('🏢 Tenant code set:', normalizedCode);
  }

  /**
   * Changer de tenant (force reload de la config)
   */
  switchTenant(code: string): Observable<TenantConfig | null> {
    console.log('🔄 Switching tenant to:', code);

    // Reset state
    this._loaded.set(false);
    this._balanceLoaded.set(false);
    this._config.set(null);
    this._balance.set(null);

    // Set new code
    this.setTenantCode(code);

    // Reload config
    return this.loadConfig();
  }

  /**
   * Obtenir le code résolu (pour l'interceptor)
   */
  getResolvedCode(): string {
    return this._resolvedCode();
  }

  // ================================================================
  // MÉTHODES PUBLIQUES - Config
  // ================================================================

  /**
   * Charger la configuration du tenant courant
   */
  loadConfig(): Observable<TenantConfig | null> {
    if (this._loaded()) {
      console.log('🏢 Tenant config already loaded:', this.tenantCode());
      return of(this._config());
    }

    this._loading.set(true);
    this._error.set(null);

    const code = this._resolvedCode();
    console.log('🏢 Loading tenant config for:', code);

    // Ajouter le header X-Tenant-Code explicitement pour cette requête
    const headers = new HttpHeaders().set('X-Tenant-Code', code);

    return this.http.get<{ success: boolean; data: TenantConfig }>(
      `${this.apiUrl}/current`,
      { headers }
    ).pipe(
      map(response => response.data),
      tap(config => {
        console.log('✅ Tenant config loaded:', config.code, config.name);
        this._config.set(config);
        this._loaded.set(true);
        this._loading.set(false);

        // Mettre à jour le code résolu avec celui du serveur
        if (config.code !== this._resolvedCode()) {
          this._resolvedCode.set(config.code);
          this.saveTenantToStorage(config.code);
        }
      }),
      catchError(error => {
        console.error('❌ Failed to load tenant config:', error);
        this._error.set('Impossible de charger la configuration');
        this._loading.set(false);
        this._loaded.set(true);

        // Fallback sur le tenant par défaut si le tenant demandé n'existe pas
        if (this._resolvedCode() !== DEFAULT_TENANT) {
          console.log('⚠️ Fallback to default tenant:', DEFAULT_TENANT);
          this._resolvedCode.set(DEFAULT_TENANT);
          this.saveTenantToStorage(DEFAULT_TENANT);
        }

        return of(null);
      })
    );
  }

  /**
   * Recharger la configuration
   */
  reloadConfig(): Observable<TenantConfig | null> {
    this._loaded.set(false);
    return this.loadConfig();
  }

  // ================================================================
  // MÉTHODES PUBLIQUES - Balance
  // ================================================================

  /**
   * Charger le balance du panéliste pour ce tenant
   */
  loadBalance(): Observable<TenantBalance | null> {
    if (this._balanceLoaded()) {
      console.log('💰 Tenant balance already loaded');
      return of(this._balance());
    }

    this._balanceLoading.set(true);

    console.log('💰 Loading tenant balance...');

    return this.http.get<{ success: boolean; data: TenantBalance }>(`${this.apiUrl}/balance`)
      .pipe(
        map(response => response.data),
        tap(balance => {
          console.log('✅ Tenant balance loaded:', {
            xp: balance.xp,
            level: balance.level,
            points: balance.available_points
          });
          this._balance.set(balance);
          this._balanceLoaded.set(true);
          this._balanceLoading.set(false);
        }),
        catchError(error => {
          console.error('❌ Failed to load tenant balance:', error);
          this._balanceLoading.set(false);
          this._balanceLoaded.set(true);
          return of(null);
        })
      );
  }

  /**
   * Recharger le balance
   */
  reloadBalance(): Observable<TenantBalance | null> {
    this._balanceLoaded.set(false);
    return this.loadBalance();
  }

  /**
   * Mettre à jour le balance localement (optimistic update)
   */
  updateBalanceLocally(updates: Partial<{
    xpAdded: number;
    pointsAdded: number;
  }>): void {
    const current = this._balance();
    if (!current) return;

    const newXp = current.xp + (updates.xpAdded ?? 0);
    const newLevel = Math.floor(newXp / LEVEL_CONFIG.XP_PER_LEVEL) + 1;

    this._balance.set({
      ...current,
      xp: newXp,
      level: newLevel,
      total_points: current.total_points + (updates.pointsAdded ?? 0),
      available_points: current.available_points + (updates.pointsAdded ?? 0),
    });

    console.log('💰 Balance updated locally:', {
      xp: newXp,
      level: newLevel,
      points: current.available_points + (updates.pointsAdded ?? 0)
    });
  }

  /**
   * Reset le balance (logout)
   */
  clearBalance(): void {
    this._balance.set(null);
    this._balanceLoaded.set(false);
    console.log('💰 Balance cleared');
  }

  /**
   * Reset complet (logout)
   */
  clear(): void {
    this._config.set(null);
    this._loaded.set(false);
    this._balance.set(null);
    this._balanceLoaded.set(false);
    // Ne pas effacer le tenant code du storage
    console.log('🏢 Tenant state cleared');
  }

  // ================================================================
  // MÉTHODES UTILITAIRES - Modules
  // ================================================================

  isModuleEnabled(moduleType: string): boolean {
    const modules = this._config()?.modules ?? [];
    return modules.some(m => m.type === moduleType && m.enabled);
  }

  getModuleConfig(moduleType: string): TenantModule | null {
    const modules = this._config()?.modules ?? [];
    return modules.find(m => m.type === moduleType) ?? null;
  }

  getModuleRewards(moduleType: string): { points: number; xp: number } {
    const module = this.getModuleConfig(moduleType);
    return module?.rewards ?? { points: 0, xp: 0 };
  }

  // ================================================================
  // MÉTHODES UTILITAIRES - Contenu
  // ================================================================

  getContent(contentType: string, contentKey?: string): any {
    const contents = this._config()?.contents ?? [];
    if (contentKey) {
      return contents.find(c => c.type === contentType && c.key === contentKey);
    }
    return contents.filter(c => c.type === contentType);
  }

  getWelcomeMessage(): string {
    const content = this.getContent('welcome_message', 'main');
    return content?.content ?? `Bienvenue sur ${this.tenantName()} !`;
  }

  // ================================================================
  // MÉTHODES UTILITAIRES - Settings
  // ================================================================

  areCommentsEnabled(): boolean {
    return this._config()?.settings?.social?.enableComments ?? true;
  }

  areLikesEnabled(): boolean {
    return this._config()?.settings?.social?.enableLikes ?? true;
  }

  isLeaderboardEnabled(): boolean {
    return this._config()?.settings?.social?.enableLeaderboard ?? true;
  }

  getDefaultLanguage(): string {
    return this._config()?.settings?.language?.default ?? 'fr';
  }

  getSupportedLanguages(): string[] {
    return this._config()?.settings?.language?.supported ?? ['fr'];
  }

  // ================================================================
  // API CALLS
  // ================================================================

  getBalance(): Observable<TenantBalance> {
    return this.http.get<{ success: boolean; data: TenantBalance }>(`${this.apiUrl}/balance`)
      .pipe(map(response => response.data));
  }

  joinTenant(): Observable<any> {
    return this.http.post(`${this.apiUrl}/join`, {});
  }

  getEnabledModules(): Observable<string[]> {
    return this.http.get<{ success: boolean; data: string[] }>(`${this.apiUrl}/current/modules`)
      .pipe(map(response => response.data));
  }
}
