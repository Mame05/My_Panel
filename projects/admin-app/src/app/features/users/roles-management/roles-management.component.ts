// ================================================================
// ROLES MANAGEMENT COMPONENT - TYPESCRIPT (CORRIGÉ)
// ================================================================
// Fichier: projects/admin-app/src/app/features/users/roles-management/roles-management.component.ts

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTabsModule } from '@angular/material/tabs';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

// Import du service et de ses types
import {
  RbacService,
  Role,
  Permission,
  RolePermission
} from 'projects/shared-services/src/lib/rbac/rbac.service';

// Interface locale pour les groupes de permissions
interface PermissionGroup {
  resource: string;
  permissions: Permission[];
}

@Component({
  selector: 'app-roles-management',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatTabsModule,
    MatChipsModule,
    MatTooltipModule,
    MatExpansionModule,
    MatSlideToggleModule,
    MatMenuModule,
    MatSnackBarModule,
    MatDividerModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './roles-management.component.html',
  styleUrls: ['./roles-management.component.scss']
})
export class RolesManagementComponent implements OnInit {
  private fb = inject(FormBuilder);
  private rbacService = inject(RbacService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  // Signals avec types du service
  roles = signal<Role[]>([]);
  permissions = signal<Permission[]>([]);
  permissionGroups = signal<PermissionGroup[]>([]);
  resources = signal<string[]>([]);
  isLoading = signal(false);

  // Filters
  selectedResource = '';
  searchTerm = '';

  // Matrix changes tracking
  hasMatrixChanges = false;
  private matrixChanges = new Map<string, RolePermission>();
  private rolePermissionsCache = new Map<string, boolean>();

  ngOnInit(): void {
    this.loadData();
  }

  private async loadData(): Promise<void> {
    this.isLoading.set(true);

    try {
      // Charger les rôles via le service RBAC
      const rolesResponse = await this.rbacService.getAllRoles().toPromise();

      if (!rolesResponse || rolesResponse.length === 0) {
        this.snackBar.open('Aucun rôle trouvé dans la base de données', 'OK', { duration: 3000 });
        this.roles.set([]);
        this.isLoading.set(false);
        return;
      }

      this.roles.set(rolesResponse);

      // Charger les permissions via le service RBAC
      const permissionsResponse = await this.rbacService.getAllPermissions().toPromise();

      if (!permissionsResponse || permissionsResponse.length === 0) {
        this.snackBar.open('Aucune permission trouvée dans la base de données', 'OK', { duration: 3000 });
        this.permissions.set([]);
        this.isLoading.set(false);
        return;
      }

      this.permissions.set(permissionsResponse);

      // Charger les relations role-permissions
      await this.loadRolePermissions();

      // Organiser les permissions par ressource
      this.organizePermissions();

    } catch (error) {
      console.error('Erreur chargement données RBAC:', error);
      this.snackBar.open('Erreur lors du chargement des données RBAC', 'OK', { duration: 3000 });
      this.roles.set([]);
      this.permissions.set([]);
    } finally {
      this.isLoading.set(false);
    }
  }

  private async loadRolePermissions(): Promise<void> {
    try {
      // Charger les permissions pour chaque rôle via le service
      for (const role of this.roles()) {
        const permissions = await this.rbacService.getRolePermissions(role.id).toPromise();

        if (permissions) {
          // Ajouter les permissions au rôle de manière sûre
          (role as any).permissions = permissions;

          // Mettre en cache pour accès rapide
          permissions.forEach(perm => {
            const cacheKey = `${role.id}-${perm.permission_id}`;
            this.rolePermissionsCache.set(`${cacheKey}-create`, perm.can_create);
            this.rolePermissionsCache.set(`${cacheKey}-read`, perm.can_read);
            this.rolePermissionsCache.set(`${cacheKey}-update`, perm.can_update);
            this.rolePermissionsCache.set(`${cacheKey}-delete`, perm.can_delete);
            this.rolePermissionsCache.set(`${cacheKey}-export`, perm.can_export);
            this.rolePermissionsCache.set(`${cacheKey}-approve`, perm.can_approve);
            this.rolePermissionsCache.set(`${cacheKey}-publish`, perm.can_publish);
          });
        }
      }
    } catch (error) {
      console.error('Erreur chargement permissions des rôles:', error);
    }
  }

  private organizePermissions(): void {
    const groups = new Map<string, Permission[]>();

    for (const permission of this.permissions()) {
      if (!groups.has(permission.resource)) {
        groups.set(permission.resource, []);
      }
      groups.get(permission.resource)!.push(permission);
    }

    const permGroups: PermissionGroup[] = [];
    groups.forEach((perms, resource) => {
      permGroups.push({ resource, permissions: perms });
    });

    this.permissionGroups.set(permGroups);
    this.resources.set(Array.from(groups.keys()));
  }

  getFilteredPermissionGroups(): PermissionGroup[] {
    let groups = this.permissionGroups();

    // Filtrer par ressource
    if (this.selectedResource) {
      groups = groups.filter(g => g.resource === this.selectedResource);
    }

    // Filtrer par recherche
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      groups = groups.map(group => ({
        ...group,
        permissions: group.permissions.filter(p =>
          p.name.toLowerCase().includes(term) ||
          p.key.toLowerCase().includes(term)
        )
      })).filter(g => g.permissions.length > 0);
    }

    return groups;
  }

