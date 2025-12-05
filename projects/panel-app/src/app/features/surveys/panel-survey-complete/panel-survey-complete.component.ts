// ================================================================
// SURVEY COMPLETE COMPONENT - Page de félicitations
// projects/panel-app/src/app/features/surveys/panel-survey-complete/panel-survey-complete.component.ts
// ================================================================

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

interface Rewards {
  xp: number;
  points: number;
}

@Component({
  selector: 'app-panel-survey-complete',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './panel-survey-complete.component.html',
  styleUrls: ['./panel-survey-complete.component.scss']
})
export class PanelSurveyCompleteComponent implements OnInit {
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  rewards = signal<Rewards | null>(null);
  surveyId = signal<number>(0);
  confettiPieces = Array.from({ length: 15 }, (_, i) => i);

  ngOnInit(): void {
    // Récupérer l'ID du sondage
    const id = this.route.snapshot.params['id'];
    this.surveyId.set(+id);

    // Récupérer les récompenses depuis le state de navigation
    const navigation = this.router.getCurrentNavigation();
    const state = navigation?.extras?.state || history.state;

    if (state?.rewards) {
      this.rewards.set(state.rewards);
    } else {
      // Valeurs par défaut si pas de state
      this.rewards.set({ xp: 50, points: 100 });
    }
  }

  goToSurveys(): void {
    this.router.navigate(['/surveys']);
  }

  goToDashboard(): void {
    this.router.navigate(['/home']);
  }

  goToRewards(): void {
    this.router.navigate(['/rewards']);
  }

  shareOn(platform: string): void {
    const message = `Je viens de compléter un sondage sur AfrikSurvey et j'ai gagné ${this.rewards()?.points || 0} points ! 🎉`;
    const url = window.location.origin;

    let shareUrl = '';

    switch (platform) {
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${encodeURIComponent(message + ' ' + url)}`;
        break;
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(message)}`;
        break;
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}&url=${encodeURIComponent(url)}`;
        break;
    }

    if (shareUrl) {
      window.open(shareUrl, '_blank', 'width=600,height=400');
    }
  }
}
