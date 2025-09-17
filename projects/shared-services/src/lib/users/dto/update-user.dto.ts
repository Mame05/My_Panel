// Fichier: projects/shared-services/src/lib/users/dto/update-user.dto.ts

export interface UpdateUserDto {
  firstname?: string;
  lastname?: string;
  email?: string;
  phone?: string;
  gender?: string;
  birth_date?: string;
  country_id?: number;
}
