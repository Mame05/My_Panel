// ===== projects/shared-ui/src/lib/components/share-sheet/share-sheet.component.ts =====

import { Component, Inject, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatBottomSheetRef, MAT_BOTTOM_SHEET_DATA } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ToastService } from '@services/toast/toast.service';

export interface ShareSheetData {
  title: string;
  description?: string;
  url: string;
  imageUrl?: string;
  hashtags?: string[];
}

export interface ShareOption {
  id: string;
  name: string;
  icon: string;
  color: string;
  bgColor: string;
}

@Component({
  selector: 'app-share-sheet',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './share-sheet.component.html',
  styleUrls: ['./share-sheet.component.scss']
})
export class ShareSheetComponent {
  private bottomSheetRef = inject(MatBottomSheetRef<ShareSheetComponent>);
  private toastService = inject(ToastService);

  // Options de partage disponibles
  shareOptions: ShareOption[] = [
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      icon: 'whatsapp',
      color: '#ffffff',
      bgColor: '#25D366'
    },
    {
      id: 'facebook',
      name: 'Facebook',
      icon: 'facebook',
      color: '#ffffff',
      bgColor: '#1877F2'
    },
    {
      id: 'twitter',
      name: 'X (Twitter)',
      icon: 'twitter',
      color: '#ffffff',
      bgColor: '#000000'
    },
    {
      id: 'telegram',
      name: 'Telegram',
      icon: 'telegram',
      color: '#ffffff',
      bgColor: '#0088cc'
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      icon: 'linkedin',
      color: '#ffffff',
      bgColor: '#0A66C2'
    },
    {
      id: 'email',
      name: 'Email',
      icon: 'email',
      color: '#ffffff',
      bgColor: '#EA4335'
    },
    {
      id: 'sms',
      name: 'SMS',
      icon: 'sms',
      color: '#ffffff',
      bgColor: '#4CAF50'
    },
    {
      id: 'copy',
      name: 'Copier',
      icon: 'content_copy',
      color: '#ffffff',
      bgColor: '#64748b'
    }
  ];

  constructor(
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: ShareSheetData
  ) {}

  /**
   * Partager sur un réseau social
   */
  async share(option: ShareOption): Promise<void> {
    const { title, description, url, hashtags } = this.data;
    const text = description || title;
    const hashtagString = hashtags?.map(h => `#${h}`).join(' ') || '';

    let shareUrl = '';

    switch (option.id) {
      case 'whatsapp':
        // WhatsApp - très populaire en Afrique
        const whatsappText = `${title}\n\n${text}\n\n${url}`;
        shareUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;
        break;

      case 'facebook':
        // Facebook Share Dialog
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(title)}`;
        break;

      case 'twitter':
        // Twitter/X
        const tweetText = `${title} ${hashtagString}`.trim();
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(url)}`;
        break;

      case 'telegram':
        // Telegram
        shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`;
        break;

      case 'linkedin':
        // LinkedIn
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
        break;

      case 'email':
        // Email
        const subject = encodeURIComponent(title);
        const body = encodeURIComponent(`${text}\n\nDécouvrez ce sondage : ${url}`);
        shareUrl = `mailto:?subject=${subject}&body=${body}`;
        break;

      case 'sms':
        // SMS
        const smsBody = encodeURIComponent(`${title}\n${url}`);
        // Détection iOS vs Android pour le format SMS
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
        shareUrl = isIOS ? `sms:&body=${smsBody}` : `sms:?body=${smsBody}`;
        break;

      case 'copy':
        // Copier le lien
        await this.copyToClipboard(url);
        return;

      default:
        return;
    }

    // Ouvrir le lien de partage
    if (shareUrl) {
      window.open(shareUrl, '_blank', 'noopener,noreferrer,width=600,height=400');
      this.toastService.success(`Partage sur ${option.name}`);
      this.bottomSheetRef.dismiss({ shared: true, platform: option.id });
    }
  }

  /**
   * Utiliser l'API native de partage (si disponible)
   */
  async nativeShare(): Promise<void> {
    const { title, description, url } = this.data;

    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: description || title,
          url
        });
        this.toastService.success('Partagé avec succès !');
        this.bottomSheetRef.dismiss({ shared: true, platform: 'native' });
      } catch (error) {
        // L'utilisateur a annulé ou erreur
        if ((error as any).name !== 'AbortError') {
          console.error('Erreur de partage:', error);
        }
      }
    }
  }

  /**
   * Copier le lien dans le presse-papiers
   */
  private async copyToClipboard(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.toastService.success('🔗 Lien copié !');
      this.bottomSheetRef.dismiss({ shared: true, platform: 'copy' });
    } catch (error) {
      // Fallback pour les anciens navigateurs
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);

      this.toastService.success('🔗 Lien copié !');
      this.bottomSheetRef.dismiss({ shared: true, platform: 'copy' });
    }
  }

  /**
   * Vérifier si l'API native est disponible
   */
  get canNativeShare(): boolean {
    return !!navigator.share;
  }

  /**
   * Fermer le bottom sheet
   */
  close(): void {
    this.bottomSheetRef.dismiss();
  }
}
