import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { EducationLevelDetails, ReferenceDataService } from 'shared-services/lib/reference-data/reference-data.service';

@Component({
  selector: 'app-education-level-detail',
  standalone:true,
  imports: [
    CommonModule,
    MatProgressSpinnerModule,
    MatCardModule,
    MatIconModule,
    MatMenuModule,
    MatDividerModule,
    MatChipsModule,
    MatButtonModule,
    MatTooltipModule,
    MatDialogModule,
    MatSnackBarModule
  ],
  templateUrl: './education-level-detail.html',
  styleUrl: './education-level-detail.scss'
})
export class EducationLevelDetail implements OnInit {
  educationLevel: EducationLevelDetails | null = null;
  isLoading = false;
  errorMessage = '';
  levelId!: number;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private referenceDataService: ReferenceDataService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    // Récupérer l'ID depuis les paramètres de route
    this.route.params.subscribe(params => {
      this.levelId = +params['id'];
      if (this.levelId) {
        this.loadEducationLevel();
      }
    });
  }

  loadEducationLevel(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.referenceDataService.getEducationLevelById(this.levelId).subscribe({
      next: (data) => {
        this.educationLevel = data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement:', err);
        this.errorMessage = err.error?.message || 'Erreur lors du chargement du niveau d\'éducation';
        this.isLoading = false;
        
        this.snackBar.open(this.errorMessage, 'Fermer', {
          duration: 5000,
          horizontalPosition: 'end',
          verticalPosition: 'top',
          panelClass: ['error-snackbar']
        });
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/education-levels']);
  }

  edit(): void {
    if (this.educationLevel) {
      console.log('Modifier le niveau:', this.educationLevel);
      this.router.navigate(['/education-levels', this.educationLevel.id, 'edit']);
      // Ou ouvrir un dialog d'édition
    }
  }

  duplicate(): void {
    if (this.educationLevel) {
      console.log('Dupliquer le niveau:', this.educationLevel);
      this.snackBar.open('Fonctionnalité de duplication à implémenter', 'Fermer', {
        duration: 3000
      });
    }
  }

  export(): void {
    if (this.educationLevel) {
      console.log('Exporter le niveau:', this.educationLevel);
      
      const dataStr = JSON.stringify(this.educationLevel, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `education-level-${this.educationLevel.id}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
      
      this.snackBar.open('Données exportées avec succès', 'Fermer', {
        duration: 3000
      });
    }
  }

  delete(): void {
    if (this.educationLevel) {
      const confirmDelete = confirm(
        `Êtes-vous sûr de vouloir supprimer le niveau "${this.educationLevel.name}" ?\n\n` +
        `${this.educationLevel.user_count} utilisateur(s) sont associés à ce niveau.`
      );

      if (confirmDelete) {
        console.log('Supprimer le niveau:', this.educationLevel.id);
        
        // Décommentez quand vous aurez la méthode dans le service
        // this.referenceDataService.deleteEducationLevel(this.educationLevel.id).subscribe({
        //   next: () => {
        //     this.snackBar.open('Niveau supprimé avec succès', 'Fermer', { duration: 3000 });
        //     this.goBack();
        //   },
        //   error: (err) => {
        //     this.snackBar.open('Erreur lors de la suppression', 'Fermer', { duration: 3000 });
        //   }
        // });
        
        this.snackBar.open('Fonctionnalité de suppression à implémenter', 'Fermer', {
          duration: 3000
        });
      }
    }
  }

  toggleStatus(): void {
    if (this.educationLevel) {
      const newStatus = !this.educationLevel.is_active;
      console.log('Changer le statut vers:', newStatus);
      
      // Décommentez quand vous aurez la méthode dans le service
      // this.referenceDataService.updateEducationLevelStatus(this.educationLevel.id, newStatus).subscribe({
      //   next: () => {
      //     this.educationLevel!.is_active = newStatus;
      //     this.snackBar.open('Statut modifié avec succès', 'Fermer', { duration: 3000 });
      //   },
      //   error: (err) => {
      //     this.snackBar.open('Erreur lors de la modification', 'Fermer', { duration: 3000 });
      //   }
      // });
      
      this.snackBar.open('Fonctionnalité de changement de statut à implémenter', 'Fermer', {
        duration: 3000
      });
    }
  }

  viewUsers(): void {
    if (this.educationLevel) {
      // Naviguer vers la liste des utilisateurs avec un filtre
      this.router.navigate(['/users'], {
        queryParams: { educationLevel: this.educationLevel.id }
      });
    }
  }

}
