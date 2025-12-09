// projects/shared-services/src/lib/tenant/tenant.models.ts
// ================================================================
// INTERFACES POUR LE MULTI-TENANT
// ================================================================

/**
 * Configuration complète du tenant (réponse de /api/tenant/current)
 */
export interface TenantConfig {
  id: number;
  code: string;
  name: string;
  is_master: boolean;
  status: string;
  theme: TenantTheme | null;
  settings: TenantSettings | null;
  modules: TenantModule[];
  navigation: TenantNavigation | null;
  home: TenantHomeConfig | null;
  contents: TenantContent[];
}

/**
 * Thème du tenant
 */
export interface TenantTheme {
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
    error: string;
    success: string;
    warning: string;
  };
  logo: {
    url: string | null;
    publicId: string | null;
  };
  favicon: string | null;
  loginBg: string | null;
  iconPack: string;
  borderRadius: string;
  fontFamily: string;
  darkMode: {
    enabled: boolean;
    primary: string | null;
    background: string | null;
  };
  // Palette étendue (optionnel - fournie par le backend)
  primary?: Record<string, string>;
  system?: Record<string, string>;
  text?: Record<string, string>;
  bg?: Record<string, string>;
  border?: Record<string, string>;
  radius?: Record<string, string>;
  shadow?: Record<string, string>;
}

/**
 * Paramètres du tenant
 */
export interface TenantSettings {
  language: {
    default: string;
    supported: string[];
  };
  countries: number[];
  rewards: {
    system: string; // 'points' | 'xp' | 'both'
    pointsToXpRatio: number;
    allowTransfer: boolean;
    defaultSurveyReward: number;
  };
  surveys: {
    allowShared: boolean;
    canCreate: boolean;
    requireProfileComplete: boolean;
  };
  registration: {
    mode: string; // 'open' | 'invite' | 'approval'
    requirePhoneVerify: boolean;
    requireEmailVerify: boolean;
    minAge: number;
  };
  social: {
    enableComments: boolean;
    enableLikes: boolean;
    enableShares: boolean;
    enableLeaderboard: boolean;
  };
  notifications: {
    push: boolean;
    email: boolean;
    sms: boolean;
  };
}

/**
 * Module activé pour le tenant
 */
export interface TenantModule {
  type: string;
  enabled: boolean;
  rewards: {
    points: number;
    xp: number;
  };
  config: any;
}

/**
 * Configuration de la navigation
 */
export interface TenantNavigation {
  type: string; // 'sidebar' | 'bottom_nav' | 'tabs' | 'hamburger'
  style: string;
  colors: {
    background: string;
    active: string;
    inactive: string;
  };
  icons: {
    style: string;
    size: string;
  };
  labels: {
    show: boolean;
    activeOnly: boolean;
  };
  animations: {
    enabled: boolean;
    type: string;
  };
  badges: {
    show: boolean;
    style: string;
  };
  behavior: {
    hideOnScroll: boolean;
    hapticFeedback: boolean;
  };
  items: TenantMenuItem[];
}

/**
 * Item du menu de navigation
 */
export interface TenantMenuItem {
  key: string;
  label: string;
  icon: {
    name: string;
    active: string | null;
    library: string;
    custom: string | null;
  };
  route: string;
  position: string; // 'main' | 'more' | 'header' | 'drawer' | 'hidden'
  sortOrder: number;
  requireAuth: boolean;
  dependsOnModule: string | null;
  minLevel: number;
  badge: {
    show: boolean;
    source: string | null;
  };
  style: {
    color: string | null;
    highlight: boolean;
  };
}

/**
 * Configuration de la page d'accueil
 */
export interface TenantHomeConfig {
  layout: string;
  sections: HomeSection[];
  welcome: {
    enabled: boolean;
    showAvatar: boolean;
    showLevel: boolean;
    showPoints: boolean;
  };
  quickActions: {
    enabled: boolean;
    style: string;
    items: any[];
  };
  carousel: {
    enabled: boolean;
    autoplay: boolean;
    interval: number;
  };
  style: {
    sectionSpacing: string;
    cardStyle: string;
    cardBorderRadius: string;
  };
}

export interface HomeSection {
  type: string;
  enabled: boolean;
  order: number;
  config?: any;
}

/**
 * Contenu personnalisé (bannières, messages, etc.)
 */
export interface TenantContent {
  type: string;
  key: string;
  title: string | null;
  content: string | null;
  image: string | null;
  video: string | null;
  cta: {
    text: string | null;
    link: string | null;
  };
  sortOrder: number;
}

/**
 * Solde du panéliste pour le tenant
 */
export interface TenantBalance {
  total_points: number;
  available_points: number;
  xp: number;
  level: number;
  surveys_completed: number;
  activities_completed: number;
}


