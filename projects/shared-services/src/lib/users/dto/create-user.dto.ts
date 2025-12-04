// projects/shared-services/src/lib/users/dto/create-user.dto.ts

export interface CreateUserDto {
  firstname: string;
  lastname: string;
  email: string;
  phone?: string;
  password: string;
  gender?: string;
  birthDate?: string;
  countryId?: number;
  regionId?: number;
  cityId?: number;
  roleId: number;
  status?: string;
}
