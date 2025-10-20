// ================================================================
// BADGE FORM - TYPESCRIPT
// projects/admin-app/src/app/features/rewards/components/badge-form/badge-form.component.ts
// ================================================================

import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatExpansionModule } from '@angular/material/expansion';

import {
  RewardsAdminService,
  Badge,
  CreateBadgeDto
} from '../../services/rewards-admin.service';

@Component({
  selector: 'app-badge-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatChipsModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTabsModule,
    MatExpansionModule
  ],
  templateUrl: './badge-form.component.html',
  styleUrls: ['./badge-form.component.scss']
})
export class BadgeFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private rewardsService = inject(RewardsAdminService);
  private snackBar = inject(MatSnackBar);

  // State
  loading = signal(true);
  saving = signal(false);
  isEditMode = signal(false);
  badgeId = signal<number | null>(null);

  badgeForm!: FormGroup;
  selectedIcon = signal<string>('military_tech');
  selectedColor = signal<string>('#f97316');
  uploadedImage = signal<string | null>(null);

  // Icons library
  availableIcons = [
    'military_tech', 'emoji_events', 'star', 'workspace_premium',
    'verified', 'new_releases', 'grade', 'auto_awesome',
    'loyalty', 'stars', 'diamond', 'whatshot',
    'local_fire_department', 'bolt', 'rocket_launch', 'celebration'
  ];

  // Preset colors
  presetColors = [
    '#9ca3af', // common - gray
    '#3b82f6', // rare - blue
    '#8b5cf6', // epic - purple
    '#f59e0b', // legendary - orange/gold
    '#ef4444', // red
    '#10b981', // green
    '#ec4899', // pink
    '#14b8a6'  // teal
  ];

  rarityOptions = [
    { value: 'common', label: 'Commun', color: '#9ca3af' },
    { value: 'rare', label: 'Rare', color: '#3b82f6' },
    { value: 'epic', label: 'Épique', color: '#8b5cf6' },
    { value: 'legendary', label: 'Légendaire', color: '#f59e0b' }
  ];

  // Criteria templates
  criteriaTemplates = [
    {
      name: 'Niveau requis',
      key: 'min_level',
      type: 'number',
      description: 'Niveau minimum de l\'utilisateur'
    },
    {
      name: 'Sondages complétés',
      key: 'min_surveys_completed',
      type: 'number',
      description: 'Nombre minimum de sondages terminés'
    },
    {
      name: 'Jours d\'activité',
      key: 'min_days_active',
      type: 'number',
      description: 'Nombre de jours depuis l\'inscription'
    },
    {
      name: 'Commentaires',
      key: 'min_comments',
      type: 'number',
      description: 'Nombre minimum de commentaires'
    },
    {
      name: 'Likes donnés',
      key: 'min_likes_given',
      type: 'number',
      description: 'Nombre minimum de likes donnés'
    },
    {
      name: 'Parrainages',
      key: 'min_referrals',
      type: 'number',
      description: 'Nombre minimum de filleuls'
    },
    {
      name: 'Streak connexion',
      key: 'streak_days',
      type: 'number',
      description: 'Jours de connexion consécutifs'
    }
  ];

  activeCriteria = signal<Array<{ key: string; value: number }>>([]);

  // Computed preview
  badgePreview = computed(() => ({
    name: this.badgeForm?.get('name')?.value || 'Nouveau Badge',
    description: this.badgeForm?.get('description')?.value || 'Description du badge',
    icon: this.uploadedImage() || this.selectedIcon(),
    color: this.selectedColor(),
    rarity: this.badgeForm?.get('rarity')?.value || 'common',
    xp_required: this.badgeForm?.get('xp_required')?.value || 0,
    is_active: this.badgeForm?.get('is_active')?.value ?? true
  }));

  ngOnInit(): void {
    this.initForm();
    this.checkEditMode();
  }

  private initForm(): void {
    this.badgeForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(100)]],
      description: ['', [Validators.maxLength(500)]],
      icon: ['military_tech'],
      image_url: [''],
      color: ['#f97316', Validators.required],
      xp_required: [0, [Validators.required, Validators.min(0)]],
      rarity: ['common', Validators.required],
      is_active: [true],
      sort_order: [0, [Validators.min(0)]]
    });

    // Watch rarity change to update color
    this.badgeForm.get('rarity')?.valueChanges.subscribe(rarity => {
      const option = this.rarityOptions.find(r => r.value === rarity);
      if (option) {
        this.selectedColor.set(option.color);
        this.badgeForm.patchValue({ color: option.color }, { emitEvent: false });
      }
    });
  }

  private checkEditMode(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode.set(true);
      this.badgeId.set(+id);
      this.loadBadge(+id);
    } else {
      this.loading.set(false);
    }
  }

  private loadBadge(id: number): void {
    this.loading.set(true);
    this.rewardsService.getBadgeById(id).subscribe({
      next: (badge) => {
        this.badgeForm.patchValue({
          name: badge.name,
          description: badge.description,
          icon: badge.icon,
          image_url: badge.image_url,
          color: badge.color,
          xp_required: badge.xp_required,
          rarity: badge.rarity,
          is_active: badge.is_active,
          sort_order: badge.sort_order
        });

        this.selectedIcon.set(badge.icon || 'military_tech');
        this.selectedColor.set(badge.color || '#f97316');
        if (badge.image_url) {
          this.uploadedImage.set(badge.image_url);
        }

        // Load criteria
        if (badge.criteria && typeof badge.criteria === 'object') {
          const criteria = Object.entries(badge.criteria).map(([key, value]) => ({
            key,
            value: value as number
          }));
          this.activeCriteria.set(criteria);
        }

        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error loading badge:', error);
        this.snackBar.open('Erreur lors du chargement du badge', 'Fermer', {
          duration: 3000
        });
        this.router.navigate(['/rewards/badges']);
      }
    });
  }

  selectIcon(icon: string): void {
    this.selectedIcon.set(icon);
    this.badgeForm.patchValue({ icon });
    this.uploadedImage.set(null); // Clear uploaded image
  }

  selectColor(color: string): void {
    this.selectedColor.set(color);
    this.badgeForm.patchValue({ color });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];

      // Validate file
      if (!file.type.startsWith('image/')) {
        this.snackBar.open('Veuillez sélectionner une image', 'Fermer', {
          duration: 3000
        });
        return;
      }

      if (file.size > 2 * 1024 * 1024) { // 2MB limit
        this.snackBar.open('L\'image ne doit pas dépasser 2MB', 'Fermer', {
          duration: 3000
        });
        return;
      }

      // Read file
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        this.uploadedImage.set(dataUrl);
        this.badgeForm.patchValue({ image_url: dataUrl });
      };
      reader.readAsDataURL(file);
    }
  }

  clearImage(): void {
    this.uploadedImage.set(null);
    this.badgeForm.patchValue({ image_url: '' });
  }

  addCriterion(template: any): void {
    const exists = this.activeCriteria().find(c => c.key === template.key);
    if (!exists) {
      this.activeCriteria.set([...this.activeCriteria(), { key: template.key, value: 1 }]);
    }
  }

  removeCriterion(key: string): void {
    this.activeCriteria.set(this.activeCriteria().filter(c => c.key !== key));
  }

  updateCriterionValue(key: string, value: number): void {
    const criteria = this.activeCriteria().map(c =>
      c.key === key ? { ...c, value } : c
    );
    this.activeCriteria.set(criteria);
  }

  getCriterionLabel(key: string): string {
    const template = this.criteriaTemplates.find(t => t.key === key);
    return template?.name || key;
  }

  onSubmit(): void {
    if (this.badgeForm.invalid) {
      this.snackBar.open('Veuillez remplir tous les champs requis', 'Fermer', {
        duration: 3000
      });
      return;
    }

    this.saving.set(true);

    // Build criteria object
    const criteria: any = {};
    this.activeCriteria().forEach(c => {
      criteria[c.key] = c.value;
    });

    const badgeData: CreateBadgeDto = {
      ...this.badgeForm.value,
      criteria: Object.keys(criteria).length > 0 ? criteria : undefined
    };

    const request$ = this.isEditMode()
      ? this.rewardsService.updateBadge(this.badgeId()!, badgeData)
      : this.rewardsService.createBadge(badgeData);

    request$.subscribe({
      next: () => {
        this.snackBar.open(
          this.isEditMode() ? 'Badge modifié avec succès' : 'Badge créé avec succès',
          'OK',
          { duration: 2000 }
        );
        this.router.navigate(['/rewards/badges']);
      },
      error: (error) => {
        console.error('Error saving badge:', error);
        this.snackBar.open(
          'Erreur lors de l\'enregistrement du badge',
          'Fermer',
          { duration: 3000 }
        );
        this.saving.set(false);
      }
    });
  }

  cancel(): void {
    if (this.badgeForm.dirty) {
      if (confirm('Voulez-vous vraiment quitter ? Les modifications non enregistrées seront perdues.')) {
        this.router.navigate(['/rewards/badges']);
      }
    } else {
      this.router.navigate(['/rewards/badges']);
    }
  }

  getRarityColor(rarity: string): string {
    return this.rewardsService.getRarityColor(rarity);
  }

  getRarityLabel(rarity: string): string {
    return this.rewardsService.getRarityLabel(rarity);
  }

  // Ajoutez cette méthode dans la classe (après getCriterionLabel par exemple)
  isCriterionActive(templateKey: string): boolean {
    return this.activeCriteria().some(c => c.key === templateKey);
  }

}
