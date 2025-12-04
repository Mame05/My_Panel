// ===== apps/admin-app/src/app/features/settings/components/sms-settings/sms-settings.component.ts =====
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import {FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators} from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import {
  SmsSettingsService,
  SmsSettings,
  SmsLog,
  SmsStats,
  UpdateSmsSettingsDto
} from 'shared-services/lib/reference-data/sms-settings.service';

// ============================================================================
// INTERFACES LOCALES
// ============================================================================

interface CountrySender {
  code: string;
  country: string;
  sender: string;
}

// ============================================================================
// COMPOSANT PRINCIPAL
// ============================================================================

@Component({
  selector: 'app-sms-settings',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatTabsModule,
    MatTableModule,
    MatPaginatorModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatDialogModule,
    MatTooltipModule,
    MatDividerModule,
    FormsModule
  ],
  templateUrl: './sms-settings.component.html',
  styleUrls: ['./sms-settings.component.scss']
})
export class SmsSettingsComponent implements OnInit {
  private readonly smsService = inject(SmsSettingsService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  // État
  loading = signal(false);
  saving = signal(false);
  testing = signal(false);
  settings = signal<SmsSettings | null>(null);
  stats = signal<SmsStats | null>(null);
  logs = signal<SmsLog[]>([]);
  logsTotal = signal(0);
  logsPage = signal(1);
  logsPageSize = signal(20);

  // Formulaires
  generalForm!: FormGroup;
  lamForm!: FormGroup;
  afriksmsForm!: FormGroup;
  testForm!: FormGroup;

  // Mapping pays
  countryCodes: CountrySender[] = [
    { code: '221', country: 'Sénégal', sender: '' },
    { code: '225', country: 'Côte d\'Ivoire', sender: '' },
    { code: '228', country: 'Togo', sender: '' },
    { code: '223', country: 'Mali', sender: '' },
    { code: '229', country: 'Bénin', sender: '' },
    { code: '226', country: 'Burkina Faso', sender: '' },
    { code: '224', country: 'Guinée', sender: '' },
    { code: '243', country: 'RD Congo', sender: '' }
  ];

  // Colonnes du tableau de logs
  displayedColumns = ['sent_at', 'phone', 'provider', 'sender_id', 'status', 'message'];

  // Stats calculées
  successRateNum = computed(() => {
    const s = this.stats();
    if (!s || s.total === 0) return 0;
    return (s.success / s.total) * 100;
  });

  ngOnInit(): void {
    this.initForms();
    this.loadData();
  }

  // ==========================================================================
  // INITIALISATION
  // ==========================================================================

  private initForms(): void {
    this.generalForm = this.fb.group({
      activeProvider: ['lafricamobile', Validators.required],
      fallbackEnabled: [true],
      fallbackProvider: ['afriksms']
    });

    this.lamForm = this.fb.group({
      isActive: [true],
      accountId: ['', Validators.required],
      password: ['', Validators.required],
      apiUrl: ['https://lampush-tls.lafricamobile.com/api'],
      defaultSender: ['LAM', Validators.required]
    });

    this.afriksmsForm = this.fb.group({
      isActive: [true],
      clientId: [''],
      apiKey: [''],
      baseUrl: ['https://api.afriksms.com/api/web/web_v1/outbounds/send'],
      defaultSender: ['AFRIKSURVEY']
    });

    this.testForm = this.fb.group({
      phone: ['', Validators.required],
      message: ['Ceci est un SMS de test depuis AfrikSurvey Admin.'],
      provider: ['']
    });
  }

  loadData(): void {
    this.loading.set(true);

    // Charger les paramètres
    this.smsService.getSettings().subscribe({
      next: (res) => {
        if (res.success) {
          this.settings.set(res.data);
          this.populateForms(res.data);
        }
      },
      error: (err) => {
        this.showError('Erreur lors du chargement des paramètres');
        console.error(err);
      }
    });

    // Charger les stats
    this.smsService.getStats(30).subscribe({
      next: (res) => {
        if (res.success) {
          this.stats.set(res.data);
        }
      }
    });

    // Charger les logs
    this.loadLogs();

    this.loading.set(false);
  }

  private populateForms(settings: SmsSettings): void {
    this.generalForm.patchValue({
      activeProvider: settings.activeProvider,
      fallbackEnabled: settings.fallbackEnabled,
      fallbackProvider: settings.fallbackProvider
    });

    const lam = settings.providers.lafricamobile;
    this.lamForm.patchValue({
      isActive: lam.isActive,
      accountId: lam.config.accountId || '',
      password: lam.config.password || '',
      apiUrl: lam.config.apiUrl || 'https://lampush-tls.lafricamobile.com/api',
      defaultSender: lam.defaultSender
    });

    // Mettre à jour le mapping LAM
    this.updateCountryMappingFromSettings(lam.senderMapping, 'lam');

    const afriksms = settings.providers.afriksms;
    this.afriksmsForm.patchValue({
      isActive: afriksms.isActive,
      clientId: afriksms.config.clientId || '',
      apiKey: afriksms.config.apiKey || '',
      baseUrl: afriksms.config.baseUrl || 'https://api.afriksms.com/api/web/web_v1/outbounds/send',
      defaultSender: afriksms.defaultSender
    });
  }

  private updateCountryMappingFromSettings(mapping: Record<string, string>, provider: string): void {
    this.countryCodes = this.countryCodes.map(c => ({
      ...c,
      sender: mapping[c.code] || ''
    }));
  }

  // ==========================================================================
  // SAUVEGARDE
  // ==========================================================================

  saveGeneralSettings(): void {
    if (this.generalForm.invalid) return;

    this.saving.set(true);
    const values = this.generalForm.value;

    const dto: UpdateSmsSettingsDto = {
      activeProvider: values.activeProvider,
      fallbackEnabled: values.fallbackEnabled,
      fallbackProvider: values.fallbackProvider
    };

    this.smsService.updateSettings(dto).subscribe({
      next: (res) => {
        if (res.success) {
          this.showSuccess('Paramètres généraux sauvegardés');
          this.loadData();
        }
      },
      error: (err) => {
        this.showError('Erreur lors de la sauvegarde');
        console.error(err);
      },
      complete: () => this.saving.set(false)
    });
  }

  saveLamSettings(): void {
    if (this.lamForm.invalid) return;

    this.saving.set(true);
    const values = this.lamForm.value;

    // Construire le mapping
    const senderMapping: Record<string, string> = {};
    this.countryCodes.forEach(c => {
      if (c.sender) {
        senderMapping[c.code] = c.sender;
      }
    });

    const dto: UpdateSmsSettingsDto = {
      lamActive: values.isActive,
      lamAccountId: values.accountId,
      lamPassword: values.password,
      lamApiUrl: values.apiUrl,
      lamDefaultSender: values.defaultSender,
      lamSenderMapping: senderMapping
    };

    this.smsService.updateSettings(dto).subscribe({
      next: (res) => {
        if (res.success) {
          this.showSuccess('Paramètres L\'Afrique Mobile sauvegardés');
        }
      },
      error: (err) => {
        this.showError('Erreur lors de la sauvegarde');
        console.error(err);
      },
      complete: () => this.saving.set(false)
    });
  }

  saveAfriksmsSettings(): void {
    if (this.afriksmsForm.invalid) return;

    this.saving.set(true);
    const values = this.afriksmsForm.value;

    const dto: UpdateSmsSettingsDto = {
      afriksmsActive: values.isActive,
      afriksmsClientId: values.clientId,
      afriksmsApiKey: values.apiKey,
      afriksmsBaseUrl: values.baseUrl,
      afriksmsDefaultSender: values.defaultSender
    };

    this.smsService.updateSettings(dto).subscribe({
      next: (res) => {
        if (res.success) {
          this.showSuccess('Paramètres AfrikSMS sauvegardés');
        }
      },
      error: (err) => {
        this.showError('Erreur lors de la sauvegarde');
        console.error(err);
      },
      complete: () => this.saving.set(false)
    });
  }

  // ==========================================================================
  // TEST SMS
  // ==========================================================================

  sendTestSms(): void {
    if (this.testForm.invalid) return;

    this.testing.set(true);
    const values = this.testForm.value;

    this.smsService.sendTestSms({
      phone: values.phone,
      message: values.message || undefined,
      provider: values.provider || undefined
    }).subscribe({
      next: (res) => {
        if (res.success && res.data.success) {
          this.showSuccess(`SMS envoyé avec succès via ${res.data.provider}`);
        } else {
          this.showError(`Échec: ${res.data.error || 'Erreur inconnue'}`);
        }
        // Recharger les logs
        this.loadLogs();
      },
      error: (err) => {
        this.showError('Erreur lors de l\'envoi du test');
        console.error(err);
      },
      complete: () => this.testing.set(false)
    });
  }

  checkCredits(): void {
    this.loading.set(true);

    this.smsService.checkCredits().subscribe({
      next: (res) => {
        if (res.success) {
          this.showSuccess('Crédits vérifiés - Voir console pour détails');
          console.log('Crédits L\'Afrique Mobile:', res.data);
        } else {
          this.showError(`Erreur: ${res.data.error}`);
        }
      },
      error: (err) => {
        this.showError('Erreur lors de la vérification des crédits');
        console.error(err);
      },
      complete: () => this.loading.set(false)
    });
  }

  // ==========================================================================
  // LOGS
  // ==========================================================================

  loadLogs(): void {
    this.smsService.getLogs({
      page: this.logsPage(),
      limit: this.logsPageSize()
    }).subscribe({
      next: (res) => {
        if (res.success) {
          this.logs.set(res.data);
          this.logsTotal.set(res.pagination.total);
        }
      },
      error: (err) => console.error('Erreur chargement logs:', err)
    });
  }

  onPageChange(event: PageEvent): void {
    this.logsPage.set(event.pageIndex + 1);
    this.logsPageSize.set(event.pageSize);
    this.loadLogs();
  }

  // ==========================================================================
  // UTILITAIRES
  // ==========================================================================

  getStatusColor(status: string): string {
    switch (status) {
      case 'success': return 'primary';
      case 'failed': return 'warn';
      case 'error': return 'warn';
      default: return 'accent';
    }
  }

  getProviderIcon(provider: string): string {
    switch (provider) {
      case 'lafricamobile': return 'public';
      case 'afriksms': return 'sms';
      default: return 'message';
    }
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  truncateMessage(message: string, maxLength: number = 50): string {
    if (message.length <= maxLength) return message;
    return message.substring(0, maxLength) + '...';
  }

  private showSuccess(message: string): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 3000,
      panelClass: ['snackbar-success']
    });
  }

  private showError(message: string): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 5000,
      panelClass: ['snackbar-error']
    });
  }

  // Track pour ngFor
  trackByCode(index: number, item: CountrySender): string {
    return item.code;
  }

  trackByLog(index: number, item: SmsLog): number {
    return item.id;
  }
}
