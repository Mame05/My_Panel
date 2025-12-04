// ================================================================
// INDEX - EXPORTS DU MODULE
// ================================================================
// Fichier: projects/shared-services/src/lib/users/index.ts

// Services
export * from './services/users.service';

// Models & Interfaces - Export avec 'export type' pour isolatedModules
export type {
  User,
  UserStats,
  UsersResponse,
  UserSession,
  UserBadge,
  UserSurveyHistory,
  UserPaymentHistory,
  ApiResponse,
  PaginatedResponse,
  DashboardStats
} from './models/user.interface';

// DTOs - Export avec 'export type' pour les interfaces
export type { UserQueryParams } from './dto/user-query.dto';
export type { UpdateUserDto } from './dto/update-user.dto';
export type { ChangePasswordDto } from './dto/change-password.dto';
export type { UpdateUserStatusDto } from './dto/update-user-status.dto';
export * from './dto/create-user.dto';
