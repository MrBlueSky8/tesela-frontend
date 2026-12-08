import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';

import { backendErrorMessage } from '../../../../core/helpers/backend-error-message';
import { controlErrorMessage } from '../../../../core/helpers/form-error-message';
import { AdminAdjustmentReference, AdminCatalogType } from '../../../../core/models/catalog-admin';
import { EvaluationAreaResponse } from '../../../../core/models/position-evaluation';
import { ModalShell } from '../../../../shared/components/modal-shell/modal-shell';
import { CatalogsApiService } from '../catalogs-api-service';
import { optionalNumber } from '../catalog-rules';

export type CatalogItemKind = 'SPACE' | 'ELEMENT' | 'ADJUSTMENT';

type Field = 'nombre' | 'detalle' | 'areaPublicId' | 'orden';

const LABELS: Record<CatalogItemKind, { singular: string; detail: string; max: number; icon: string }> = {
  SPACE: { singular: 'tipo de espacio', detail: 'Categoría', max: 100, icon: 'layout-grid' },
  ELEMENT: { singular: 'tipo de elemento', detail: 'Descripción', max: 500, icon: 'door' },
  ADJUSTMENT: { singular: 'ajuste de referencia', detail: 'Ajuste razonable', max: 500, icon: 'tool' },
};

/** Alta y edición de un tipo de espacio, un tipo de elemento o un ajuste de referencia. */
@Component({
  selector: 'app-catalog-item-dialog',
  imports: [ReactiveFormsModule, ModalShell],
  templateUrl: './catalog-item-dialog.html',
  styleUrl: './catalog-item-dialog.scss',
})
export class CatalogItemDialog implements OnInit {
  private readonly api = inject(CatalogsApiService);
  private readonly fb = inject(FormBuilder);

  readonly kind = input.required<CatalogItemKind>();
  /** null para un alta. */
  readonly type = input<AdminCatalogType | null>(null);
  readonly reference = input<AdminAdjustmentReference | null>(null);
  /** Áreas para un ajuste de referencia. */
  readonly areas = input<EvaluationAreaResponse[]>([]);

  readonly saved = output<void>();
  readonly closed = output<void>();

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.maxLength(150)]],
    detalle: ['', [Validators.required, Validators.maxLength(500)]],
    areaPublicId: [''],
    orden: [''],
  });

  readonly isSaving = signal(false);
  readonly error = signal<string | null>(null);

  readonly labels = computed(() => LABELS[this.kind()]);
  readonly isAdjustment = computed(() => this.kind() === 'ADJUSTMENT');
  readonly isEdit = computed(() => !!(this.type() || this.reference()));

  ngOnInit(): void {
    const max = this.labels().max;
    this.form.controls.detalle.setValidators([Validators.required, Validators.maxLength(max)]);
    if (this.isAdjustment()) {
      this.form.controls.areaPublicId.setValidators([Validators.required]);
    } else {
      this.form.controls.nombre.setValidators([Validators.required, Validators.maxLength(150)]);
    }
    const type = this.type();
    const reference = this.reference();
    if (type) {
      this.form.reset({ nombre: type.nombre, detalle: type.detalle, areaPublicId: '', orden: '' });
    } else if (reference) {
      this.form.reset({
        nombre: '',
        detalle: reference.texto,
        areaPublicId: reference.areaPublicId,
        orden: String(reference.orden),
      });
    }
    this.form.updateValueAndValidity();
  }

  fieldError(field: Field): string | null {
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
    const orden = optionalNumber(v.orden);
    if (this.isAdjustment() && orden !== null && (!Number.isInteger(orden) || orden < 1)) {
      this.error.set('El orden debe ser un número entero mayor que cero.');
      return;
    }

    this.isSaving.set(true);
    this.error.set(null);
    this.request(v.nombre.trim(), v.detalle.trim(), v.areaPublicId, orden).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.saved.emit();
        this.closed.emit();
      },
      error: (error: unknown) => {
        this.isSaving.set(false);
        this.error.set(backendErrorMessage(error, `No pudimos guardar el ${this.labels().singular}.`));
      },
    });
  }

  private request(nombre: string, detalle: string, areaPublicId: string, orden: number | null): Observable<unknown> {
    if (this.isAdjustment()) {
      const payload = { areaPublicId, texto: detalle, orden };
      const reference = this.reference();
      return reference
        ? this.api.updateAdjustmentReference(reference.publicId, payload)
        : this.api.createAdjustmentReference(payload);
    }
    const kind = this.kind() === 'SPACE' ? 'space-types' : 'element-types';
    const type = this.type();
    return type
      ? this.api.updateType(kind, type.publicId, { nombre, detalle })
      : this.api.createType(kind, { nombre, detalle });
  }
}
