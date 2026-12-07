import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { backendErrorMessage } from '../../../../core/helpers/backend-error-message';
import { controlErrorMessage } from '../../../../core/helpers/form-error-message';
import { transientMessage } from '../../../../core/helpers/transient-message';
import { InclusionParameters } from '../../../../core/models/catalog-admin';
import { CatalogsApiService } from '../catalogs-api-service';

/**
 * Parámetros del Módulo 3: qué barreras impiden habilitar una contratación y
 * los días sugeridos de fecha límite según la urgencia del ajuste.
 */
@Component({
  selector: 'app-inclusion-parameters-form',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './inclusion-parameters-form.html',
  styleUrl: './inclusion-parameters-form.scss',
})
export class InclusionParametersForm implements OnInit {
  private readonly api = inject(CatalogsApiService);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    urgenciaAltaBloquea: [true],
    urgenciaMediaBloquea: [false],
    sinSolucionBloquea: [false],
    diasLimiteAlta: [30, [Validators.required, Validators.min(1), Validators.max(730)]],
    diasLimiteMedia: [90, [Validators.required, Validators.min(1), Validators.max(730)]],
  });

  readonly current = signal<InclusionParameters | null>(null);
  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = transientMessage();

  ngOnInit(): void {
    this.api.inclusionParameters().subscribe({
      next: (parameters) => {
        this.apply(parameters);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.isLoading.set(false);
        this.error.set(backendErrorMessage(error, 'No pudimos cargar los parámetros.'));
      },
    });
  }

  fieldError(field: 'diasLimiteAlta' | 'diasLimiteMedia'): string | null {
    return controlErrorMessage(this.form.controls[field]);
  }

  onSubmit(): void {
    if (this.isSaving()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Revisa los campos marcados.');
      return;
    }
    const v = this.form.getRawValue();
    this.isSaving.set(true);
    this.error.set(null);
    this.api
      .updateInclusionParameters({
        ...v,
        diasLimiteAlta: Number(v.diasLimiteAlta),
        diasLimiteMedia: Number(v.diasLimiteMedia),
      })
      .subscribe({
        next: (parameters) => {
          this.isSaving.set(false);
          this.apply(parameters);
          this.notice.set('Parámetros guardados.');
        },
        error: (error: unknown) => {
          this.isSaving.set(false);
          this.error.set(backendErrorMessage(error, 'No pudimos guardar los parámetros.'));
        },
      });
  }

  private apply(parameters: InclusionParameters): void {
    this.current.set(parameters);
    this.form.reset({
      urgenciaAltaBloquea: parameters.urgenciaAltaBloquea,
      urgenciaMediaBloquea: parameters.urgenciaMediaBloquea,
      sinSolucionBloquea: parameters.sinSolucionBloquea,
      diasLimiteAlta: parameters.diasLimiteAlta,
      diasLimiteMedia: parameters.diasLimiteMedia,
    });
  }
}
