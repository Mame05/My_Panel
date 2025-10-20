import { CommonModule, NgIf } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { ReferenceDataService } from 'shared-services/lib/reference-data/reference-data.service';
import { NgxChartsModule } from '@swimlane/ngx-charts';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FormsModule,
    MatIconModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatTooltipModule,
    NgxChartsModule

  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class Dashboard implements OnInit {
  totalCountries = 0;
  totalProfessions = 0;
  totalEducationLevels = 0;
  userCountByCountry: any[] = []; // Données formatées pour ngx-charts
  userCountByProfession: any[] = [];
  userCountByEducation: any[] = [];
  

  recentCountries = 0;
  recentProfessions = 0;
  recentEducation = 0;
  

   // === États ===
  loading = true;

  // === Filtres et graphiques ===
  selectedPeriod = '7d';
  timeFilters = [
    { label: '7 derniers jours', value: '7d' },
    { label: '30 derniers jours', value: '30d' },
    { label: 'Cette année', value: 'year' },
  ];

  chartTypeValue: 'line' | 'bar' = 'line';


  constructor(
    private referenceDataService: ReferenceDataService
  ) {}

  ngOnInit(): void {
    this.loadStatistics();
    this.loadUserCounts();
  }
  

  loadStatistics() {
    // --- Pays ---
    this.referenceDataService.getCountries().subscribe(data => {
      this.totalCountries = data.length;
    });
    // --- Professions ---
    this.referenceDataService.getProfessions().subscribe(data => {
      this.totalProfessions = data.length;
    });
     // --- Niveaux d'éducation ---
    this.referenceDataService.getEducationLevels().subscribe(data => {
      this.totalEducationLevels = data.length;
    });
  }

  // === Chargement des données pour les graphiques ===
  loadUserCounts() {
    // --- Pays ---
    this.referenceDataService.getCountries().subscribe({
      next: (data) => {
        this.userCountByCountry = data.map(country => ({
          name: country.name,
          value: country.user_count || 0
        }));
        console.log('Graphique Pays:', this.userCountByCountry);
      },
      error: (err) => {
        console.error('Erreur utilisateurs par pays', err);
      }
    });

    // --- Professions ---
    this.referenceDataService.getProfessions().subscribe({
      next: (data) => {
        this.userCountByProfession = data.map(prof => ({
          name: prof.name,
          value: prof.user_count || 0
        }));
        console.log('Graphique Professions:', this.userCountByProfession);
      },
      error: (err) => {
        console.error('Erreur utilisateurs par profession', err);
      }
    });

    // --- Niveaux d'éducation ---
    this.referenceDataService.getEducationLevels().subscribe({
      next: (data) => {
        this.userCountByEducation = data.map(level => ({
          name: level.name,
          value: level.user_count || 0
        }));
        console.log('Graphique Education:', this.userCountByEducation);
      },
      error: (err) => {
        console.error('Erreur utilisateurs par niveau d’éducation', err);
      }
    });
  }

  // === Filtres de période ===
  onPeriodChange(value: string) {
    this.selectedPeriod = value;
    console.log('Période sélectionnée :', value);
  }

  // === Type de graphique ===
  toggleChartType() {
    this.chartTypeValue = this.chartTypeValue === 'line' ? 'bar' : 'line';
  }

  chartType() {
    return this.chartTypeValue;
  }
 
  // === Actions ===
  addCountry() { /* routerLink vers création de pays */ }
  addProfession() { /* routerLink vers création de profession */ }
  addEducationLevel() { /* routerLink vers création de niveau */ }

}
