// ================================================================
// projects/admin-app/src/app/shared/components/unauthorized/unauthorized.component.ts
// ================================================================
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-unauthorized',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule
  ],
  template: `
    <div class="unauthorized-container">
      <mat-card class="unauthorized-card">
        <mat-card-header>
          <div mat-card-avatar class="unauthorized-avatar">
            <mat-icon>block</mat-icon>
          </div>
          <mat-card-title>Accès Non Autorisé</mat-card-title>
          <mat-card-subtitle>Permissions insuffisantes</mat-card-subtitle>
        </mat-card-header>

        <mat-card-content>
          <p>Vous n'avez pas les permissions nécessaires pour accéder à cette page.</p>
          <p>Contactez votre administrateur si vous pensez qu'il s'agit d'une erreur.</p>
        </mat-card-content>

        <mat-card-actions>
          <button mat-raised-button color="primary" routerLink="/dashboard">
            <mat-icon>dashboard</mat-icon>
            Retour au Dashboard
          </button>
          <button mat-button routerLink="/login">
            <mat-icon>logout</mat-icon>
            Se reconnecter
          </button>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .unauthorized-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: linear-gradient(135deg, #f3f4f6, #e5e7eb);
      padding: 20px;
    }

    .unauthorized-card {
      max-width: 500px;
      text-align: center;
    }

    .unauthorized-avatar {
      background-color: #ef4444;
    }
  `]
})
export class UnauthorizedComponent { }
