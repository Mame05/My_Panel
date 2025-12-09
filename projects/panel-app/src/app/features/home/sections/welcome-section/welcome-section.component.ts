// ================================================================
// WELCOME SECTION COMPONENT
// projects/panel-app/src/app/features/home/sections/welcome-section/welcome-section.component.ts
// ================================================================

import {
  Component,
  Input,
  inject,
  computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatRippleModule } from '@angular/material/core';

import { TenantService } from '@services/tenant/tenant.service';
import {AuthService} from '@services/auth/auth.service';

@Component({
  selector: 'app-welcome-section',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, MatRippleModule],
  template: `
    <section class="welcome-section">
      <!-- User Info Row -->
      <div class="user-row">
        <!-- Avatar -->
        @if (showAvatar) {
          <div class="avatar-container" [routerLink]="['/profile']" matRipple>
            @if (userAvatar()) {
              <img [src]="userAvatar()" [alt]="userName()" class="avatar-img" />
            } @else {
              <div class="avatar-placeholder">
                {{ userInitials() }}
              </div>
            }
            @if (showLevel) {
              <div class="level-badge">{{ level() }}</div>
            }
          </div>
        }

        <!-- Greeting -->
        <div class="greeting-container">
          <p class="greeting-text">{{ greeting() }}</p>
          <h2 class="user-name">{{ userName() }}</h2>
        </div>

        <!-- Points Badge -->
        @if (showPoints) {
          <div class="points-badge" [routerLink]="['/payments']" matRipple>
            <mat-icon>monetization_on</mat-icon>
            <span>{{ formattedPoints() }}</span>
          </div>
        }
      </div>

      <!-- XP Progress Bar -->
      @if (showLevel) {
        <div class="xp-progress-container">
          <div class="xp-info">
            <span class="xp-label">Niveau {{ level() }}</span>
            <span class="xp-value">{{ xpInLevel() }}/{{ xpPerLevel }} XP</span>
          </div>
          <div class="xp-bar">
            <div
              class="xp-fill"
              [style.width.%]="xpProgress()"
            ></div>
          </div>
        </div>
      }

      <!-- Welcome Message (from tenant content) -->
      @if (welcomeMessage()) {
        <div class="welcome-message">
          <p>{{ welcomeMessage() }}</p>
        </div>
      }
    </section>
  `,
  styles: [`
    .welcome-section {
      background: linear-gradient(135deg, var(--primary-500, #f97316) 0%, var(--primary-600, #ea580c) 100%);
      border-radius: var(--radius-xl, 1rem);
      padding: 1.25rem;
      color: white;
    }

    // User Row
    .user-row {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    // Avatar
    .avatar-container {
      position: relative;
      cursor: pointer;
      border-radius: 50%;
    }

    .avatar-img {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid rgba(255, 255, 255, 0.3);
    }

    .avatar-placeholder {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.2);
      border: 3px solid rgba(255, 255, 255, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.25rem;
      font-weight: 600;
      text-transform: uppercase;
    }

    .level-badge {
      position: absolute;
      bottom: -4px;
      right: -4px;
      width: 24px;
      height: 24px;
      background: white;
      color: var(--primary-600, #ea580c);
      border-radius: 50%;
      font-size: 0.75rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
    }

    // Greeting
    .greeting-container {
      flex: 1;
      min-width: 0;
    }

    .greeting-text {
      font-size: 0.875rem;
      opacity: 0.9;
      margin: 0 0 0.125rem;
    }

    .user-name {
      font-size: 1.25rem;
      font-weight: 700;
      margin: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    // Points Badge
    .points-badge {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      background: rgba(255, 255, 255, 0.2);
      padding: 0.5rem 0.75rem;
      border-radius: var(--radius-lg, 0.75rem);
      cursor: pointer;
      transition: background 0.2s;

      &:hover {
        background: rgba(255, 255, 255, 0.3);
      }

      mat-icon {
        font-size: 1.125rem;
        width: 1.125rem;
        height: 1.125rem;
      }

      span {
        font-size: 0.875rem;
        font-weight: 600;
      }
    }

    // XP Progress
    .xp-progress-container {
      margin-top: 1rem;
      padding-top: 1rem;
      border-top: 1px solid rgba(255, 255, 255, 0.2);
    }

    .xp-info {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.5rem;
    }

    .xp-label {
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .xp-value {
      font-size: 0.75rem;
      opacity: 0.9;
    }

    .xp-bar {
      height: 6px;
      background: rgba(255, 255, 255, 0.2);
      border-radius: 3px;
      overflow: hidden;
    }

    .xp-fill {
      height: 100%;
      background: white;
      border-radius: 3px;
      transition: width 0.5s ease-out;
    }

    // Welcome Message
    .welcome-message {
      margin-top: 1rem;
      padding-top: 1rem;
      border-top: 1px solid rgba(255, 255, 255, 0.2);

      p {
        font-size: 0.875rem;
        margin: 0;
        opacity: 0.9;
        line-height: 1.5;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelcomeSectionComponent {
  @Input() showAvatar = true;
  @Input() showLevel = true;
  @Input() showPoints = true;

  private tenantService = inject(TenantService);
  private authService = inject(AuthService);

  readonly xpPerLevel = 100;

  // User computed - ✅ currentUser est un getter/signal, pas une méthode
  readonly currentUser = computed(() => this.authService.currentUser);

  readonly userName = computed(() => {
    const user = this.currentUser();
    if (!user) return 'Utilisateur';
    return user.firstname || user.email?.split('@')[0] || 'Utilisateur';
  });

  readonly userInitials = computed(() => {
    const user = this.currentUser();
    if (!user) return '?';
    const first = user.firstname?.charAt(0) || '';
    const last = user.lastname?.charAt(0) || '';
    return (first + last).toUpperCase() || '?';
  });

  readonly userAvatar = computed(() => this.currentUser()?.avatar_url || null);

  // Tenant computed
  readonly level = computed(() => this.tenantService.level());
  readonly xpProgress = computed(() => this.tenantService.xpProgress());
  readonly xpInLevel = computed(() => this.tenantService.xpInLevel());
  readonly availablePoints = computed(() => this.tenantService.availablePoints());

  readonly formattedPoints = computed(() => {
    const points = this.availablePoints();
    if (points >= 1000000) {
      return (points / 1000000).toFixed(1) + 'M';
    } else if (points >= 1000) {
      return (points / 1000).toFixed(1) + 'K';
    }
    return new Intl.NumberFormat('fr-FR').format(points);
  });

  readonly welcomeMessage = computed(() => this.tenantService.getWelcomeMessage());

  readonly greeting = computed(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Bonjour';
    if (hour < 18) return 'Bon après-midi';
    return 'Bonsoir';
  });
}
