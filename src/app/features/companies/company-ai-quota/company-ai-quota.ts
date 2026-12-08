import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import { controlErrorMessage } from '../../../core/helpers/form-error-message';
import { moneyValidator } from '../../../core/helpers/number-validators';
import { AiQuotaResponse } from '../../../core/models/company';
import { ToastService } from '../../../core/services/toast-service';
import { CompanyApiService } from '../company-api-service';
import { COMPANY_NUMBER_LIMITS } from '../company-field-limits';
import { aiQuotaRenewalLabel, aiQuotaTone, usd } from './ai-quota-rules';

/**
 * Límite mensual de asistencia de IA (complemento del Hito 6).
 *
 * <p>La empresa ve cuánto usó, como porcentaje. Fundades ve además los montos
 * en USD y es quien fija el límite: propio de la empresa o el valor por
 * defecto configurado en el servidor.
 */
@Component({
  selector: 'app-company-ai-quota',
  imports: [ReactiveFormsModule],
  templateUrl: './company-ai-quota.html',
  styleUrl: './company-ai-quota.scss',
})
export class CompanyAiQuota {
  private readonly api = inject(CompanyApiService);
  private readonly toast = inject(ToastService);

  readonly companyPublicId = input.required<string>();
  /** Solo el administrador de plataforma (Fundades) ve montos y edita. */
  readonly editable = input(false);

  readonly quota = signal<AiQuotaResponse | null>(null);
  readonly loadError = signal<string | null>(null);
  readonly isSaving = signal(false);
  readonly saveError = signal<string | null>(null);

  readonly max = COMPANY_NUMBER_LIMITS.aiMonthlyLimitUsd;
  readonly control = new FormControl<number | null>(null, [
    Validators.required,
    Validators.min(0),
    Validators.max(COMPANY_NUMBER_LIMITS.aiMonthlyLimitUsd),
    moneyValidator,
  ]);
  private readonly controlValue = signal<number | null>(null);

  readonly tone = computed(() => {
    const quota = this.quota();
    return quota ? aiQuotaTone(quota) : 'ok';
  });
  readonly renewal = computed(() => {
    const quota = this.quota();
    return quota ? aiQuotaRenewalLabel(quota.renuevaEl) : '';
  });
  readonly changed = computed(() => {
    const value = this.controlValue();
    const quota = this.quota();
    return value != null && (!quota?.personalizado || Number(value) !== quota.limiteUsd);
  });
  readonly usd = usd;

  constructor() {
    this.control.valueChanges.subscribe((value) => {
      this.controlValue.set(value);
      this.saveError.set(null);
    });
    effect(() => this.load(this.companyPublicId()));
  }

  load(companyPublicId: string): void {
    this.loadError.set(null);
    this.api.aiQuota(companyPublicId).subscribe({
      next: (quota) => this.apply(quota),
      error: (error: unknown) =>
        this.loadError.set(backendErrorMessage(error, 'No pudimos cargar el uso de IA.')),
    });
  }

  message(): string | null {
    return controlErrorMessage(this.control, this.saveError());
  }

  onApply(): void {
    if (this.control.invalid || this.control.value == null) {
      this.control.markAsTouched();
      return;
    }
    this.save(Number(this.control.value), 'Límite mensual de IA actualizado.');
  }

  onUseDefault(): void {
    this.save(null, 'La empresa vuelve a usar el límite por defecto.');
  }

  private save(value: number | null, success: string): void {
    if (!this.editable() || this.isSaving()) return;
    this.isSaving.set(true);
    this.saveError.set(null);
    this.api.updateAiLimit(this.companyPublicId(), value).subscribe({
      next: (quota) => {
        this.isSaving.set(false);
        this.apply(quota);
        this.toast.success(success);
      },
      error: (error: unknown) => {
        this.isSaving.set(false);
        this.saveError.set(backendErrorMessage(error, 'No pudimos actualizar el límite mensual de IA.'));
      },
    });
  }

  private apply(quota: AiQuotaResponse): void {
    this.quota.set(quota);
    // El campo muestra el límite propio; vacío si hereda el valor por defecto.
    const own = quota.personalizado ? quota.limiteUsd : null;
    this.control.reset(own);
    this.controlValue.set(own);
  }
}
