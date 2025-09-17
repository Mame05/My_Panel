// ================================================================
// SURVEY EDIT COMPONENT - VERSION PROFESSIONNELLE AFRIK SURVEY V2
// AVEC ONGLET CIBLAGE AJOUTÉ
// ================================================================

import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';
import { Subject, takeUntil, debounceTime, interval, switchMap, finalize, of } from 'rxjs';

// Material Imports
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDividerModule } from '@angular/material/divider';
import { MatSliderModule } from '@angular/material/slider';

// SurveyJS Imports
import { SurveyCreatorModel, editorLocalization } from 'survey-creator-core';
import { SurveyCreatorModule } from 'survey-creator-angular';
import { Model as SurveyModel, surveyLocalization } from 'survey-core';
import { SurveyModule } from 'survey-angular-ui';

// Services & DTOs - Utilisation de vos imports existants
import {
  SurveysService,
  Survey,
  CreateSurveyDto,
  UpdateSurveyDto,
  TargetingCriteriaDto
} from 'shared-services';

// Configuration SurveyJS
import 'survey-creator-core/i18n/french';
import 'survey-core/i18n/french';

@Component({
  selector: 'app-survey-edit',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatChipsModule,
    MatAutocompleteModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatButtonToggleModule,
    MatDividerModule,
    MatSliderModule,
    SurveyCreatorModule,
    SurveyModule
  ],
  templateUrl: './survey-edit.component.html',
  styleUrls: ['./survey-edit.component.scss']
})
export class SurveyEditComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private surveysService = inject(SurveysService);
  private snackBar = inject(MatSnackBar);

  // ================================================================
  // SIGNALS & STATE
  // ================================================================

  isEditMode = signal(false);
  surveyId = signal<number | null>(null);
  currentSurvey = signal<Survey | null>(null);

  isLoading = signal(false);
  isSaving = signal(false);
  lastSaved = signal<Date | null>(null);
  hasUnsavedChanges = signal(false);

  selectedTab = 0;
  previewMode = signal<'desktop' | 'tablet' | 'mobile'>('desktop');

  // ================================================================
  // CIBLAGE - NOUVEAUX SIGNALS
  // ================================================================

  audienceEstimation = signal<any>(null);
  isEstimating = signal(false);
  excludedUserIds = signal<number[]>([]);

  // ================================================================
  // FORMS & VALIDATION
  // ================================================================

  infoForm!: FormGroup;
  targetingForm!: FormGroup; // NOUVEAU: Formulaire de ciblage
  surveyCreator!: SurveyCreatorModel;
  surveyPreviewModel = signal<SurveyModel | null>(null);
  surveyDefinition = signal<any>(null);

  // Computed validations
  infoValid = computed(() => this.infoForm?.valid || false);
  questionsValid = computed(() => {
    const def = this.surveyDefinition();
    return def && def.pages && def.pages.length > 0 &&
      def.pages.some((page: any) => page.elements && page.elements.length > 0);
  });

  // NOUVEAU: Validation du ciblage
  targetingValid = computed(() => {
    const form = this.targetingForm?.value;
    if (!form) return true; // Optionnel

    return (
      (form.countries && form.countries.length > 0) ||
      (form.genders && form.genders.length > 0) ||
      form.min_level !== 1 ||
      form.max_level !== 50 ||
      form.min_surveys_completed !== 0 ||
      form.last_active_days !== 90
    );
  });

  canPublish = computed(() => this.infoValid() && this.questionsValid());

  // ================================================================
  // DATA
  // ================================================================

  categories = [
    { value: 'marketing', label: 'Marketing', icon: 'campaign' },
    { value: 'satisfaction', label: 'Satisfaction Client', icon: 'sentiment_satisfied' },
    { value: 'product', label: 'Développement Produit', icon: 'inventory' },
    { value: 'market_research', label: 'Étude de Marché', icon: 'analytics' },
    { value: 'hr', label: 'Ressources Humaines', icon: 'groups' },
    { value: 'other', label: 'Autre', icon: 'category' }
  ];

  // NOUVEAU: Données pour le ciblage
  availableCountries = [
    { code: 'SN', name: 'Sénégal', flag: '🇸🇳', userCount: 1247 },
    { code: 'CI', name: 'Côte d\'Ivoire', flag: '🇨🇮', userCount: 892 },
    { code: 'ML', name: 'Mali', flag: '🇲🇱', userCount: 564 },
    { code: 'BF', name: 'Burkina Faso', flag: '🇧🇫', userCount: 423 },
    { code: 'FR', name: 'France', flag: '🇫🇷', userCount: 312 },
    { code: 'CA', name: 'Canada', flag: '🇨🇦', userCount: 156 }
  ];

  availableGenders = [
    { value: 'M', label: 'Homme', icon: 'male' },
    { value: 'F', label: 'Femme', icon: 'female' },
    { value: 'O', label: 'Autre', icon: 'transgender' }
  ];

  educationLevels = [
    { value: 'primary', label: 'Primaire', icon: 'school' },
    { value: 'secondary', label: 'Secondaire', icon: 'school' },
    { value: 'bachelor', label: 'License/Bachelor', icon: 'school' },
    { value: 'master', label: 'Master', icon: 'school' },
    { value: 'phd', label: 'Doctorat/PhD', icon: 'school' }
  ];

  professions = [
    { value: 'student', label: 'Étudiant', icon: 'school', count: 324 },
    { value: 'teacher', label: 'Enseignant', icon: 'person', count: 156 },
    { value: 'engineer', label: 'Ingénieur', icon: 'engineering', count: 89 },
    { value: 'doctor', label: 'Médecin', icon: 'medical_services', count: 45 },
    { value: 'farmer', label: 'Agriculteur', icon: 'agriculture', count: 234 },
    { value: 'trader', label: 'Commerçant', icon: 'store', count: 178 },
    { value: 'civil_servant', label: 'Fonctionnaire', icon: 'account_balance', count: 145 },
    { value: 'entrepreneur', label: 'Entrepreneur', icon: 'business', count: 98 },
    { value: 'unemployed', label: 'Sans emploi', icon: 'work_off', count: 67 }
  ];

  // ================================================================
  // LIFECYCLE
  // ================================================================

  ngOnInit() {
    this.initializeForms();
    this.initializeSurveyCreator();
    this.checkEditMode();
    this.setupAutoSave();
    this.setupTargetingEffects(); // NOUVEAU
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ================================================================
  // INITIALIZATION
  // ================================================================

  private initializeForms() {
    // Formulaire original inchangé
    this.infoForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5)]],
      description: [''],
      category: ['', Validators.required],
      estimatedDuration: [10, [Validators.required, Validators.min(1)]],
      maxParticipants: [1000, [Validators.required, Validators.min(10)]],
      priority: [0, [Validators.min(0), Validators.max(10)]],
      xpReward: [20, [Validators.required, Validators.min(5)]],
      pointsReward: [100, [Validators.required, Validators.min(10)]]
    });

    // NOUVEAU: Formulaire de ciblage
    this.targetingForm = this.fb.group({
      // Filtres démographiques
      countries: [[] as string[]],
      age_min: [18],
      age_max: [65],
      genders: [[] as string[]],
      education_levels: [[] as string[]],
      professions: [[] as string[]],

      // Filtres comportementaux
      min_level: [1],
      max_level: [50],
      min_surveys_completed: [0],
      last_active_days: [90],

      // Filtres d'exclusion
      excluded_user_ids: [[] as number[]]
    });

    // Écouter les changements
    this.infoForm.valueChanges
      .pipe(takeUntil(this.destroy$), debounceTime(500))
      .subscribe(() => {
        this.hasUnsavedChanges.set(true);
      });

    this.targetingForm.valueChanges
      .pipe(takeUntil(this.destroy$), debounceTime(500))
      .subscribe(() => {
        this.hasUnsavedChanges.set(true);
      });
  }

  private initializeSurveyCreator() {
    // Configuration française
    surveyLocalization.defaultLocale = 'fr';
    editorLocalization.currentLocale = 'fr';

    // Créer le modèle avec thème Afrik Survey
    this.surveyCreator = new SurveyCreatorModel({
      showLogicTab: true,
      showJSONEditorTab: true,
      showTranslationTab: false,
      showEmbeddedSurveyTab: false,
      showSidebar: true,
      showToolbox: true,
      showPropertyGrid: true,
      isAutoSave: false,
      haveCommercialLicense: false
    });

    // Thème orange Afrik Survey avec vos variables exactes
    this.surveyCreator.applyCreatorTheme({
      themeName: "light",
      cssVariables: {
        // 🎨 Primaire (et secondaire, unifiés en orange)
        "--sjs-primary-backcolor": "#F97316",
        "--sjs-primary-backcolor-dark": "#EA580C",
        "--sjs-primary-backcolor-light": "#FB923C",
        "--sjs-primary-background-600": "#EA580C",
        "--sjs-primary-background-500": "#F97316",
        "--sjs-primary-background-400": "#FB923C",
        "--sjs-primary-background-300": "#FF9A4D",
        "--sjs-primary-background-10":  "#F973161A",
        "--sjs-primary-foreground-500": "#FFFFFF",

        "--sjs-secondary-backcolor": "#F97316",       // 👈 pas de vert
        "--sjs-secondary-backcolor-dark": "#EA580C",  // 👈 variantes orange
        "--sjs-secondary-backcolor-light": "#FB923C",
        "--sjs-secondary-foreground": "#FFFFFF",

        // 🖼️ Arrière-plan
        "--sjs-layer-1-background-500": "#FFFFFF",
        "--sjs-layer-1-foreground-100": "#2D2D2D",
        "--sjs-layer-3-background-500": "#F6F6F6",
        "--sjs-special-background": "#F6F6F6",

        // 🔘 Boutons
        "--sjs-primary-button-background": "#F97316",
        "--sjs-primary-button-background-hover": "#EA580C",
        "--sjs-primary-button-foreground": "#FFFFFF",
        "--sjs-primary-button-corner-radius": "0.5rem",

        // 🖊️ Texte
        "--sjs-general-backcolor": "#FFFFFF",
        "--sjs-general-backcolor-dark": "#F9FAFB",
        "--sjs-general-forecolor": "#111827",
        "--sjs-general-forecolor-light": "#6B7280",
        "--sjs-general-dim-forecolor": "#9CA3AF",

        // 📋 Inputs / borders
        "--sjs-border-default": "#E0E0E0",
        "--sjs-border-light": "#F3F4F6",
        "--sjs-border-inside": "#D1D5DB",
        "--sjs-corner-radius": "0.5rem",

        // 📦 Panels / cards
        "--sjs-questionpanel-backcolor": "#FFFFFF",
        "--sjs-questionpanel-corner-radius": "1rem",
        "--sjs-shadow-small": "0 1px 2px rgba(0,0,0,0.05)",
        "--sjs-shadow-medium": "0 4px 6px rgba(0,0,0,0.1)",

        // 🔗 Liens / focus
        "--sjs-semantic-link-foreground": "#F97316",
        "--sjs-semantic-focus-outline": "#F97316",

        // ✅ États
        "--sjs-success-background": "#DCFCE7",
        "--sjs-success-foreground": "#15803D",
        "--sjs-error-background": "#FEE2E2",
        "--sjs-error-foreground": "#B91C1C",
        "--sjs-warning-background": "#FEF3C7",
        "--sjs-warning-foreground": "#B45309",

        // ✍️ Police
        "--sjs-font-family": "Arial, sans-serif"
      }
    });



    // Événements
    this.surveyCreator.onModified.add(() => {
      this.surveyDefinition.set(this.surveyCreator.JSON);
      this.updatePreview();
      this.hasUnsavedChanges.set(true);
    });

    // Template de démarrage
    this.surveyCreator.JSON = {
      title: "Nouveau sondage",
      pages: [
        {
          name: "page1",
          title: "Page 1",
          elements: [
            {
              type: "text",
              name: "nom",
              title: "Quel est votre nom ?"
            }
          ]
        }
      ],
      showProgressBar: "top",
      showQuestionNumbers: "on",
      completeText: "Terminer"
    };

    this.surveyDefinition.set(this.surveyCreator.JSON);
  }

  // NOUVEAU: Configuration des effets de ciblage
  private setupTargetingEffects() {
    this.targetingForm.valueChanges.pipe(
      takeUntil(this.destroy$),
      debounceTime(500),
      switchMap(() => this.estimateAudienceFromForm())
    ).subscribe(result => {
      if (result) {
        this.audienceEstimation.set(result);
      }
    });
  }

  private checkEditMode() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode.set(true);
      this.surveyId.set(+id);
      this.loadSurvey(+id);
    }
  }

  private loadSurvey(id: number) {
    this.isLoading.set(true);
    this.surveysService.getSurveyById(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (survey: Survey) => {
          this.currentSurvey.set(survey);
          this.populateForms(survey);
          this.isLoading.set(false);
        },
        error: (error: any) => {
          console.error('Erreur chargement sondage:', error);
          this.snackBar.open('Erreur lors du chargement', 'Fermer', { duration: 5000 });
          this.isLoading.set(false);
          this.router.navigate(['/admin/surveys']);
        }
      });
  }

  private populateForms(survey: Survey) {
    // Remplir le formulaire principal
    this.infoForm.patchValue({
      title: survey.title,
      description: survey.description,
      category: survey.category,
      estimatedDuration: survey.estimated_duration,
      maxParticipants: survey.max_participants,
      priority: survey.priority,
      xpReward: survey.xp_reward,
      pointsReward: survey.points_reward
    });

    // NOUVEAU: Remplir le formulaire de ciblage
    if ((survey as any).target_criteria) {
      const criteria = (survey as any).target_criteria;
      this.targetingForm.patchValue({
        countries: criteria.demographic_filters?.countries || [],
        age_min: criteria.demographic_filters?.age_min || 18,
        age_max: criteria.demographic_filters?.age_max || 65,
        genders: criteria.demographic_filters?.genders || [],
        education_levels: criteria.demographic_filters?.education_levels || [],
        professions: criteria.demographic_filters?.professions || [],
        min_level: criteria.behavioral_filters?.min_level || 1,
        max_level: criteria.behavioral_filters?.max_level || 50,
        min_surveys_completed: criteria.behavioral_filters?.min_surveys_completed || 0,
        last_active_days: criteria.behavioral_filters?.last_active_days || 90,
        excluded_user_ids: criteria.exclusion_filters?.exclude_user_ids || []
      });
    }

    // Charger la définition SurveyJS
    if (survey.definition) {
      this.surveyCreator.JSON = survey.definition;
      this.surveyDefinition.set(survey.definition);
      this.updatePreview();
    }
  }

  // ================================================================
  // NOUVELLES MÉTHODES POUR LE CIBLAGE
  // ================================================================

  private estimateAudienceFromForm() {
    const criteria = this.buildTargetingCriteria();

    if (!this.hasSignificantCriteria(criteria)) {
      this.audienceEstimation.set(null);
      return of(null);
    }

    this.isEstimating.set(true);

    // Si vous avez l'API d'estimation, utilisez-la
    if (this.surveysService.estimateAudience) {
      return this.surveysService.estimateAudience(
        this.currentSurvey()?.id || 0,
        criteria
      ).pipe(
        finalize(() => this.isEstimating.set(false))
      );
    } else {
      // Simulation pour test
      this.isEstimating.set(false);
      return of({
        estimated_participants: Math.floor(Math.random() * 2000) + 500,
        breakdown: {}
      });
    }
  }

  private buildTargetingCriteria(): TargetingCriteriaDto {
    const formValue = this.targetingForm.value;

    return {
      demographic_filters: {
        countries: formValue.countries?.length ? formValue.countries : undefined,
        age_min: (formValue.age_min !== null && formValue.age_min !== 18) ? formValue.age_min : undefined,
        age_max: (formValue.age_max !== null && formValue.age_max !== 65) ? formValue.age_max : undefined,
        genders: formValue.genders?.length ? formValue.genders : undefined,
        education_levels: formValue.education_levels?.length ? formValue.education_levels : undefined,
        professions: formValue.professions?.length ? formValue.professions : undefined
      },
      behavioral_filters: {
        min_level: (formValue.min_level !== null && formValue.min_level !== 1) ? formValue.min_level : undefined,
        max_level: (formValue.max_level !== null && formValue.max_level !== 50) ? formValue.max_level : undefined,
        min_surveys_completed: formValue.min_surveys_completed || undefined,
        last_active_days: (formValue.last_active_days !== null && formValue.last_active_days !== 90) ? formValue.last_active_days : undefined
      },
      exclusion_filters: {
        exclude_user_ids: this.excludedUserIds().length ? this.excludedUserIds() : undefined
      }
    };
  }

  private hasSignificantCriteria(criteria: TargetingCriteriaDto): boolean {
    const demo = criteria.demographic_filters;
    const behavioral = criteria.behavioral_filters;
    const exclusion = criteria.exclusion_filters;

    return !!(
      demo?.countries?.length ||
      demo?.genders?.length ||
      demo?.education_levels?.length ||
      demo?.professions?.length ||
      demo?.age_min !== undefined ||
      demo?.age_max !== undefined ||
      behavioral?.min_level !== undefined ||
      behavioral?.max_level !== undefined ||
      behavioral?.min_surveys_completed ||
      behavioral?.last_active_days !== undefined ||
      exclusion?.exclude_user_ids?.length
    );
  }

  calculateTotalCost(): number {
    const estimation = this.audienceEstimation();
    if (!estimation) return 0;

    const participants = estimation.estimated_participants;
    const xpReward = this.infoForm.get('xpReward')?.value || 0;
    const pointsReward = this.infoForm.get('pointsReward')?.value || 0;
    const expectedResponseRate = this.getExpectedResponseRate() / 100;

    return Math.ceil(participants * expectedResponseRate * (xpReward + pointsReward));
  }

  getExpectedResponseRate(): number {
    return 25; // Taux de base 25%
  }

  addExcludedUser(event: any) {
    const value = (event.value || '').trim();
    if (value) {
      const userId = parseInt(value, 10);
      if (!isNaN(userId) && !this.excludedUserIds().includes(userId)) {
        this.excludedUserIds.update(ids => [...ids, userId]);
        this.targetingForm.patchValue({
          excluded_user_ids: this.excludedUserIds()
        });
      }
    }
    event.chipInput.clear();
  }

  removeExcludedUser(userId: number) {
    this.excludedUserIds.update(ids => ids.filter(id => id !== userId));
    this.targetingForm.patchValue({
      excluded_user_ids: this.excludedUserIds()
    });
  }

  getUserDisplayName(userId: number): string {
    return `Utilisateur #${userId}`;
  }

  // ================================================================
  // AUTO-SAVE
  // ================================================================

  private setupAutoSave() {
    interval(30000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (this.hasUnsavedChanges() && !this.isSaving() && this.infoValid()) {
          this.autoSave();
        }
      });
  }

  private autoSave() {
    if (this.isEditMode() && this.surveyId()) {
      const updateData = this.prepareUpdateData();
      this.surveysService.updateSurvey(this.surveyId()!, updateData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.lastSaved.set(new Date());
            this.hasUnsavedChanges.set(false);
          }
        });
    }
  }

  // ================================================================
  // PREVIEW
  // ================================================================

  private updatePreview() {
    const definition = this.surveyDefinition();
    if (definition) {
      const model = new SurveyModel(definition);
      model.locale = 'fr';

      // Appliquer le thème orange avec vos variables
      model.applyTheme({
        themeName: "light",
        colorPalette: "light",
        cssVariables: {
          "--sjs-primary-background-500": "#f97316", // Votre orange
          "--sjs-primary-foreground-500": "#ffffff"
        }
      });

      this.surveyPreviewModel.set(model);
    }
  }

  changePreviewMode(mode: 'desktop' | 'tablet' | 'mobile') {
    this.previewMode.set(mode);
  }

  getQuestionCount(): number {
    const def = this.surveyDefinition();
    if (!def || !def.pages) return 0;

    return def.pages.reduce((count: number, page: any) => {
      return count + (page.elements ? page.elements.length : 0);
    }, 0);
  }

  // ================================================================
  // SAVE & PUBLISH - MODIFIÉS POUR INCLURE LE CIBLAGE
  // ================================================================

  private prepareCreateData(): CreateSurveyDto {
    const formValue = this.infoForm.value;
    const definition = this.surveyDefinition() || { pages: [] };

    return {
      title: formValue.title,
      description: formValue.description || undefined,
      definition: definition,
      category: formValue.category || undefined,
      estimated_duration: formValue.estimatedDuration || undefined,
      max_participants: formValue.maxParticipants || undefined,
      priority: formValue.priority || undefined,
      xp_reward: formValue.xpReward || undefined,
      points_reward: formValue.pointsReward || undefined,
      // NOUVEAU: Ajouter les critères de ciblage
      target_criteria: this.buildTargetingCriteria()
    } as any;
  }

  private prepareUpdateData(): UpdateSurveyDto {
    const formValue = this.infoForm.value;

    return {
      title: formValue.title || undefined,
      description: formValue.description || undefined,
      definition: this.surveyDefinition() || undefined,
      category: formValue.category || undefined,
      estimated_duration: formValue.estimatedDuration || undefined,
      max_participants: formValue.maxParticipants || undefined,
      priority: formValue.priority || undefined,
      xp_reward: formValue.xpReward || undefined,
      points_reward: formValue.pointsReward || undefined,
      // NOUVEAU: Ajouter les critères de ciblage
      target_criteria: this.buildTargetingCriteria()
    } as any;
  }

  saveDraft() {
    if (!this.infoValid()) {
      this.snackBar.open('Veuillez corriger les erreurs dans le formulaire', 'OK', { duration: 3000 });
      return;
    }

    this.isSaving.set(true);

    const saveOperation = this.isEditMode() && this.surveyId()
      ? this.surveysService.updateSurvey(this.surveyId()!, this.prepareUpdateData())
      : this.surveysService.createSurvey(this.prepareCreateData());

    saveOperation.pipe(takeUntil(this.destroy$)).subscribe({
      next: (survey: Survey) => {
        this.lastSaved.set(new Date());
        this.hasUnsavedChanges.set(false);
        this.isSaving.set(false);

        if (!this.isEditMode()) {
          this.isEditMode.set(true);
          this.surveyId.set(survey.id);
          this.currentSurvey.set(survey);
        }

        this.snackBar.open('Sondage sauvegardé', 'OK', { duration: 3000 });
      },
      error: (error: any) => {
        console.error('Erreur sauvegarde:', error);
        this.isSaving.set(false);
        this.snackBar.open('Erreur lors de la sauvegarde', 'Fermer', { duration: 5000 });
      }
    });
  }

  publish() {
    if (!this.canPublish()) {
      this.snackBar.open('Veuillez compléter toutes les sections avant de publier', 'OK', { duration: 3000 });
      return;
    }

    this.isSaving.set(true);

    if (this.isEditMode() && this.surveyId()) {
      // Publier un sondage existant
      if (this.surveysService.publishSurvey) {
        this.surveysService.publishSurvey(this.surveyId()!)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: (survey: Survey) => {
              this.isSaving.set(false);
              this.snackBar.open('Sondage publié avec succès !', 'OK', { duration: 3000 });
              this.router.navigate(['/admin/surveys', survey.id]);
            },
            error: (error: any) => {
              console.error('Erreur publication:', error);
              this.isSaving.set(false);
              this.snackBar.open('Erreur lors de la publication', 'Fermer', { duration: 5000 });
            }
          });
      } else {
        // Fallback: mettre à jour le statut
        const updateData = { ...this.prepareUpdateData(), status: 'active' as const };
        this.surveysService.updateSurvey(this.surveyId()!, updateData)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: (survey: Survey) => {
              this.isSaving.set(false);
              this.snackBar.open('Sondage publié avec succès !', 'OK', { duration: 3000 });
              this.router.navigate(['/admin/surveys']);
            },
            error: (error: any) => {
              this.isSaving.set(false);
              this.snackBar.open('Erreur lors de la publication', 'Fermer', { duration: 5000 });
            }
          });
      }
    } else {
      // Créer puis publier
      const createData = { ...this.prepareCreateData(), status: 'active' as const };
      this.surveysService.createSurvey(createData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (survey: Survey) => {
            this.isSaving.set(false);
            this.snackBar.open('Sondage créé et publié !', 'OK', { duration: 3000 });
            this.router.navigate(['/admin/surveys']);
          },
          error: (error: any) => {
            console.error('Erreur création:', error);
            this.isSaving.set(false);
            this.snackBar.open('Erreur lors de la création', 'Fermer', { duration: 5000 });
          }
        });
    }
  }

  cancel() {
    if (this.hasUnsavedChanges()) {
      if (confirm('Vous avez des modifications non sauvegardées. Voulez-vous vraiment quitter ?')) {
        this.router.navigate(['/admin/surveys']);
      }
    } else {
      this.router.navigate(['/admin/surveys']);
    }
  }
}
