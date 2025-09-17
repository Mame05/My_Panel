// ================================================================
// RULES COMPONENT - SECURITY MODULE
// ================================================================
// Fichier: projects/admin-app/src/app/features/security/rules/rules.component.ts

import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatBadgeModule } from '@angular/material/badge';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatSliderModule } from '@angular/material/slider';
import {SecurityService} from '@services/security/security.service';



interface FraudRule {
  id: number;
  name: string;
  description: string;
  rule_type: string;
  config: any;
  threshold: number;
  penalty_score: number;
  is_active: boolean;
  priority: number;
  created_at: string;
  updated_at: string;
}

@Component({
  selector: 'app-rules',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatBadgeModule,
    MatSnackBarModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatExpansionModule,
    MatSliderModule
  ],
  templateUrl: './rules.component.html',
  styleUrls: ['./rules.component.scss']
})
export class RulesComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private securityService = inject(SecurityService);
  private snackBar = inject(MatSnackBar);
  private fb = inject(FormBuilder);
  private dialog = inject(MatDialog);

  // État
  isLoading = signal(false);
  editMode = signal(false);
  selectedRule = signal<FraudRule | null>(null);

  // Données
  rules = signal<FraudRule[]>([]);
  activeRulesCount = signal(0);

  // Formulaire
  ruleForm!: FormGroup;

  // Types de règles disponibles
  ruleTypes = [
    { value: 'ip_limit', label: 'Limite IP', icon: 'router' },
    { value: 'device_limit', label: 'Limite Appareil', icon: 'devices' },
    { value: 'email_pattern', label: 'Pattern Email', icon: 'email' },
    { value: 'registration_velocity', label: 'Vitesse Inscription', icon: 'speed' },
    { value: 'geo_restriction', label: 'Restriction Géo', icon: 'location_on' },
    { value: 'time_restriction', label: 'Restriction Horaire', icon: 'schedule' },
    { value: 'user_behavior', label: 'Comportement Utilisateur', icon: 'psychology' }
  ];

  ngOnInit(): void {
    this.initializeForm();
    this.loadRules();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm(): void {
    this.ruleForm = this.fb.group({
      name: ['', Validators.required],
      description: ['', Validators.required],
      rule_type: ['ip_limit', Validators.required],
      threshold: [1, [Validators.required, Validators.min(0), Validators.max(100)]],
      penalty_score: [0.5, [Validators.required, Validators.min(0), Validators.max(1)]],
      priority: [0, [Validators.required, Validators.min(0)]],
      is_active: [true],
      config: this.fb.group({
        max_attempts: [5],
        time_window: [3600],
        block_duration: [86400],
        patterns: [''],
        countries: [''],
        start_time: [''],
        end_time: ['']
      })
    });
  }

  private loadRules(): void {
    this.isLoading.set(true);

    this.securityService.getFraudRules()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (rules) => {
          this.rules.set(rules || []);
          this.updateActiveCount();
        },
        error: (error) => {
          this.snackBar.open('Erreur lors du chargement des règles', 'OK', { duration: 3000 });
        },
        complete: () => this.isLoading.set(false)
      });
  }

  private updateActiveCount(): void {
    const active = this.rules().filter(r => r.is_active).length;
    this.activeRulesCount.set(active);
  }

  createRule(): void {
    this.editMode.set(true);
    this.selectedRule.set(null);
    this.ruleForm.reset({
      is_active: true,
      rule_type: 'ip_limit',
      threshold: 1,
      penalty_score: 0.5,
      priority: 0
    });
  }

  editRule(rule: FraudRule): void {
    this.editMode.set(true);
    this.selectedRule.set(rule);
    this.ruleForm.patchValue({
      name: rule.name,
      description: rule.description,
      rule_type: rule.rule_type,
      threshold: rule.threshold,
      penalty_score: rule.penalty_score,
      priority: rule.priority,
      is_active: rule.is_active,
      config: rule.config || {}
    });
  }

  saveRule(): void {
    if (this.ruleForm.invalid) {
      this.snackBar.open('Veuillez remplir tous les champs requis', 'OK', { duration: 3000 });
      return;
    }

    const ruleData = this.ruleForm.value;
    const rule = this.selectedRule();

    const save$ = rule
      ? this.securityService.updateFraudRule(rule.id, ruleData)
      : this.securityService.createFraudRule(ruleData);

    save$.subscribe({
      next: () => {
        this.snackBar.open(
          rule ? 'Règle mise à jour' : 'Règle créée',
          'OK',
          { duration: 2000 }
        );
        this.cancelEdit();
        this.loadRules();
      },
      error: () => {
        this.snackBar.open('Erreur lors de la sauvegarde', 'OK', { duration: 3000 });
      }
    });
  }

  cancelEdit(): void {
    this.editMode.set(false);
    this.selectedRule.set(null);
    this.ruleForm.reset();
  }

  toggleRuleStatus(rule: FraudRule): void {
    const updatedRule = { ...rule, is_active: !rule.is_active };

    this.securityService.updateFraudRule(rule.id, { is_active: !rule.is_active })
      .subscribe({
        next: () => {
          this.snackBar.open(
            rule.is_active ? 'Règle désactivée' : 'Règle activée',
            'OK',
            { duration: 2000 }
          );
          this.loadRules();
        },
        error: () => {
          this.snackBar.open('Erreur lors de la mise à jour', 'OK', { duration: 3000 });
        }
      });
  }

  deleteRule(rule: FraudRule): void {
    if (confirm(`Êtes-vous sûr de vouloir supprimer la règle "${rule.name}" ?`)) {
      // TODO: Implémenter l'API de suppression
      this.snackBar.open('Suppression en cours de développement', 'OK', { duration: 3000 });
    }
  }

  getRuleTypeIcon(type: string): string {
    const ruleType = this.ruleTypes.find(t => t.value === type);
    return ruleType?.icon || 'rule';
  }

  getRuleTypeLabel(type: string): string {
    const ruleType = this.ruleTypes.find(t => t.value === type);
    return ruleType?.label || type;
  }

  getPriorityColor(priority: number): string {
    if (priority >= 80) return 'warn';
    if (priority >= 50) return 'accent';
    if (priority >= 20) return 'primary';
    return '';
  }
}
