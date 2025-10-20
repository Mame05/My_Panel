// ================================================================
// COMPONENT - ANALYSIS GENERATOR (FIX LOADING INFINI)
// projects/admin-app/src/app/features/survey-analysis/components/analysis-generator/analysis-generator.component.ts
// ================================================================

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatRadioModule } from '@angular/material/radio';
import { MatSliderModule } from '@angular/material/slider';
import { MatStepperModule } from '@angular/material/stepper';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import Swal from 'sweetalert2';

import { SurveyAnalysisService } from '../../services/survey-analysis.service';

import {
  AnalysisMode,
  InsightType,
  CommentStyle,
  CrossVariable,
  GenerateAnalysisDto
} from '../../models/survey-analysis.model';
import {SurveysService} from 'shared-services';

interface Survey {
  id: number;
  title: string;
  status: string;
  _count?: {
    completedResponses?: number;
  };
}

interface Question {
  id: number | string;
  text: string;
  type: string;
}

@Component({
  selector: 'app-analysis-generator',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatRadioModule,
    MatSliderModule,
    MatStepperModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatCardModule
  ],
  templateUrl: './analysis-generator.component.html',
  styleUrls: ['./analysis-generator.component.scss']
})
export class AnalysisGeneratorComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private analysisService = inject(SurveyAnalysisService);
  private surveysService = inject(SurveysService);

  // Signals
  loading = signal(false);
  surveys = signal<Survey[]>([]);
  questions = signal<Question[]>([]);
  selectedSurvey = signal<Survey | null>(null);
  generatedAnalyses = signal<any[]>([]);

  // Forms
  modeForm!: FormGroup;
  autoForm!: FormGroup;
  manualForm!: FormGroup;

  // Enums pour le template
  readonly AnalysisMode = AnalysisMode;
  readonly InsightType = InsightType;
  readonly CommentStyle = CommentStyle;
  readonly CrossVariable = CrossVariable;

  // Labels pour affichage
  readonly insightTypeLabels = {
    [InsightType.SIMPLE]: 'Simple - Observation directe',
    [InsightType.COMPARATIVE]: 'Comparatif - Analyse de différences',
    [InsightType.SORTED]: 'Trié - Top/Bottom classement',
    [InsightType.STATISTICAL]: 'Statistique - Corrélations et patterns',
    [InsightType.TREND]: 'Tendance - Évolution temporelle'
  };

  readonly commentStyleLabels = {
    [CommentStyle.SERIOUS]: 'Sérieux - Ton professionnel',
    [CommentStyle.FUN]: 'Amusant - Ton léger et engageant',
    [CommentStyle.NEUTRAL]: 'Neutre - Objectif et factuel',
    [CommentStyle.MOTIVATING]: 'Motivant - Encourageant et positif',
    [CommentStyle.CRITICAL]: 'Critique - Analytique et questionnant'
  };

  readonly crossVariableLabels = {
    [CrossVariable.NONE]: 'Aucun',
    [CrossVariable.GENDER]: 'Genre',
    [CrossVariable.COUNTRY]: 'Pays',
    [CrossVariable.AGE]: 'Âge',
    [CrossVariable.REGION]: 'Région',
    [CrossVariable.EDUCATION]: 'Niveau d\'éducation',
    [CrossVariable.PROFESSION]: 'Profession',
    [CrossVariable.PERIODICITY]: 'Périodicité'
  };

  ngOnInit(): void {
    this.initForms();
    this.loadSurveys();
  }

  // ===== INITIALISATION =====

  private initForms(): void {
    this.modeForm = this.fb.group({
      mode: [AnalysisMode.AUTO, Validators.required]
    });

    this.autoForm = this.fb.group({
      surveyId: [null, Validators.required],
      maxUniqueResponses: [15, [Validators.required, Validators.min(5), Validators.max(50)]],
      analysisCount: [3, [Validators.required, Validators.min(1), Validators.max(10)]]
    });

    this.manualForm = this.fb.group({
      surveyId: [null, Validators.required],
      questionIds: [[], [Validators.required, Validators.minLength(1)]],
      insightType: [InsightType.SIMPLE, Validators.required],
      commentStyle: [CommentStyle.NEUTRAL, Validators.required],
      crossVariable: [CrossVariable.NONE, Validators.required]
    });

    this.manualForm.get('surveyId')?.valueChanges.subscribe(surveyId => {
      if (surveyId) {
        this.loadQuestions(surveyId);
      }
    });
  }

  // ===== CHARGEMENT DES DONNÉES =====

  private async loadSurveys(): Promise<void> {
    try {
      const response = await this.surveysService.getAllSurveys({
        status: 'active',
        limit: 100,
        page: 1
      }).toPromise();

      if (response?.data) {
        const surveysWithResponses = response.data.filter((s: any) =>
          s.current_participants && s.current_participants > 0
        ).map((s: any) => ({
          id: s.id,
          title: s.title,
          status: s.status,
          _count: {
            completedResponses: s.completed_participants || 0
          }
        }));
        this.surveys.set(surveysWithResponses);
      }
    } catch (error) {
      console.error('Erreur chargement sondages:', error);
      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: 'Impossible de charger les sondages'
      });
    }
  }

  private async loadQuestions(surveyId: number): Promise<void> {
    try {
      const survey = await this.surveysService.getSurveyById(surveyId).toPromise();

      if (survey?.definition) {
        const definition = typeof survey.definition === 'string'
          ? JSON.parse(survey.definition)
          : survey.definition;

        const allQuestions: any[] = [];

        if (definition.pages) {
          definition.pages.forEach((page: any) => {
            if (page.elements) {
              page.elements.forEach((element: any) => {
                if (element.type !== 'text' &&
                  element.type !== 'comment' &&
                  element.type !== 'html') {
                  allQuestions.push({
                    id: element.name,
                    text: element.title || element.name,
                    type: element.type
                  });
                }
              });
            }
          });
        }

        this.questions.set(allQuestions);
      }
    } catch (error) {
      console.error('Erreur chargement questions:', error);
      Swal.fire({
        icon: 'warning',
        title: 'Attention',
        text: 'Impossible de charger les questions du sondage'
      });
    }
  }

  // ===== ACTIONS =====

  async generate(): Promise<void> {
    const mode = this.modeForm.value.mode;
    const form = mode === AnalysisMode.AUTO ? this.autoForm : this.manualForm;

    if (form.invalid) {
      Swal.fire({
        icon: 'warning',
        title: 'Formulaire invalide',
        text: 'Veuillez remplir tous les champs requis'
      });
      return;
    }

    const dto: GenerateAnalysisDto = {
      mode,
      ...form.value
    };

    // ✅ DEBUG: Afficher le DTO envoyé
    console.log('📤 DTO envoyé:', dto);

    this.loading.set(true);

    try {
      // ✅ FIX 1: Utiliser subscribe au lieu de toPromise pour meilleure gestion
      this.analysisService.generateAnalyses(dto).subscribe({
        next: async (response) => {
          console.log('✅ Réponse reçue:', response);

          this.generatedAnalyses.set(response.analyses);

          // ✅ FIX 2: Arrêter le loading AVANT d'afficher le SweetAlert
          this.loading.set(false);

          const result = await Swal.fire({
            icon: 'success',
            title: 'Analyses générées !',
            html: `
              <p><strong>${response.analysisCount}</strong> analyse(s) générée(s) avec succès</p>
              <p class="text-secondary">Les analyses sont maintenant en brouillon</p>
            `,
            confirmButtonText: 'Voir les analyses',
            showCancelButton: true,
            cancelButtonText: 'Générer d\'autres analyses'
          });

          if (result.isConfirmed) {
            this.router.navigate(['/survey-analysis']);
          }
        },
        error: (error: any) => {
          console.error('❌ Erreur génération:', error);

          // ✅ FIX 3: Arrêter le loading même en cas d'erreur
          this.loading.set(false);

          let errorMessage = 'Une erreur est survenue lors de la génération';

          if (error.error?.message) {
            errorMessage = error.error.message;
          } else if (error.message) {
            errorMessage = error.message;
          }

          Swal.fire({
            icon: 'error',
            title: 'Erreur de génération',
            text: errorMessage,
            footer: error.error?.message === "La clé API OpenAI n'est pas configurée"
              ? 'Vérifiez que OPENAI_API_KEY est dans votre fichier .env'
              : 'Vérifiez que le sondage a des réponses complètes'
          });
        }
      });

    } catch (error) {
      // ✅ FIX 4: Catch pour erreurs synchrones (peu probable mais sécurité)
      console.error('❌ Erreur inattendue:', error);
      this.loading.set(false);

      Swal.fire({
        icon: 'error',
        title: 'Erreur inattendue',
        text: 'Une erreur inattendue est survenue'
      });
    }
  }

  onSurveyChange(surveyId: number): void {
    const survey = this.surveys().find(s => s.id === surveyId);
    this.selectedSurvey.set(survey || null);
  }

  toggleQuestion(questionId: string | number): void {
    const current = this.manualForm.value.questionIds || [];
    const index = current.indexOf(questionId);

    if (index > -1) {
      current.splice(index, 1);
    } else {
      current.push(questionId);
    }

    this.manualForm.patchValue({ questionIds: [...current] });
  }

  isQuestionSelected(questionId: string | number): boolean {
    return (this.manualForm.value.questionIds || []).includes(questionId);
  }

  cancel(): void {
    this.router.navigate(['/survey-analysis']);
  }

  // ===== HELPERS =====

  get currentMode(): AnalysisMode {
    return this.modeForm.value.mode;
  }

  get isAutoMode(): boolean {
    return this.currentMode === AnalysisMode.AUTO;
  }

  get canGenerate(): boolean {
    const form = this.isAutoMode ? this.autoForm : this.manualForm;
    return form.valid && !this.loading();
  }

  getQuestionTypeIcon(type: string): string {
    const icons: Record<string, string> = {
      radiogroup: 'radio_button_checked',
      checkbox: 'check_box',
      dropdown: 'arrow_drop_down_circle',
      rating: 'star',
      boolean: 'toggle_on',
      imagepicker: 'image'
    };
    return icons[type] || 'help_outline';
  }

  formatMaxUniqueValue(value: number): string {
    return `${value} réponses max`;
  }

  formatAnalysisCountValue(value: number): string {
    return `${value} analyse${value > 1 ? 's' : ''}`;
  }
}
