import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges } from '@angular/core';
import { NgChartsModule } from 'ng2-charts';
import { ChartConfiguration, ChartOptions } from 'chart.js';

@Component({
  selector: 'app-trends-chart',
  standalone: true,
  imports: [CommonModule, NgChartsModule],
  templateUrl: './trends-chart.html',
  styleUrl: './trends-chart.scss',
})
export class TrendsChart implements OnChanges{

 @Input() data: any[] = [];

  public lineChartData: ChartConfiguration<'line'>['data'] = {
    labels: [],
    datasets: [],
  };

  public lineChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top',
      },
    },
    scales: {
      x: {
        display: true,
      },
      y: {
        display: true,
        beginAtZero: true,
      },
    },
  };

  ngOnChanges(): void {
    if (!this.data?.length) return;

    this.lineChartData = {
      labels: this.data.map(d => d.date),
      datasets: [
        {
          data: this.data.map(d => d.articles),
          label: 'Articles',
          borderColor: 'blue',
          backgroundColor: 'rgba(0,0,255,0.2)',
        },
        {
          data: this.data.map(d => d.views),
          label: 'Vues',
          borderColor: 'green',
          backgroundColor: 'rgba(0,255,0,0.2)',
        },
        {
          data: this.data.map(d => d.likes),
          label: 'Likes',
          borderColor: 'red',
          backgroundColor: 'rgba(255,0,0,0.2)',
        },
      ],
    };
  }

}
