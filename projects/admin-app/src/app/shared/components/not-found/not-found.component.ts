// ================================================================
// projects/admin-app/src/app/shared/components/not-found/not-found.component.ts
// ================================================================
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule
  ],
  template: `
    <div class="not-found-container">
      <mat-card class="not-found-card">
        <mat-card-header>
          <div mat-card-avatar class="not-found-avatar">
            <mat-icon>search_off</mat-icon>
          </div>
          <mat-card-title>Page Non Trouvée</mat-card-title>
          <mat-card-subtitle>Erreur 404</mat-card-subtitle>
        </mat-card-header>

        <mat-card-content>
          <div class="error-code">404</div>
          <p>La page que vous recherchez n'existe pas ou a été déplacée.</p>
        </mat-card-content>

        <mat-card-actions>
          <button mat-raised-button color="primary" routerLink="/dashboard">
            <mat-icon>home</mat-icon>
            Retour à l'accueil
          </button>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .not-found-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: linear-gradient(135deg, #f3f4f6, #e5e7eb);
      padding: 20px;
    }

    .not-found-card {
      max-width: 500px;
      text-align: center;
    }

    .not-found-avatar {
      background-color: #6366f1;
    }

    .error-code {
      font-size: 72px;
      font-weight: bold;
      color: #6366f1;
      margin: 20px 0;
    }
  `]
})
export class NotFoundComponent { }
