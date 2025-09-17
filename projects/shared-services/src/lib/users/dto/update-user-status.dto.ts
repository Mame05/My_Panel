// Fichier: projects/shared-services/src/lib/users/dto/update-user-status.dto.ts

export interface UpdateUserStatusDto {
  status: 'active' | 'inactive' | 'banned' | 'suspended';
  reason?: string;
}
