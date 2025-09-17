// Fichier: projects/shared-services/src/lib/users/dto/change-password.dto.ts

export interface ChangePasswordDto {
  current_password: string;
  new_password: string;
  confirm_password?: string;
}
