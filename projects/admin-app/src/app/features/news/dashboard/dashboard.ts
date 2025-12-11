import { Component, OnInit } from '@angular/core';
import { AdminNewsService } from '../services/admin-news.service';
import { StatsCards } from './stats-cards/stats-cards';
import { TrendsChart } from './trends-chart/trends-chart';
import { TopArticles } from './top-articles/top-articles';
import { NewsStats } from '../models/news-stats.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [StatsCards, TrendsChart, TopArticles],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit{
  stats!: NewsStats ;
  trends: any[] = [];
  selectedDays = 7;

  constructor(private newsService: AdminNewsService) {}

  ngOnInit() {
    this.loadDashboard();
  }

  loadDashboard() {
    this.newsService.getStats().subscribe((res: any) => {
      const api = res.data;

    this.stats = {
      total: api.total,
      published: api.byStatus?.published || 0,
      draft: api.byStatus?.draft || 0,
      archived: api.byStatus?.archived || 0,

      featured: api.featured || 0,

      views: api.engagement?.totalViews || 0,
      likes: api.engagement?.totalLikes || 0,
      comments: api.engagement?.totalComments || 0,

      topViewed: api.topArticles || [],
      topLiked: api.topArticles || [] // si tu n'as pas encore une vraie séparation
    };
  });

    this.loadTrends(this.selectedDays);
  }

  loadTrends(days: number) {
    this.selectedDays = days;
    this.newsService.getTrends(days).subscribe(res => {
      this.trends = res.data;
    });
  }

}
