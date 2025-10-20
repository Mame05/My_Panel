// ================================================================
// REQUEST PAYMENT DIALOG - VERSION SIMPLIFIÉE (SANS FRAIS)
// projects/panel-app/src/app/features/payments/request-payment-dialog.component.ts
// ================================================================

import { Component, OnInit, Inject, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { PaymentsService } from 'shared-services';
import { PaymentMethod } from '@services/payments';

@Component({
  selector: 'app-request-payment-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './request-payment-dialog.component.html',
  styleUrls: ['./request-payment-dialog.component.scss']
})
export class RequestPaymentDialogComponent implements OnInit {
  private fb = inject(FormBuilder);
  private paymentsService = inject(PaymentsService);

  requestForm!: FormGroup;
  loading = signal(false);
  loadingMethods = signal(true);
  paymentMethods = signal<PaymentMethod[]>([]);
  selectedMethod = signal<PaymentMethod | null>(null);

  errorMessage = signal<string | null>(null);

  // Computed
  hasError = computed(() => this.errorMessage() !== null);

  canSubmit = computed(() => {
    const formValid = this.requestForm?.valid;        // ✅ Formulaire valide
    const hasMethod = this.selectedMethod() !== null; // ✅ Méthode sélectionnée
    const notLoading = !this.loading();               // ✅ Pas en chargement
    const noError = !this.hasError();                 // ✅ Pas d'erreur
    const amount = this.requestForm?.get('amount')?.value;
    const hasAmount = amount && amount > 0;           // ✅ Montant > 0

    return formValid && hasMethod && notLoading && noError && hasAmount;
  });

  constructor(
    public dialogRef: MatDialogRef<RequestPaymentDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: {
      availableBalance: number;
      minWithdrawal: number;
      config: any;
    }
  ) {}

  ngOnInit() {
    this.initForm();
    this.loadPaymentMethods();
    this.setupFormListeners();
  }

  /**
   * Initialiser le formulaire
   */
  private initForm() {
    const minAmount = this.data.minWithdrawal || 5000;
    const maxAmount = this.data.availableBalance;

    this.requestForm = this.fb.group({
      amount: [
        '',
        [
          Validators.required,
          Validators.min(minAmount),
          Validators.max(maxAmount)
        ]
      ],
      payment_method_id: ['', Validators.required]
    });
  }

  /**
   * Charger les méthodes de paiement disponibles
   */
  private async loadPaymentMethods() {
    this.loadingMethods.set(true);

    try {
      const methods = await this.paymentsService
        .getAvailablePaymentMethods()
        .toPromise();

      if (methods) {
        const activeMethods = methods.filter(m => m.is_active);
        this.paymentMethods.set(activeMethods);
      }
    } catch (error) {
      console.error('Error loading payment methods:', error);
      this.errorMessage.set('Erreur lors du chargement des méthodes de paiement');
    } finally {
      this.loadingMethods.set(false);
    }
  }

  /**
   * Écouter les changements du formulaire
   */
  private setupFormListeners() {
    // Écouter les changements de montant
    this.requestForm.get('amount')?.valueChanges.subscribe(() => {
      this.validateAmount();
    });

    // Écouter les changements de méthode de paiement
    this.requestForm.get('payment_method_id')?.valueChanges.subscribe((methodId) => {
      const method = this.paymentMethods().find(m => m.id === methodId);
      this.selectedMethod.set(method || null);
      this.validateAmount();
    });
  }

  /**
   * Valider le montant
   */
  private validateAmount() {
    const amount = this.requestForm.get('amount')?.value;
    const method = this.selectedMethod();

    if (!amount || !method) {
      this.errorMessage.set(null);
      return;
    }

    // Vérifier le montant minimum global
    const minWithdrawal = this.data.minWithdrawal || 5000;
    if (amount < minWithdrawal) {
      this.errorMessage.set(
        `Le montant minimum de retrait est ${this.formatAmount(minWithdrawal)}`
      );
      return;
    }

    // Vérifier le montant minimum de la méthode (si défini)
    if (method.min_amount && amount < method.min_amount) {
      this.errorMessage.set(
        `Montant minimum pour ${method.name}: ${this.formatAmount(method.min_amount)}`
      );
      return;
    }

    // Vérifier le montant maximum de la méthode (si défini)
    if (method.max_amount && amount > method.max_amount) {
      this.errorMessage.set(
        `Montant maximum pour ${method.name}: ${this.formatAmount(method.max_amount)}`
      );
      return;
    }

    // Vérifier le solde disponible
    if (amount > this.data.availableBalance) {
      this.errorMessage.set(
        `Solde insuffisant. Disponible: ${this.formatAmount(this.data.availableBalance)}`
      );
      return;
    }

    this.errorMessage.set(null);
  }

  /**
   * Soumettre la demande
   */
  async submit() {
    console.log('========================================');
    console.log('🔵 SUBMIT - Validation formulaire');
    console.log('🔵 Form valid:', this.requestForm.valid);
    console.log('🔵 Form value:', this.requestForm.value);
    console.log('========================================');

    if (!this.requestForm.valid) {
      console.log('🔴 FORM INVALIDE');
      Object.keys(this.requestForm.controls).forEach(key => {
        const control = this.requestForm.get(key);
        if (control?.invalid) {
          console.log(`🔴 ${key} errors:`, control.errors);
        }
      });
      return;
    }

    if (this.loading()) {
      console.log('🔴 LOADING EN COURS');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const formValue = this.requestForm.value;
      console.log('🟢 Envoi de la demande:', formValue);

      const result = await this.paymentsService
        .requestPayment(formValue.amount, formValue.payment_method_id)
        .toPromise();

      console.log('🟢 SUCCÈS !', result);
      this.dialogRef.close({ success: true, data: result });

    } catch (error: any) {
      console.error('🔴 ERREUR !', error);

      const message = error?.error?.message ||
        error?.message ||
        'Erreur lors de la création de la demande';

      this.errorMessage.set(message);

    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Fermer le dialog
   */
  cancel() {
    this.dialogRef.close({ success: false });
  }

  /**
   * Formater le montant
   */
  formatAmount(amount: number): string {
    return this.paymentsService.formatAmount(amount);
  }

  /**
   * Obtenir l'icône de la méthode de paiement
   */
  getMethodIcon(provider: string): string {
    const providerBadge = this.paymentsService.getProviderBadge(provider);
    return providerBadge.icon || 'payment';
  }

  /**
   * Obtenir la couleur de la méthode de paiement
   */
  getMethodColor(provider: string): string {
    const providerBadge = this.paymentsService.getProviderBadge(provider);
    return providerBadge.color;
  }
}
