import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faWhatsapp, faFacebook, faTwitter, faInstagram } from '@fortawesome/free-brands-svg-icons';

@Component({
  selector: 'app-referral',
  standalone: true,
  imports: [
    CommonModule, 
    MatButtonModule, 
    MatIconModule,
    FontAwesomeModule
  ],
  templateUrl: './referral.html',
  styleUrl: './referral.scss',
})
export class Referral {
   constructor(private router: Router) {}

  platformUrl = 'https://app-paneliste.netlify.app/';

  // FontAwesome icons
  faWhatsapp = faWhatsapp;
  faFacebook = faFacebook;
  faTwitter = faTwitter;
  faInstagram = faInstagram;

  goBack() {
    this.router.navigate(['/dashboard']);
  }

  shareOnWhatsApp() {
    window.open(
      `https://wa.me/?text=${encodeURIComponent('Viens essayer cette plateforme : ' + this.platformUrl)}`,
      '_blank'
    );
  }

  shareOnFacebook() {
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(this.platformUrl)}`,
      '_blank'
    );
  }

  shareOnTwitter() {
    window.open(
      `https://twitter.com/intent/tweet?url=${encodeURIComponent(this.platformUrl)}&text=Découvre cette plateforme`,
      '_blank'
    );
  }

  openInstagram() {
    window.open('https://instagram.com/ton_compte', '_blank');
  }

}
