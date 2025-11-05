// panel-survey-runner.component.ts - VERSION CORRIGÉE
import { Component, OnInit, OnDestroy, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil, interval } from 'rxjs';

// Material
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialogModule } from '@angular/material/dialog';

// SurveyJS
import { SurveyModule } from 'survey-angular-ui';
import { Model } from 'survey-core';
import { PanelSurveysService } from '@panel/features/surveys/panel-surveys.service';

@Component({
  selector: 'panel-survey-runner',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatProgressBarModule,
    MatSnackBarModule,
    MatDialogModule,
    SurveyModule
  ],
  templateUrl: './panel-survey-runner.component.html',
  styleUrls: ['./panel-survey-runner.component.scss']
})
export class PanelSurveyRunnerComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private panelSurveysService = inject(PanelSurveysService);
  private snackBar = inject(MatSnackBar);

  // Signals
  survey = signal<any>(null);
  surveyModel = signal<Model | null>(null);
  isLoading = signal(true);
  isSaving = signal(false);
  surveyId = signal<number>(0);
  progress = signal<number>(0);
  currentPage = signal<number>(1);  // ✅ Initialisé à 1 au lieu de 0
  totalPages = signal<number>(1);   // ✅ Initialisé à 1 au lieu de 0
  timeElapsed = signal<number>(0);

  // Auto-save
  private autoSaveInterval$ = interval(30000); // Toutes les 30 secondes
  private lastSavedData: any = null;
  private autoSaveEnabled = true;

  ngOnInit(): void {
    const id = this.route.snapshot.params['id'];
    this.surveyId.set(+id);
    this.loadSurvey();
    this.startTimer();
    this.setupAutoSave();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ==========================================
  // CHARGEMENT DU SONDAGE
  // ==========================================

  private loadSurvey(): void {
    this.isLoading.set(true);

    this.panelSurveysService.getDetail(this.surveyId())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (surveyData: any) => {
          this.survey.set(surveyData);
          this.initializeSurveyModel(surveyData);
          this.loadExistingResponse();
        },
        error: (error: any) => {
          console.error('Erreur lors du chargement:', error);
          this.showNotification('Impossible de charger le sondage', 'error');
          this.router.navigate(['/panel/surveys']);
        }
      });
  }

  private initializeSurveyModel(surveyData: any): void {
    const surveyJson = surveyData.definition;

    // Créer le modèle SurveyJS
    const model = new Model(surveyJson);

    // ✅ CONFIGURATION CORRIGÉE
    model.showProgressBar = 'top';
    model.progressBarType = 'pages';
    model.showQuestionNumbers = 'on';

    // ✅ SUPPRIMÉ : questionsOnPageMode = 'singlePage'
    // Ceci permet la navigation page par page normale

    model.showNavigationButtons = true;
    model.showPrevButton = true;
    model.completeText = 'Terminer';
    model.pageNextText = 'Suivant';
    model.pagePrevText = 'Précédent';

    // ✅ AMÉLIORATION : Empêcher la soumission si pas 100% complété
    model.checkErrorsMode = 'onValueChanged';

    // ✅ AMÉLIORATION : Validation avant d'afficher le bouton Terminer
    model.onCompleting.add((sender: Model, options: any) => {
      const progressValue = this.progress();

      // Si moins de 95% complété, empêcher la soumission
      if (progressValue < 95) {
        options.allowComplete = false;
        this.showNotification(
          `Veuillez répondre à toutes les questions (${progressValue}% complété)`,
          'info'
        );
      }
    });

    // Événements
    model.onCurrentPageChanged.add(this.onPageChanged.bind(this));
    model.onValueChanged.add(this.onValueChanged.bind(this));
    model.onComplete.add(this.onComplete.bind(this));

    // ✅ INITIALISATION CORRECTE DE LA PAGINATION
    this.totalPages.set(model.visiblePageCount);
    this.currentPage.set(model.currentPageNo + 1); // +1 car SurveyJS commence à 0

    this.surveyModel.set(model);
    this.isLoading.set(false);

    // ✅ Calculer le progrès initial
    this.calculateProgress();
  }

  private loadExistingResponse(): void {
    const survey = this.survey();

    if (survey.my_status === 'in_progress') {
      this.panelSurveysService.getMyResponse(this.surveyId())
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (response: any) => {
            if (response && response.response_data) {
              const model = this.surveyModel();
              if (model) {
                model.data = response.response_data;

                // ✅ Restaurer la page où l'utilisateur était
                if (response.session_data?.currentPage !== undefined) {
                  model.currentPageNo = response.session_data.currentPage;
                  this.currentPage.set(response.session_data.currentPage + 1);
                }

                this.progress.set(Math.round((response.completion_percent || 0) * 100));
                this.lastSavedData = response.response_data;

                // Recalculer le progrès basé sur les réponses chargées
                this.calculateProgress();
              }
            }
          },
          error: (error: any) => {
            console.error('Erreur lors du chargement de la réponse:', error);
          }
        });
    }
  }

  // ==========================================
  // ÉVÉNEMENTS SURVEYJS
  // ==========================================

  private onPageChanged(sender: Model): void {
    // ✅ Mise à jour correcte du numéro de page
    this.currentPage.set(sender.currentPageNo + 1); // +1 car commence à 0
    this.totalPages.set(sender.visiblePageCount);
    this.calculateProgress();
    this.autoSave();
  }

  private onValueChanged(sender: Model, options: any): void {
    this.calculateProgress();
  }

  private onComplete(sender: Model): void {
    this.completeSurvey(sender.data);
  }

  private calculateProgress(): void {
    const model = this.surveyModel();
    if (!model) return;

    // ✅ CALCUL AMÉLIORÉ DU PROGRÈS
    const totalQuestions = model.getAllQuestions().length;
    if (totalQuestions === 0) {
      this.progress.set(0);
      return;
    }

    const answeredQuestions = model.getAllQuestions().filter(q => {
      const value = q.value;

      // Vérifier si la question a une vraie réponse (pas vide)
      if (value === undefined || value === null) return false;

      // Pour les tableaux, vérifier qu'ils ne sont pas vides
      if (Array.isArray(value)) return value.length > 0;

      // Pour les strings, vérifier qu'ils ne sont pas vides après trim
      if (typeof value === 'string') return value.trim() !== '';

      // Pour les objets, vérifier qu'ils ont des clés
      if (typeof value === 'object') return Object.keys(value).length > 0;

      // Pour les nombres/booléens, considérer comme répondu
      return true;
    }).length;

    const progressPercent = (answeredQuestions / totalQuestions) * 100;
    this.progress.set(Math.round(progressPercent));
  }

  // ==========================================
  // AUTO-SAVE
  // ==========================================

  private setupAutoSave(): void {
    this.autoSaveInterval$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (this.autoSaveEnabled) {
          this.autoSave();
        }
      });
  }

  private autoSave(): void {
    const model = this.surveyModel();
    if (!model || !this.autoSaveEnabled) return;

    const currentData = model.data;

    // Vérifier si les données ont changé
    if (JSON.stringify(currentData) === JSON.stringify(this.lastSavedData)) {
      return;
    }

    // Ne pas sauvegarder si aucune réponse
    if (Object.keys(currentData).length === 0) {
      return;
    }

    this.isSaving.set(true);

    const payload = {
      response_data: currentData,
      completion_rate: this.progress() / 100,
      session_data: {
        currentPage: model.currentPageNo,  // ✅ Sauvegarder la page actuelle
        totalPages: model.visiblePageCount,
        lastSaved: new Date().toISOString()
      }
    };

    this.panelSurveysService.startSurvey(this.surveyId(), payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.lastSavedData = currentData;
          this.isSaving.set(false);
          // Sauvegarde silencieuse - pas de notification
        },
        error: (error: any) => {
          console.error('Erreur auto-save:', error);
          this.isSaving.set(false);
          // Erreur silencieuse - ne pas bloquer l'utilisateur
        }
      });
  }

  // ==========================================
  // COMPLÉTION DU SONDAGE
  // ==========================================

  private completeSurvey(data: any): void {
    // ✅ Vérification finale avant soumission
    const progressValue = this.progress();
    if (progressValue < 95) {
      this.showNotification(
        `Sondage incomplet (${progressValue}%). Veuillez répondre à toutes les questions.`,
        'error'
      );
      return;
    }

    // Désactiver l'auto-save pendant la complétion
    this.autoSaveEnabled = false;
    this.isSaving.set(true);

    const payload = {
      response_data: data,
      completion_rate: 1.0,
      time_spent: this.timeElapsed()
    };

    this.panelSurveysService.completeSurvey(this.surveyId(), payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          this.isSaving.set(false);

          // Extraire les récompenses
          const rewards = {
            xp: response.xp_awarded || 0,
            points: response.points_awarded || 0
          };

          this.router.navigate(['/panel/surveys', this.surveyId(), 'complete'], {
            state: { rewards }
          });
        },
        error: (error: any) => {
          console.error('Erreur complétion:', error);
          this.isSaving.set(false);
          this.autoSaveEnabled = true; // Réactiver l'auto-save en cas d'erreur
          this.showNotification(
            error.error?.message || 'Erreur lors de la soumission',
            'error'
          );
        }
      });
  }

  // ==========================================
  // TIMER
  // ==========================================

  private startTimer(): void {
    interval(1000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.timeElapsed.update(t => t + 1);
      });
  }

  formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  // ==========================================
  // NAVIGATION
  // ==========================================

  exitSurvey(): void {
    const hasAnswers = this.surveyModel()?.data &&
      Object.keys(this.surveyModel()!.data).length > 0;

    const message = hasAnswers
      ? 'Êtes-vous sûr de vouloir quitter ? Votre progression sera sauvegardée.'
      : 'Êtes-vous sûr de vouloir quitter ?';

    if (!confirm(message)) return;

    // Sauvegarder avant de quitter si des réponses existent
    if (hasAnswers) {
      this.autoSave();
      // Attendre un peu pour que la sauvegarde se termine
      setTimeout(() => {
        this.router.navigate(['/panel/surveys']);
      }, 500);
    } else {
      this.router.navigate(['/panel/surveys']);
    }
  }

  // ==========================================
  // UTILITAIRES
  // ==========================================

  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 4000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: [`${type}-snackbar`]
    });
  }
}
