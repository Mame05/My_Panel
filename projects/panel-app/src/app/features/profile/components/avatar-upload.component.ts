// ========================================================================
// projects/panel-app/src/app/features/profile/components/avatar-upload.component.ts
// Composant pour uploader l'avatar avec badge de niveau
// ========================================================================

import { Component, Input, Output, EventEmitter, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { User } from '@services/auth/auth.service';
import { UsersService } from '@services/users';

@Component({
  selector: 'panel-avatar-upload',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ],
  template: `
    <div class="avatar-upload-container">
      <div class="avatar-preview">
        <div
          class="avatar"
          role="button"
          tabindex="0"
          aria-label="Changer la photo de profil"
          (click)="triggerFileInput()"
          (keyup.enter)="triggerFileInput()">

          <!-- Cercle qui rogne proprement l'image -->
          <div class="avatar-inner" [class.has-image]="avatarUrl">
            <img *ngIf="avatarUrl" [src]="avatarUrl" [alt]="userName" />
            <span *ngIf="!avatarUrl" class="initials">{{ getInitials() }}</span>

            <!-- Overlay hover -->
            <div class="avatar-overlay">
              <mat-icon>photo_camera</mat-icon>
              <span>Changer</span>
            </div>
          </div>

          <!-- Badge niveau, au-dessus de tout -->
          <div *ngIf="user?.level" class="level-badge">Niv. {{ user?.level }}</div>

          <!-- Loading spinner -->
          <div *ngIf="uploading" class="loading-overlay">
            <mat-spinner diameter="40"></mat-spinner>
          </div>
        </div>
      </div>

      <!-- Input file caché -->
      <input
        #fileInput
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        (change)="onFileSelected($event)"
        style="display: none" />
    </div>
  `,
  styles: [`
    .avatar-upload-container{display:flex;flex-direction:column;align-items:center;gap:16px;}
    .avatar-preview{position:relative;cursor:pointer;}

    .avatar{
      width:120px;height:120px;position:relative;transition:transform .3s;
      /* important: on laisse dépasser le badge */
      overflow:visible;
    }
    .avatar:hover{transform:scale(1.05);}

    .avatar-inner{
      width:100%;height:100%;border-radius:50%;
      background:linear-gradient(135deg,var(--primary-500) 0%,var(--primary-600) 100%);
      display:flex;align-items:center;justify-content:center;
      overflow:hidden;position:relative;border:4px solid #fff;
      box-shadow:0 4px 12px rgba(0,0,0,.15);
    }
    .avatar-inner.has-image{background:none;}

    .avatar-inner img{
      width:100%;height:100%;object-fit:cover;display:block;
    }
    .avatar-inner .initials{
      font-size:48px;font-weight:700;color:#fff;line-height:1;
    }

    .level-badge{
      position:absolute;bottom:-6px;right:-6px;
      background:var(--primary-700);color:#fff;
      padding:4px 10px;border-radius:12px;font-size:12px;font-weight:700;
      box-shadow:0 2px 8px rgba(0,0,0,.2);
      border:2px solid #fff;              /* lisibilité sur fonds clairs */
      text-shadow:0 1px 0 rgba(0,0,0,.25);
      z-index:11;                          /* au-dessus de l’overlay */
    }

    .avatar-overlay{
      position:absolute;inset:0;background:rgba(0,0,0,.6);
      display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;
      opacity:0;transition:opacity .3s;color:#fff;border-radius:50%;
      z-index:10;
    }
    .avatar:hover .avatar-overlay{opacity:1;}
    .avatar-overlay mat-icon{font-size:32px;width:32px;height:32px;}
    .avatar-overlay span{font-size:14px;font-weight:600;}

    .loading-overlay{
      position:absolute;inset:0;background:rgba(0,0,0,.7);
      display:flex;align-items:center;justify-content:center;border-radius:50%;
      z-index:12;
    }

    @media (max-width:768px){
      .avatar{width:100px;height:100px;}
      .avatar-inner .initials{font-size:40px;}
      .level-badge{padding:3px 8px;font-size:11px;bottom:-5px;right:-5px;}
    }
  `]
})
export class AvatarUploadComponent {
  @Input() user: User | null = null;
  @Output() avatarUpdated = new EventEmitter<string>();

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  uploading = false;
  avatarUrl: string | null = null;

  constructor(
    private usersService: UsersService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit() {
    if (this.user?.avatar_url) this.avatarUrl = this.user.avatar_url;
  }

  ngOnChanges() {
    if (this.user?.avatar_url) this.avatarUrl = this.user.avatar_url;
  }

  get userName(): string {
    if (!this.user) return '';
    return `${this.user.firstname} ${this.user.lastname}`.trim();
  }

  getInitials(): string {
    if (!this.user) return 'U';
    const first = (this.user.firstname || '').charAt(0);
    const last  = (this.user.lastname  || '').charAt(0);
    return `${first}${last}`.toUpperCase() || 'U';
  }

  triggerFileInput() {
    if (this.uploading) return;
    this.fileInput?.nativeElement.click();
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!this.validateFile(file)) return;

    this.uploadFile(file);
    input.value = '';
  }

  private validateFile(file: File): boolean {
    const allowed = ['image/jpeg','image/png','image/webp','image/gif'];
    if (!allowed.includes(file.type)) {
      this.showError('Format non supporté. Utilisez JPG, PNG, WEBP ou GIF.');
      return false;
    }
    const max = 5 * 1024 * 1024;
    if (file.size > max) {
      this.showError('Fichier trop volumineux. Taille maximale 5 Mo.');
      return false;
    }
    return true;
  }

  private uploadFile(file: File) {
    this.uploading = true;
    this.usersService.uploadMyAvatar(file).subscribe({
      next: (res) => {
        // ✅ NOUVEAU (avec protection)
        this.avatarUrl = res.avatarUrls?.large || res.user.avatar_url || null;
        this.avatarUpdated.emit(this.avatarUrl || '');
        this.showSuccess('Avatar mis à jour avec succès !');
        this.uploading = false;
      },
      error: (err) => {
        this.showError(err?.message || 'Erreur lors de l’upload de l’avatar');
        this.uploading = false;
      }
    });
  }

  deleteAvatar() {
    if (this.uploading) return;
    if (!confirm('Voulez-vous vraiment supprimer votre avatar ?')) return;

    this.uploading = true;
    this.usersService.deleteMyAvatar().subscribe({
      next: () => {
        this.avatarUrl = null;
        this.avatarUpdated.emit('');
        this.showSuccess('Avatar supprimé avec succès');
        this.uploading = false;
      },
      error: (err) => {
        this.showError(err?.message || 'Erreur lors de la suppression');
        this.uploading = false;
      }
    });
  }

  private showSuccess(message: string) {
    this.snackBar.open(message, 'Fermer', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['success-snackbar']
    });
  }

  private showError(message: string) {
    this.snackBar.open(message, 'Fermer', {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['error-snackbar']
    });
  }
}
