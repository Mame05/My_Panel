/*
 * Public API Surface of shared-ui
 */


// ================================================================
// SHARED UI - PUBLIC API
// ================================================================
// Fichier: projects/shared-ui/src/public-api.ts

// ===== BADGE COMPONENTS =====
export * from './lib/components/badges/badge-card/badge-card.component';
export * from './lib/components/badges/badge-progress-bar/badge-progress-bar.component';
export * from './lib/components/badges/badge-unlock-dialog/badge-unlock-dialog.component';
export * from './lib/components/badges/badges-grid/badges-grid.component';


// ===== AUTRES COMPOSANTS =====
// export * from './lib/components/survey-card/survey-card.component';
// export * from './lib/components/analysis-card/analysis-card.component';
// ... autres exports


// Types spécifiques aux composants
export type { BadgeCardSize, BadgeCardState } from './lib/components/badges/badge-card/badge-card.component';
export type { BadgeWithProgress, BadgeFilter, BadgeSortBy } from './lib/components/badges/badges-grid/badges-grid.component';
export type { BadgeUnlockDialogData } from './lib/components/badges/badge-unlock-dialog/badge-unlock-dialog.component';
export type { ProgressBarSize, ProgressBarVariant } from './lib/components/badges/badge-progress-bar/badge-progress-bar.component'


export * from './lib/components/share-sheet/share-sheet.component';

// Gamification Components
export * from './lib/components/gamification/public-api';


