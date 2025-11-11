// projects/admin-app/src/app/features/surveys/survey-edit/survey-edit.component.ts

import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import {Subject, takeUntil, debounceTime, interval, switchMap, finalize, of, forkJoin, tap, catchError} from 'rxjs';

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
import { MatExpansionModule } from '@angular/material/expansion';
import { MatTooltipModule } from '@angular/material/tooltip';

// SurveyJS
import { SurveyCreatorModel, editorLocalization } from 'survey-creator-core';
import { SurveyCreatorModule } from 'survey-creator-angular';
import { Model as SurveyModel, surveyLocalization } from 'survey-core';
import { SurveyModule } from 'survey-angular-ui';

// Services
import {
  SurveysService,
  Survey,
  CreateSurveyDto,
  UpdateSurveyDto,
  TargetingCriteriaDto,
  ReferenceDataService,
  Country,
  Category,
  Profession,
  EducationLevel,
  Region,
  City
} from 'shared-services';

import 'survey-creator-core/i18n/french';
import 'survey-core/i18n/french';

// Après les imports Material et avant SurveyJS
import { SurveyImageUploadComponent } from '../components/survey-image-upload.component';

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
    MatExpansionModule,
    MatTooltipModule,
    SurveyCreatorModule,
    SurveyModule,
    SurveyImageUploadComponent,  // ✅ AJOUTER ICI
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
  private refDataService = inject(ReferenceDataService);
  private snackBar = inject(MatSnackBar);

  // Signals d'état
  isEditMode = signal(false);
  surveyId = signal<number | null>(null);
  currentSurvey = signal<Survey | null>(null);
  isLoading = signal(false);
  isSaving = signal(false);
  lastSaved = signal<Date | null>(null);
  hasUnsavedChanges = signal(false);
  selectedTab = 0;
  previewMode = signal<'desktop' | 'tablet' | 'mobile'>('desktop');

  // ✅ NOUVEAUX SIGNALS POUR LES IMAGES
  coverImageUrl = signal<string | null>(null);
  isUploadingImage = signal(false);


  // Signals de ciblage
  audienceEstimation = signal<any>(null);
  isEstimating = signal(false);
  excludedUserIds = signal<number[]>([]);

  // Forms
  infoForm!: FormGroup;
  targetingForm!: FormGroup;
  surveyCreator!: SurveyCreatorModel;
  surveyPreviewModel = signal<SurveyModel | null>(null);
  surveyDefinition = signal<any>(null);

  // ✅ CORRECTIONS: Validations simplifiées
  infoValid = computed(() => this.infoForm?.valid || false);

  questionsValid = computed(() => {
    const def = this.surveyDefinition();
    if (!def || !def.title || def.title.trim() === '') return false;
    if (!def.pages || def.pages.length === 0) return false;
    return def.pages.some((page: any) => page.elements && page.elements.length > 0);
  });

  targetingValid = computed(() => true); // ✅ Toujours valide (optionnel)
  canPublish = computed(() => this.infoValid() && this.questionsValid());

  // Données référentielles (SIGNALS)
  availableCountries = signal<Country[]>([]);
  availableCategories = signal<Category[]>([]);
  availableProfessions = signal<Profession[]>([]);
  availableEducationLevels = signal<EducationLevel[]>([]);
  availableRegions = signal<Region[]>([]);
  availableCities = signal<City[]>([]);  // ✅ AJOUTER

  // ✅ AJOUTER CES 2 SIGNAUX POUR SUIVRE LES VALEURS DU FORMULAIRE
  selectedCountries = signal<number[]>([]);
  selectedRegions = signal<number[]>([]);



  // ✅ NOUVEAU computed - Utilise le signal selectedCountries
  filteredRegions = computed(() => {
    const selectedCountries = this.selectedCountries();  // ✅ Lit le signal

    console.log('🔍 COMPUTED filteredRegions - Pays:', selectedCountries);

    if (selectedCountries.length === 0) {
      console.log('⚠️ Aucun pays → Retourne []');
      return [];
    }

    const filtered = this.availableRegions().filter(region =>
      selectedCountries.includes(region.country_id)
    );

    console.log('✅ Régions filtrées:', filtered.length);
    return filtered;
  });

  // ✅ NOUVEAU computed - Utilise le signal selectedRegions
  filteredCities = computed(() => {
    const selectedRegions = this.selectedRegions();  // ✅ Lit le signal

    console.log('🔍 COMPUTED filteredCities - Régions:', selectedRegions);

    if (selectedRegions.length === 0) {
      console.log('⚠️ Aucune région → Retourne []');
      return [];
    }

    const filtered = this.availableCities().filter(city =>
      selectedRegions.includes(city.region_id)
    );

    console.log('✅ Villes filtrées:', filtered.length);
    return filtered;
  });

  /**
   * Regroupe les régions filtrées par pays
   * Utilisé pour afficher les régions groupées dans le dropdown
   */
  regionsByCountry = computed(() => {
    const regions = this.filteredRegions();

    // Grouper par pays
    const grouped = new Map<number, {
      countryId: number;
      countryName: string;
      regions: Region[];
    }>();

    regions.forEach(region => {
      const countryId = region.country_id;
      const countryName = region.country?.name || 'Inconnu';

      if (!grouped.has(countryId)) {
        grouped.set(countryId, {
          countryId,
          countryName,
          regions: []
        });
      }

      grouped.get(countryId)!.regions.push(region);
    });

    // Convertir en tableau et trier par nom de pays
    return Array.from(grouped.values()).sort((a, b) =>
      a.countryName.localeCompare(b.countryName)
    );
  });

  /**
   * Regroupe les villes filtrées par région
   * Utilisé pour afficher les villes groupées dans le dropdown
   */
  citiesByRegion = computed(() => {
    const cities = this.filteredCities();

    // Grouper par région
    const grouped = new Map<number, {
      regionId: number;
      regionName: string;
      cities: City[];
    }>();

    cities.forEach(city => {
      const regionId = city.region_id;
      const regionName = city.region?.name || 'Inconnu';

      if (!grouped.has(regionId)) {
        grouped.set(regionId, {
          regionId,
          regionName,
          cities: []
        });
      }

      grouped.get(regionId)!.cities.push(city);
    });

    // Convertir en tableau et trier par nom de région
    return Array.from(grouped.values()).sort((a, b) =>
      a.regionName.localeCompare(b.regionName)
    );
  });


  // Données fixes
  availableGenders = [
    { value: 'male', label: 'Homme', icon: 'male' },      // ✅ Changé M → male
    { value: 'female', label: 'Femme', icon: 'female' }   // ✅ Changé F → female
  ];

  ngOnInit() {
    console.log('=== NGONINIT START ===');

    this.initializeForms(); // ✅ DOIT être en premier
    console.log('Forms initialized');

    this.loadReferenceData();
    console.log('Loading reference data...');

    this.initializeSurveyCreator();
    console.log('Survey creator initialized');

    this.checkEditMode();
    this.setupAutoSave();
    this.setupTargetingEffects();

    console.log('=== NGONINIT END ===');
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadReferenceData() {
    this.isLoading.set(true);

    forkJoin({
      countries: this.refDataService.getCountries(),
      categories: this.refDataService.getCategories(),
      professions: this.refDataService.getProfessions(),
      educationLevels: this.refDataService.getEducationLevels(),
      regions: this.refDataService.getAllRegions(),
      cities: this.refDataService.getCities()  // ✅ AJOUTER
    }).pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.availableCountries.set(data.countries);
          this.availableCategories.set(data.categories);
          this.availableProfessions.set(data.professions);
          this.availableEducationLevels.set(data.educationLevels);
          this.availableRegions.set(data.regions);
          this.availableCities.set(data.cities);  // ✅ AJOUTER
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Erreur chargement données référentielles:', error);
          this.snackBar.open('Erreur lors du chargement des données', 'Fermer', { duration: 5000 });
          this.isLoading.set(false);
        }
      });
  }

  private initializeForms() {
    console.log('Initializing forms...');

    this.infoForm = this.fb.group({
      category_id: [1],
      estimatedDuration: [10, [Validators.min(1)]],
      maxParticipants: [1000, [Validators.min(10)]],
      xpReward: [20, [Validators.min(5)]],
      pointsReward: [100, [Validators.min(10)]]
    });

    this.targetingForm = this.fb.group({
      countries: [[] as number[]],
      regions: [[] as number[]],
      city_ids: [[] as number[]],
      age_min: [18],
      age_max: [65],
      genders: [[] as string[]],
      education_levels: [[] as string[]],
      professions: [[] as string[]],
      min_level: [1],
      max_level: [100],
      excluded_user_ids: [[] as number[]]
    });

    // ✅ AJOUTER : Synchroniser les FormControls avec les signals
    // Quand countries change, mettre à jour le signal selectedCountries
    this.targetingForm.get('countries')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((countries: number[]) => {
        console.log('🔄 Countries changed:', countries);
        this.selectedCountries.set(countries || []);

        // Reset régions et villes
        this.targetingForm.patchValue({
          regions: [],
          city_ids: []
        }, { emitEvent: false });

        this.selectedRegions.set([]);
      });

    // ✅ AJOUTER : Quand regions change, mettre à jour le signal selectedRegions
    this.targetingForm.get('regions')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((regions: number[]) => {
        console.log('🔄 Regions changed:', regions);
        this.selectedRegions.set(regions || []);

        // Reset villes
        this.targetingForm.patchValue({
          city_ids: []
        }, { emitEvent: false });
      });

    // Value changes listeners (EXISTANTS - GARDER)
    this.infoForm.valueChanges
      .pipe(takeUntil(this.destroy$), debounceTime(500))
      .subscribe(() => this.hasUnsavedChanges.set(true));

    this.targetingForm.valueChanges
      .pipe(takeUntil(this.destroy$), debounceTime(500))
      .subscribe(() => this.hasUnsavedChanges.set(true));
  }


  private initializeSurveyCreator() {
    surveyLocalization.defaultLocale = 'fr';
    editorLocalization.currentLocale = 'fr';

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

    this.surveyCreator.applyCreatorTheme({
      themeName: "light",
      cssVariables: {
        "--sjs-primary-backcolor": "#F97316",
        "--sjs-primary-backcolor-dark": "#EA580C",
        "--sjs-primary-backcolor-light": "#FB923C",
        "--sjs-primary-foreground-500": "#FFFFFF",
      }
    });

    this.surveyCreator.onModified.add(() => {
      this.surveyDefinition.set(this.surveyCreator.JSON);
      this.updatePreview();
      this.hasUnsavedChanges.set(true);
    });

    this.surveyCreator.JSON = {
      title: "Nouveau sondage",
      description: "Décrivez votre sondage ici",
      pages: [{
        name: "page1",
        title: "Page 1",
        elements: [{
          type: "text",
          name: "question1",
          title: "Votre première question ?"
        }]
      }],
      showProgressBar: "top",
      showQuestionNumbers: "on",
      completeText: "Terminer"
    };

    this.surveyDefinition.set(this.surveyCreator.JSON);
  }

  private setupTargetingEffects() {
    console.log('🔧 Setting up targeting effects...');

    this.targetingForm.valueChanges.pipe(
      takeUntil(this.destroy$),
      debounceTime(500),
      tap(() => console.log('🔄 Targeting form changed, estimating...')),
      switchMap(() => this.estimateAudienceFromForm())
    ).subscribe(result => {
      console.log('📊 Estimation result received:', result);
      if (result) {
        this.audienceEstimation.set(result);
      } else {
        console.log('⚠️ No result, keeping current estimation');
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
    console.log(survey);

    // Info form
    this.infoForm.patchValue({
      category_id: (survey as any).category_id || null,
      estimatedDuration: survey.estimated_duration,
      maxParticipants: survey.max_participants,
      xpReward: survey.xp_reward,
      pointsReward: survey.points_reward
    });

    // Image de couverture
    if ((survey as any).cover_image_url) {
      this.coverImageUrl.set((survey as any).cover_image_url);
    }

    // Targeting
    if ((survey as any).target_criteria) {
      const criteria = (survey as any).target_criteria;
      const demo = criteria.demographic_filters || {};
      const behavioral = criteria.behavioral_filters || {};

      const countries = demo.countries || [];
      const regions = demo.regions || [];
      const cityIds = demo.city_ids || [];

      // ✅ IMPORTANT : Initialiser les signaux AVANT patchValue
      this.selectedCountries.set(countries);
      this.selectedRegions.set(regions);

      this.targetingForm.patchValue({
        countries: countries,
        regions: regions,
        city_ids: cityIds,
        age_min: demo.age_min || 18,
        age_max: demo.age_max || 65,
        genders: demo.genders || [],
        education_levels: demo.education_levels || [],
        professions: demo.professions || [],
        min_level: behavioral.min_level || 1,
        max_level: behavioral.max_level || 100,
        excluded_user_ids: criteria.exclusion_filters?.exclude_user_ids || []
      });
    }

    // Survey definition
    if (survey.definition) {
      this.surveyCreator.JSON = survey.definition;
      this.surveyDefinition.set(survey.definition);
      this.updatePreview();
    }
  }

  private estimateAudienceFromForm() {
    const criteria = this.buildTargetingCriteria();

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📊 ESTIMATION D\'AUDIENCE');
    console.log('📊 Critères:', criteria);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    if (!criteria) {
      console.log('⚠️ Pas de critères, skip estimation');
      this.audienceEstimation.set(null);
      return of(null);
    }

    this.isEstimating.set(true);

    return this.surveysService.estimateAudience(criteria).pipe(
      tap(result => {
        console.log('✅ Résultat estimation:', result);
        if (result) {
          console.log(`  → ${result.estimated_participants} utilisateurs éligibles`);
        }
      }),
      catchError(error => {
        console.error('❌ Erreur estimation:', error);
        this.snackBar.open(
          'Erreur lors de l\'estimation de l\'audience',
          'Fermer',
          { duration: 5000 }
        );
        return of(null);
      }),
      finalize(() => this.isEstimating.set(false))
    );
  }

  // ✅ CORRECTION: buildTargetingCriteria retourne undefined si vide
  private buildTargetingCriteria(): TargetingCriteriaDto | undefined {
    const formValue = this.targetingForm.value;

    console.log('🔧 buildTargetingCriteria - Form values:', formValue);

    // Construire les filtres (toujours, même s'ils sont vides)
    const criteria: TargetingCriteriaDto = {
      demographic_filters: {},
      behavioral_filters: {},
      exclusion_filters: {}
    };

    // ✅ FILTRES DÉMOGRAPHIQUES
    if (formValue.countries?.length) {
      criteria.demographic_filters!.countries = formValue.countries;
    }

    if (formValue.regions?.length) {
      criteria.demographic_filters!.regions = formValue.regions;
    }

    if (formValue.city_ids?.length) {
      criteria.demographic_filters!.city_ids = formValue.city_ids;
    }

    if (formValue.genders?.length) {
      criteria.demographic_filters!.genders = formValue.genders;
    }

    // ✅ ÂGE : Inclure même si valeurs par défaut (18-65)
    if (formValue.age_min !== null && formValue.age_min !== undefined) {
      criteria.demographic_filters!.age_min = formValue.age_min;
    }

    if (formValue.age_max !== null && formValue.age_max !== undefined) {
      criteria.demographic_filters!.age_max = formValue.age_max;
    }

    if (formValue.education_levels?.length) {
      criteria.demographic_filters!.education_levels = formValue.education_levels;
    }

    if (formValue.professions?.length) {
      criteria.demographic_filters!.professions = formValue.professions;
    }

    // ✅ FILTRES COMPORTEMENTAUX
    if (formValue.min_level !== null && formValue.min_level !== undefined) {
      criteria.behavioral_filters!.min_level = formValue.min_level;
    }

    if (formValue.max_level !== null && formValue.max_level !== undefined) {
      criteria.behavioral_filters!.max_level = formValue.max_level;
    }

    // ✅ EXCLUSIONS
    if (this.excludedUserIds().length > 0) {
      criteria.exclusion_filters!.exclude_user_ids = this.excludedUserIds();
    }

    // ✅ VÉRIFIER SI ON A AU MOINS UN FILTRE
    const hasFilters =
      Object.keys(criteria.demographic_filters || {}).length > 0 ||
      Object.keys(criteria.behavioral_filters || {}).length > 0 ||
      Object.keys(criteria.exclusion_filters || {}).length > 0;

    console.log('✅ Critères construits:', criteria);
    console.log('✅ hasFilters:', hasFilters);

    // ✅ TOUJOURS RETOURNER LES CRITÈRES (même vides = tous les users)
    return criteria;

    // ❌ NE PAS FAIRE : return hasFilters ? criteria : undefined;
    // Car undefined = pas d'estimation
  }

  calculateTotalCost(): number {
    const estimation = this.audienceEstimation();
    if (!estimation) return 0;

    const participants = estimation.estimated_participants;
    const pointsReward = this.infoForm.get('pointsReward')?.value || 0;

    return Math.ceil(participants * pointsReward);
  }

  addExcludedUser(event: any) {
    const value = (event.value || '').trim();
    if (value) {
      const userId = parseInt(value, 10);
      if (!isNaN(userId) && !this.excludedUserIds().includes(userId)) {
        this.excludedUserIds.update(ids => [...ids, userId]);
        this.targetingForm.patchValue({ excluded_user_ids: this.excludedUserIds() });
      }
    }
    event.chipInput.clear();
  }

  removeExcludedUser(userId: number) {
    this.excludedUserIds.update(ids => ids.filter(id => id !== userId));
    this.targetingForm.patchValue({ excluded_user_ids: this.excludedUserIds() });
  }

  getUserDisplayName(userId: number): string {
    return `Utilisateur #${userId}`;
  }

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

  private updatePreview() {
    const definition = this.surveyDefinition();
    if (definition) {
      const model = new SurveyModel(definition);
      model.locale = 'fr';
      model.applyTheme({
        themeName: "light",
        colorPalette: "light",
        cssVariables: {
          "--sjs-primary-background-500": "#f97316",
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

  // ✅ CORRECTION: prepareCreateData sans title/description
  private prepareCreateData(): CreateSurveyDto {
    const formValue = this.infoForm.value;
    const definition = this.surveyDefinition() || { pages: [] };

    return {
      definition: definition,
      category_id: formValue.category_id || undefined,
      estimated_duration: formValue.estimatedDuration || undefined,
      max_participants: formValue.maxParticipants || undefined,
      xp_reward: formValue.xpReward || undefined,
      points_reward: formValue.pointsReward || undefined,
      target_criteria: this.buildTargetingCriteria()
    };
  }

  // ✅ CORRECTION: prepareUpdateData sans title/description
  private prepareUpdateData(): UpdateSurveyDto {
    return {
      definition: this.surveyDefinition() || undefined,
      category_id: this.infoForm.get('category_id')?.value || undefined,
      estimated_duration: this.infoForm.get('estimatedDuration')?.value || undefined,
      max_participants: this.infoForm.get('maxParticipants')?.value || undefined,
      xp_reward: this.infoForm.get('xpReward')?.value || undefined,
      points_reward: this.infoForm.get('pointsReward')?.value || undefined,
      target_criteria: this.buildTargetingCriteria()
    };
  }

  saveDraft() {
    console.log('=== DÉBOGAGE SAVEDRAFT ===');
    console.log('infoForm exists:', !!this.infoForm);

    if (!this.infoForm) {
      console.error('infoForm n\'existe pas encore!');
      this.snackBar.open('Erreur: Formulaire non initialisé', 'OK', { duration: 3000 });
      return;
    }

    console.log('infoForm.valid:', this.infoForm.valid);
    console.log('infoForm.value:', this.infoForm.value);

    // Afficher l'état de chaque contrôle
    Object.keys(this.infoForm.controls).forEach(key => {
      const control = this.infoForm.get(key);
      console.log(`${key}:`, {
        value: control?.value,
        valid: control?.valid,
        errors: control?.errors,
        touched: control?.touched
      });
    });

    // Marquer tous les champs comme touchés pour afficher les erreurs
    Object.keys(this.infoForm.controls).forEach(key => {
      this.infoForm.get(key)?.markAsTouched();
    });

    if (!this.infoForm.valid) {
      const invalidFields: string[] = [];
      Object.keys(this.infoForm.controls).forEach(key => {
        const control = this.infoForm.get(key);
        if (control?.invalid) {
          invalidFields.push(key);
        }
      });

      console.error('Champs invalides:', invalidFields);

      this.snackBar.open(
        `Champs invalides: ${invalidFields.join(', ')}`,
        'OK',
        { duration: 5000 }
      );

      // Aller à l'onglet Informations pour voir l'erreur
      this.selectedTab = 0;
      return;
    }

    console.log('Validation OK, préparation des données...');

    this.isSaving.set(true);

    try {
      const data = this.prepareCreateData();
      console.log('Données préparées:', data);

      const saveOperation = this.isEditMode() && this.surveyId()
        ? this.surveysService.updateSurvey(this.surveyId()!, this.prepareUpdateData())
        : this.surveysService.createSurvey(data);

      saveOperation.pipe(takeUntil(this.destroy$)).subscribe({
        next: (survey: Survey) => {
          console.log('Sondage sauvegardé:', survey);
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
        error: (error) => {
          console.error('Erreur sauvegarde:', error);
          this.isSaving.set(false);
          this.snackBar.open(
            error?.error?.message || 'Erreur lors de la sauvegarde',
            'Fermer',
            { duration: 5000 }
          );
        }
      });
    } catch (error) {
      console.error('Erreur préparation données:', error);
      this.isSaving.set(false);
      this.snackBar.open('Erreur lors de la préparation des données', 'Fermer', { duration: 5000 });
    }
  }

  publish() {
    if (!this.canPublish()) {
      this.snackBar.open('Veuillez compléter toutes les sections', 'OK', { duration: 3000 });
      return;
    }

    this.isSaving.set(true);

    if (this.isEditMode() && this.surveyId()) {
      this.surveysService.publishSurvey(this.surveyId()!)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            this.snackBar.open('Sondage publié !', 'OK', { duration: 3000 });
            this.router.navigate(['/admin/surveys']);
          },
          error: () => {
            this.isSaving.set(false);
            this.snackBar.open('Erreur publication', 'Fermer', { duration: 5000 });
          }
        });
    } else {
      const createData: any = { ...this.prepareCreateData(), status: 'active' };
      this.surveysService.createSurvey(createData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            this.snackBar.open('Sondage publié !', 'OK', { duration: 3000 });
            this.router.navigate(['/admin/surveys']);
          },
          error: () => {
            this.isSaving.set(false);
            this.snackBar.open('Erreur création', 'Fermer', { duration: 5000 });
          }
        });
    }
  }

  cancel() {
    if (this.hasUnsavedChanges()) {
      if (confirm('Modifications non sauvegardées. Quitter ?')) {
        this.router.navigate(['/admin/surveys']);
      }
    } else {
      this.router.navigate(['/admin/surveys']);
    }
  }




  /**
   * Callback quand l'image de couverture est uploadée
   */
  onCoverImageUploaded(event: { url: string; urls: any }) {
    console.log('✅ Cover image uploaded:', event);
    this.coverImageUrl.set(event.url);
    this.hasUnsavedChanges.set(true);

    this.snackBar.open('Image de couverture ajoutée !', 'OK', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom'
    });
  }

  /**
   * Callback quand l'image de couverture est supprimée
   */
  onCoverImageDeleted() {
    console.log('✅ Cover image deleted');
    this.coverImageUrl.set(null);
    this.hasUnsavedChanges.set(true);

    this.snackBar.open('Image de couverture supprimée', 'OK', {
      duration: 3000
    });
  }

  /**
   * Vérifier si on peut uploader une image (survey doit exister)
   */
  canUploadImage(): boolean {
    return this.isEditMode() && this.surveyId() !== null;
  }


}
