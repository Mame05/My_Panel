// ================================================================
// RBAC SERVICE - FRONTEND
// ================================================================
// Fichier: projects/shared-services/src/lib/rbac/rbac.service.ts

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/admin';

export interface Role {
  id: number;
  name: string;
  key: string;
  description: string;
  priority: number;
  is_active: boolean;
  legacy_id?: number;
  created_at?: string;
  updated_at?: string;
  users_count?: number; // Ajouter ceci
  _count?: {
    users: number;
  };
}

export interface Permission {
  id: number;
  name: string;
  key: string;
  resource: string;
  description?: string;
  is_active: boolean;
  legacy_id?: number;
  created_at?: string;
  updated_at?: string;
}

export interface RolePermission {
  id?: number;
  role_id: number;
  permission_id: number;
  can_create: boolean;
  can_read: boolean;
  can_update: boolean;
  can_delete: boolean;
  can_export: boolean;
  can_approve: boolean;
  can_publish: boolean;
  constraints?: any;
  is_active?: boolean;
  permission?: Permission;
  role?: Role;
}

export interface BulkUpdatePermissionsDto {
  changes: RolePermission[];
}

@Injectable({
  providedIn: 'root'
})
export class RbacService {
  private readonly apiUrl = `${environment.apiUrl}/rbac`;

  constructor(private http: HttpClient) {}

  // ================================================================
  // ROLES
  // ================================================================

  /**
   * Récupérer tous les rôles
   */
  getAllRoles(): Observable<Role[]> {
    return this.http.get<Role[]>(`${this.apiUrl}/roles`);
  }

  /**
   * Récupérer un rôle par ID
   */
  getRoleById(id: number): Observable<Role> {
    return this.http.get<Role>(`${this.apiUrl}/roles/${id}`);
  }

  /**
   * Créer un nouveau rôle
   */
  createRole(role: Partial<Role>): Observable<Role> {
    return this.http.post<Role>(`${this.apiUrl}/roles`, role);
  }

  /**
   * Mettre à jour un rôle
   */
  updateRole(id: number, role: Partial<Role>): Observable<Role> {
    return this.http.patch<Role>(`${this.apiUrl}/roles/${id}`, role);
  }

  /**
   * Supprimer un rôle
   */
  deleteRole(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/roles/${id}`);
  }

  /**
   * Activer/Désactiver un rôle
   */
  toggleRoleStatus(id: number, isActive: boolean): Observable<Role> {
    return this.http.patch<Role>(`${this.apiUrl}/roles/${id}`, { is_active: isActive });
  }

  // ================================================================
  // PERMISSIONS
  // ================================================================

  /**
   * Récupérer toutes les permissions
   */
  getAllPermissions(): Observable<Permission[]> {
    return this.http.get<Permission[]>(`${this.apiUrl}/permissions`);
  }

  /**
   * Récupérer les permissions par ressource
   */
  getPermissionsByResource(resource: string): Observable<Permission[]> {
    const params = new HttpParams().set('resource', resource);
    return this.http.get<Permission[]>(`${this.apiUrl}/permissions`, { params });
  }

  /**
   * Créer une nouvelle permission
   */
  createPermission(permission: Partial<Permission>): Observable<Permission> {
    return this.http.post<Permission>(`${this.apiUrl}/permissions`, permission);
  }

  /**
   * Mettre à jour une permission
   */
  updatePermission(id: number, permission: Partial<Permission>): Observable<Permission> {
    return this.http.patch<Permission>(`${this.apiUrl}/permissions/${id}`, permission);
  }

  /**
   * Supprimer une permission
   */
  deletePermission(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/permissions/${id}`);
  }

  // ================================================================
  // ROLE-PERMISSIONS (MATRICE)
  // ================================================================

  /**
   * Récupérer les permissions d'un rôle
   */
  getRolePermissions(roleId: number): Observable<RolePermission[]> {
    return this.http.get<RolePermission[]>(`${this.apiUrl}/roles/${roleId}/permissions`);
  }

  /**
   * Récupérer toutes les relations role-permission
   */
  getAllRolePermissions(): Observable<RolePermission[]> {
    return this.http.get<RolePermission[]>(`${this.apiUrl}/role-permissions`);
  }

  /**
   * Mettre à jour les permissions d'un rôle
   */
  updateRolePermissions(roleId: number, permissions: RolePermission[]): Observable<RolePermission[]> {
    return this.http.put<RolePermission[]>(`${this.apiUrl}/roles/${roleId}/permissions`, permissions);
  }

  /**
   * Mise à jour en masse des permissions
   */
  bulkUpdatePermissions(changes: RolePermission[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/permissions/bulk-update`, { changes });
  }

  /**
   * Attribuer une permission à un rôle
   */
  assignPermissionToRole(roleId: number, permissionId: number, permissions: Partial<RolePermission>): Observable<RolePermission> {
    return this.http.post<RolePermission>(`${this.apiUrl}/roles/${roleId}/permissions/${permissionId}`, permissions);
  }

  /**
   * Retirer une permission d'un rôle
   */
  removePermissionFromRole(roleId: number, permissionId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/roles/${roleId}/permissions/${permissionId}`);
  }

  // ================================================================
  // UTILISATEURS ET RÔLES
  // ================================================================

  /**
   * Récupérer les utilisateurs d'un rôle
   */
  getRoleUsers(roleId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/roles/${roleId}/users`);
  }

  /**
   * Assigner un rôle à un utilisateur
   */
  assignRoleToUser(userId: number, roleId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/users/${userId}/role`, { role_id: roleId });
  }

  /**
   * Retirer le rôle d'un utilisateur
   */
  removeRoleFromUser(userId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/users/${userId}/role`);
  }

  // ================================================================
  // STATISTIQUES ET AUDIT
  // ================================================================

  /**
   * Récupérer les statistiques RBAC
   */
  getRbacStatistics(): Observable<any> {
    return this.http.get(`${this.apiUrl}/statistics`);
  }

  /**
   * Récupérer les logs d'audit RBAC
   */
  getRbacAuditLogs(params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/audit-logs`, { params });
  }

  // ================================================================
  // HELPERS
  // ================================================================

  /**
   * Vérifier si un rôle a une permission
   */
  checkRolePermission(roleId: number, resource: string, action: string): Observable<boolean> {
    const params = new HttpParams()
      .set('resource', resource)
      .set('action', action);
    return this.http.get<boolean>(`${this.apiUrl}/roles/${roleId}/check-permission`, { params });
  }

  /**
   * Récupérer les ressources disponibles
   */
  getAvailableResources(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/resources`);
  }
}