  getPermissionsSummary(role: Role): string[] {
    if (role.key === 'super-admin') {
      return ['Accès complet'];
    }

    const resources = new Set<string>();
    const rolePermissions = (role as any).permissions as RolePermission[] | undefined;

    if (rolePermissions) {
      rolePermissions.forEach(p => {
        if (p.permission && p.can_read) {
          resources.add(p.permission.resource);
        }
      });
    }

    return Array.from(resources);
  }

  getUsersCount(role: Role): number {
    // Vérifier les deux formats possibles
    if (typeof (role as any).users_count === 'number') {
      return (role as any).users_count;
    }
    if (role._count?.users !== undefined) {
      return role._count.users;
    }
    return 0;
  }

  getResourceLabel(resource: string): string {
    const labels: Record<string, string> = {
      'users': 'Utilisateurs',
      'surveys': 'Sondages',
      'payments': 'Paiements',
      'reports': 'Rapports',
      'settings': 'Paramètres',
      'security': 'Sécurité',
      'analytics': 'Analytics',
      'social': 'Social'
    };
    return labels[resource.toLowerCase()] || resource;
  }

  getResourceIcon(resource: string): string {
    const icons: Record<string, string> = {
      'users': 'people',
      'surveys': 'poll',
      'payments': 'payment',
      'reports': 'assessment',
      'settings': 'settings',
      'security': 'security',
      'analytics': 'analytics',
      'social': 'forum'
    };
    return icons[resource.toLowerCase()] || 'folder';
  }

  hasPermission(role: Role, permission: Permission, action: string): boolean {
    // Super admin a tout
    if (role.key === 'super-admin') return true;

    // Vérifier dans les changements non sauvegardés
    const changeKey = `${role.id}-${permission.id}`;
    if (this.matrixChanges.has(changeKey)) {
      const change = this.matrixChanges.get(changeKey)!;
      return this.getPermissionValue(change, action);
    }

    // Vérifier dans le cache
    const cacheKey = `${role.id}-${permission.id}-${action}`;
    if (this.rolePermissionsCache.has(cacheKey)) {
      return this.rolePermissionsCache.get(cacheKey) || false;
    }

    return false;
  }

  private getPermissionValue(perm: RolePermission, action: string): boolean {
    switch(action) {
      case 'create': return perm.can_create;
      case 'read': return perm.can_read;
      case 'update': return perm.can_update;
      case 'delete': return perm.can_delete;
      case 'export': return perm.can_export;
      case 'approve': return perm.can_approve;
      case 'publish': return perm.can_publish;
      default: return false;
    }
  }

