import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-top-articles',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './top-articles.html',
  styleUrl: './top-articles.scss',
})
export class TopArticles {
  @Input() mostViewed: any[] = [];
  @Input() mostLiked: any[] = [];

}
