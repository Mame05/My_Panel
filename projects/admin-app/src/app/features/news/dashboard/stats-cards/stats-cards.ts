import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-stats-cards',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './stats-cards.html',
  styleUrl: './stats-cards.scss',
})
export class StatsCards {
  @Input() stats!: any;

  cards = [
    { label: 'Articles', key: 'total', icon: 'article' },
    { label: 'Publiés', key: 'published', icon: 'check_circle' },
    { label: 'Brouillons', key: 'draft', icon: 'edit' },
    { label: 'Archivés', key: 'archived', icon: 'archive' },
    { label: 'À la une', key: 'featured', icon: 'star' },
    { label: 'Vues', key: 'views', icon: 'visibility' },
    { label: 'Likes', key: 'likes', icon: 'favorite' },
    { label: 'Commentaires', key: 'comments', icon: 'comment' }
  ];

}
