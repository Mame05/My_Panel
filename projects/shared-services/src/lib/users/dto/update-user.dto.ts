// Fichier: projects/shared-services/src/lib/users/dto/update-user.dto.ts

export interface UpdateUserDto {
  firstname?: string;
  lastname?: string;
  email?: string;
  phone?: string;
  gender?: string;
  birthDate?: string;    // ✅ camelCase
  countryId?: number;    // ✅ camelCase
  regionId?: number;     // ✅ AJOUT
  cityId?: number;       // ✅ AJOUT
}
