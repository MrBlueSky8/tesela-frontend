import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { backendErrorMessage } from '../../../../core/helpers/backend-error-message';
import { controlErrorMessage } from '../../../../core/helpers/form-error-message';
import {
  AdminCatalogType,
  AdminCriterion,
  AdminCriterionRequest,
  CRITICALITY_LABELS,
  CriterionCriticality,
  VERIFICATION_LABELS,
  VerificationType,
} from '../../../../core/models/catalog-admin';
import { ModalShell } from '../../../../shared/components/modal-shell/modal-shell';
import { DisabilityProfileCatalogItem } from '../../../compatibility/compatibility-api-service';
import { CatalogsApiService } from '../catalogs-api-service';
import { criterionErrors, optionalNumber, optionalText } from '../catalog-rules';

type TextField =
  | 'orden'
  | 'tipoElementoPublicId'
  | 'norma'
  | 'referenciaNormativa'
  | 'indicador'
  | 'instruccion'
  | 'barreraDescripcion'
  | 'solucionRecomendada';

/** Alta y edición de un criterio de accesibilidad con sus perfiles afectados. */
@Component({
  selector: 'app-criterion-form-dialog',
  imports: [ReactiveFormsModule, ModalShell],
  templateUrl: './criterion-form-dialog.html',
  styleUrl: './criterion-form-dialog.scss',
})
export class CriterionFormDialog implements OnInit {
  private readonly api = inject(CatalogsApiService);
  private readonly fb = inject(FormBuilder);

  /** null para registrar un criterio nuevo. */
  readonly criterion = input<AdminCriterion | null>(null);
  readonly elementTypes = input.required<AdminCatalogType[]>();
  readonly profiles = input.required<DisabilityProfileCatalogItem[]>();
  /** Orden sugerido para un alta: el siguiente libre. */
  readonly nextOrder = input(1);

  readonly saved = output<AdminCriterion>();
  readonly closed = output<void>();

  readonly verificationOptions = Object.entries(VERIFICATION_LABELS) as [VerificationType, string][];
  readonly criticalityOptions = Object.entries(CRITICALITY_LABELS) as [CriterionCriticality, string][];

  readonly form = this.fb.nonNullable.group({
    orden: [1, [Validators.required, Validators.min(1), Validators.max(9999)]],
    tipoElementoPublicId: ['', [Validators.required]],
    norma: ['A.120', [Validators.required, Validators.maxLength(50)]],
    referenciaNormativa: ['', [Validators.required, Validators.maxLength(150)]],
    tipoVerificacion: ['PRESENCIA' as VerificationType, [Validators.required]],
    unidadMedida: ['', [Validators.maxLength(20)]],
    dimensionMedida: ['', [Validators.maxLength(100)]],
    valorMinimo: [''],
    valorMaximo: [''],
    criticidad: ['ALTA' as CriterionCriticality, [Validators.required]],
    indicador: ['', [Validators.required, Validators.maxLength(2000)]],
    instruccion: ['', [Validators.required, Validators.maxLength(2000)]],
    barreraDescripcion: ['', [Validators.required, Validators.maxLength(2000)]],
    solucionRecomendada: ['', [Validators.required, Validators.maxLength(2000)]],
    solucionAlternativa: ['', [Validators.maxLength(2000)]],
  });

  private readonly formValue = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  readonly selectedProfiles = signal<ReadonlySet<string>>(new Set());
  readonly isSaving = signal(false);
  readonly error = signal<string | null>(null);

  readonly isEdit = computed(() => !!this.criterion());
  readonly isMeasurement = computed(() => this.formValue().tipoVerificacion === 'MEDICION');

  /** Tipos activos, más el actual del criterio aunque esté desactivado. */
  readonly elementOptions = computed(() => {
    const actual = this.criterion()?.tipoElementoPublicId;
    return this.elementTypes().filter((tipo) => tipo.activo || tipo.publicId === actual);
  });

  ngOnInit(): void {
    const c = this.criterion();
    if (!c) {
      this.form.controls.orden.setValue(this.nextOrder());
      return;
    }
    this.form.reset({
      orden: c.orden,
      tipoElementoPublicId: c.tipoElementoPublicId,
      norma: c.norma,
      referenciaNormativa: c.referenciaNormativa,
      tipoVerificacion: c.tipoVerificacion,
      unidadMedida: c.unidadMedida ?? '',
      dimensionMedida: c.dimensionMedida ?? '',
      valorMinimo: c.valorMinimo === null ? '' : String(c.valorMinimo),
      valorMaximo: c.valorMaximo === null ? '' : String(c.valorMaximo),
      criticidad: c.criticidad,
      indicador: c.indicador,
      instruccion: c.instruccion,
      barreraDescripcion: c.barreraDescripcion,
      solucionRecomendada: c.solucionRecomendada,
      solucionAlternativa: c.solucionAlternativa ?? '',
    });
    this.selectedProfiles.set(new Set(c.perfiles.map((perfil) => perfil.publicId)));
  }

  fieldError(field: TextField): string | null {
    return controlErrorMessage(this.form.controls[field]);
  }

  isProfileSelected(publicId: string): boolean {
    return this.selectedProfiles().has(publicId);
  }

  toggleProfile(publicId: string): void {
    const next = new Set(this.selectedProfiles());
    if (next.has(publicId)) {
      next.delete(publicId);
    } else {
      next.add(publicId);
    }
    this.selectedProfiles.set(next);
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
    const request: AdminCriterionRequest = {
      orden: Number(v.orden),
      tipoElementoPublicId: v.tipoElementoPublicId,
      norma: v.norma.trim(),
      referenciaNormativa: v.referenciaNormativa.trim(),
      tipoVerificacion: v.tipoVerificacion,
      unidadMedida: optionalText(v.unidadMedida),
      dimensionMedida: optionalText(v.dimensionMedida),
      valorMinimo: optionalNumber(v.valorMinimo),
      valorMaximo: optionalNumber(v.valorMaximo),
      criticidad: v.criticidad,
      indicador: v.indicador.trim(),
      instruccion: v.instruccion.trim(),
      barreraDescripcion: v.barreraDescripcion.trim(),
      solucionRecomendada: v.solucionRecomendada.trim(),
      solucionAlternativa: optionalText(v.solucionAlternativa),
      perfilPublicIds: [...this.selectedProfiles()],
    };
    const errors = criterionErrors(request);
    if (errors.length) {
      this.error.set(errors.join(' '));
      return;
    }

    const actual = this.criterion();
    const save = actual ? this.api.updateCriterion(actual.publicId, request) : this.api.createCriterion(request);
    this.isSaving.set(true);
    this.error.set(null);
    save.subscribe({
      next: (result) => {
        this.isSaving.set(false);
        this.saved.emit(result);
        this.closed.emit();
      },
      error: (error: unknown) => {
        this.isSaving.set(false);
        this.error.set(backendErrorMessage(error, 'No pudimos guardar el criterio.'));
      },
    });
  }
}