  updatePermission(role: Role, permission: Permission, action: string, event: any): void {
    const changeKey = `${role.id}-${permission.id}`;

    if (!this.matrixChanges.has(changeKey)) {
      this.matrixChanges.set(changeKey, {
        role_id: role.id,
        permission_id: permission.id,
        can_create: this.hasPermission(role, permission, 'create'),
        can_read: this.hasPermission(role, permission, 'read'),
        can_update: this.hasPermission(role, permission, 'update'),
        can_delete: this.hasPermission(role, permission, 'delete'),
        can_export: this.hasPermission(role, permission, 'export'),
        can_approve: this.hasPermission(role, permission, 'approve'),
        can_publish: this.hasPermission(role, permission, 'publish')
      });
    }

    const change = this.matrixChanges.get(changeKey)!;
    switch(action) {
      case 'create': change.can_create = event.checked; break;
      case 'read': change.can_read = event.checked; break;
      case 'update': change.can_update = event.checked; break;
      case 'delete': change.can_delete = event.checked; break;
      case 'export': change.can_export = event.checked; break;
      case 'approve': change.can_approve = event.checked; break;
      case 'publish': change.can_publish = event.checked; break;
    }

    this.hasMatrixChanges = true;
  }

  getRolesUsingPermission(permission: Permission): string[] {
    const rolesWithPermission: string[] = [];

    for (const role of this.roles()) {
      if (this.hasPermission(role, permission, 'read')) {
        rolesWithPermission.push(role.name);
      }
    }

    return rolesWithPermission;
  }

  // Actions
  openRoleDialog(role?: Role): void {
    console.log('Ouvrir dialog rôle', role);
    // TODO: Implémenter le dialog de création/édition
  }

  editRole(role: Role): void {
    this.openRoleDialog(role);
  }

  managePermissions(role: Role): void {
    console.log('Gérer permissions pour', role);
    // TODO: Ouvrir un dialog spécifique pour gérer les permissions
  }

  async deleteRole(role: Role): Promise<void> {
    if (confirm(`Êtes-vous sûr de vouloir supprimer le rôle "${role.name}" ? Cette action est irréversible.`)) {
      try {
        await this.rbacService.deleteRole(role.id).toPromise();
        this.snackBar.open('Rôle supprimé avec succès', 'OK', { duration: 3000 });
        this.loadData();
      } catch (error) {
        this.snackBar.open('Erreur lors de la suppression', 'OK', { duration: 3000 });
      }
    }
  }

  async toggleRoleStatus(role: Role): Promise<void> {
    try {
      await this.rbacService.toggleRoleStatus(role.id, role.is_active).toPromise();

      this.snackBar.open(
        `Rôle ${role.is_active ? 'activé' : 'désactivé'}`,
        'OK',
        { duration: 3000 }
      );
    } catch (error) {
      // Revenir à l'état précédent en cas d'erreur
      role.is_active = !role.is_active;
      this.snackBar.open('Erreur lors de la mise à jour', 'OK', { duration: 3000 });
    }
  }

  async saveMatrixChanges(): Promise<void> {
    if (!this.hasMatrixChanges) return;

    this.isLoading.set(true);

    try {
      const changes = Array.from(this.matrixChanges.values());
      await this.rbacService.bulkUpdatePermissions(changes).toPromise();

      // Mettre à jour le cache
      changes.forEach(change => {
        const cacheKeyBase = `${change.role_id}-${change.permission_id}`;
        this.rolePermissionsCache.set(`${cacheKeyBase}-create`, change.can_create);
        this.rolePermissionsCache.set(`${cacheKeyBase}-read`, change.can_read);
        this.rolePermissionsCache.set(`${cacheKeyBase}-update`, change.can_update);
        this.rolePermissionsCache.set(`${cacheKeyBase}-delete`, change.can_delete);
        this.rolePermissionsCache.set(`${cacheKeyBase}-export`, change.can_export);
        this.rolePermissionsCache.set(`${cacheKeyBase}-approve`, change.can_approve);
        this.rolePermissionsCache.set(`${cacheKeyBase}-publish`, change.can_publish);
      });

      this.snackBar.open('Permissions mises à jour avec succès', 'OK', { duration: 3000 });
      this.matrixChanges.clear();
      this.hasMatrixChanges = false;
    } catch (error) {
      this.snackBar.open('Erreur lors de la mise à jour', 'OK', { duration: 3000 });
    } finally {
      this.isLoading.set(false);
    }
  }

  refreshData(): void {
    this.loadData();
  }

  resetFilters(): void {
    this.selectedResource = '';
    this.searchTerm = '';
  }
}
