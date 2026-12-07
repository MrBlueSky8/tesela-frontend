import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';

import { backendErrorMessage } from '../../../../core/helpers/backend-error-message';
import { transientMessage } from '../../../../core/helpers/transient-message';
import {
  AdminAdjustmentReference,
  AdminCatalogType,
  AdminCriterion,
  VERIFICATION_LABELS,
} from '../../../../core/models/catalog-admin';
import { EvaluationAreaResponse } from '../../../../core/models/position-evaluation';
import {
  CompatibilityApiService,
  DisabilityProfileCatalogItem,
} from '../../../compatibility/compatibility-api-service';
import { CatalogItemDialog, CatalogItemKind } from '../catalog-item-dialog/catalog-item-dialog';
import { CatalogsApiService } from '../catalogs-api-service';
import { CriterionFormDialog } from '../criterion-form-dialog/criterion-form-dialog';
import { InclusionParametersForm } from '../inclusion-parameters-form/inclusion-parameters-form';

export type CatalogTab = 'criteria' | 'space' | 'element' | 'adjustment' | 'parameters';
type StatusFilter = 'ACTIVE' | 'INACTIVE' | 'ALL';

interface ItemDialogState {
  kind: CatalogItemKind;
  type: AdminCatalogType | null;
  reference: AdminAdjustmentReference | null;
}

/**
 * Plataforma > Catálogos (S0, Hito 6): FUNDADES edita los catálogos de
 * accesibilidad, los ajustes de referencia y los parámetros del Módulo 3.
 * Nada se borra: se desactiva, y lo desactivado deja de verse en la operación.
 */
@Component({
  selector: 'app-catalogs-page',
  imports: [CriterionFormDialog, CatalogItemDialog, InclusionParametersForm],
  templateUrl: './catalogs-page.html',
  styleUrl: './catalogs-page.scss',
})
export class CatalogsPage implements OnInit {
  private readonly api = inject(CatalogsApiService);
  private readonly compatibility = inject(CompatibilityApiService);

  readonly tabs: { id: CatalogTab; label: string }[] = [
    { id: 'criteria', label: 'Criterios de accesibilidad' },
    { id: 'space', label: 'Tipos de espacio' },
    { id: 'element', label: 'Tipos de elemento' },
    { id: 'adjustment', label: 'Ajustes de referencia' },
    { id: 'parameters', label: 'Parámetros del Módulo 3' },
  ];
  readonly verificationLabels = VERIFICATION_LABELS;

  readonly tab = signal<CatalogTab>('criteria');
  readonly statusFilter = signal<StatusFilter>('ACTIVE');
  readonly search = signal('');

  readonly criteria = signal<AdminCriterion[]>([]);
  readonly spaceTypes = signal<AdminCatalogType[]>([]);
  readonly elementTypes = signal<AdminCatalogType[]>([]);
  readonly references = signal<AdminAdjustmentReference[]>([]);
  readonly profiles = signal<DisabilityProfileCatalogItem[]>([]);
  readonly areas = signal<EvaluationAreaResponse[]>([]);

  readonly isLoading = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly busyId = signal<string | null>(null);
  readonly notice = transientMessage();

  readonly criterionDialog = signal<{ criterion: AdminCriterion | null } | null>(null);
  readonly itemDialog = signal<ItemDialogState | null>(null);

  readonly filteredCriteria = computed(() =>
    this.criteria().filter(
      (c) =>
        this.matchesStatus(c.activo) &&
        this.matchesSearch(`${c.orden} ${c.tipoElementoNombre} ${c.referenciaNormativa} ${c.indicador} ${c.norma}`),
    ),
  );
  readonly filteredTypes = computed(() =>
    (this.tab() === 'space' ? this.spaceTypes() : this.elementTypes()).filter(
      (t) => this.matchesStatus(t.activo) && this.matchesSearch(`${t.nombre} ${t.detalle}`),
    ),
  );
  readonly filteredReferences = computed(() =>
    this.references().filter(
      (r) => this.matchesStatus(r.activo) && this.matchesSearch(`${r.areaOrden} ${r.areaNombre} ${r.texto}`),
    ),
  );
  readonly nextCriterionOrder = computed(
    () => this.criteria().reduce((max, c) => Math.max(max, c.orden), 0) + 1,
  );

  ngOnInit(): void {
    this.load();
  }

  selectTab(tab: CatalogTab): void {
    if (this.tab() === tab) {
      return;
    }
    this.tab.set(tab);
    this.search.set('');
    this.load();
  }

  onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  onStatusFilter(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value as StatusFilter);
  }

  /** Carga la pestaña actual; los parámetros se cargan en su propio formulario. */
  load(): void {
    const tab = this.tab();
    if (tab === 'parameters') {
      return;
    }
    this.isLoading.set(true);
    this.loadError.set(null);
    const done = () => this.isLoading.set(false);
    const fail = (error: unknown) => {
      done();
      this.loadError.set(backendErrorMessage(error, 'No pudimos cargar el catálogo.'));
    };
    switch (tab) {
      case 'criteria':
        this.api.criteria().subscribe({ next: (list) => (this.criteria.set(list), done()), error: fail });
        // El formulario de criterios necesita los tipos de elemento y los perfiles.
        this.api.types('element-types').subscribe({ next: (list) => this.elementTypes.set(list) });
        this.compatibility.disabilityProfiles().subscribe({ next: (list) => this.profiles.set(list) });
        break;
      case 'space':
        this.api.types('space-types').subscribe({ next: (list) => (this.spaceTypes.set(list), done()), error: fail });
        break;
      case 'element':
        this.api.types('element-types').subscribe({ next: (list) => (this.elementTypes.set(list), done()), error: fail });
        break;
      case 'adjustment':
        this.api.adjustmentReferences().subscribe({ next: (list) => (this.references.set(list), done()), error: fail });
        this.compatibility.evaluationAreas().subscribe({ next: (list) => this.areas.set(list) });
        break;
    }
  }

  openNew(): void {
    switch (this.tab()) {
      case 'criteria':
        this.criterionDialog.set({ criterion: null });
        break;
      case 'space':
        this.itemDialog.set({ kind: 'SPACE', type: null, reference: null });
        break;
      case 'element':
        this.itemDialog.set({ kind: 'ELEMENT', type: null, reference: null });
        break;
      case 'adjustment':
        this.itemDialog.set({ kind: 'ADJUSTMENT', type: null, reference: null });
        break;
    }
  }

  editCriterion(criterion: AdminCriterion): void {
    this.criterionDialog.set({ criterion });
  }

  editType(type: AdminCatalogType): void {
    this.itemDialog.set({ kind: this.tab() === 'space' ? 'SPACE' : 'ELEMENT', type, reference: null });
  }

  editReference(reference: AdminAdjustmentReference): void {
    this.itemDialog.set({ kind: 'ADJUSTMENT', type: null, reference });
  }

  onSaved(): void {
    this.notice.set('Cambios guardados.');
    this.load();
  }

  toggleCriterion(criterion: AdminCriterion): void {
    this.toggle(criterion.publicId, this.api.setCriterionActive(criterion.publicId, !criterion.activo), !criterion.activo);
  }

  toggleType(type: AdminCatalogType): void {
    const kind = this.tab() === 'space' ? 'space-types' : 'element-types';
    this.toggle(type.publicId, this.api.setTypeActive(kind, type.publicId, !type.activo), !type.activo);
  }

  toggleReference(reference: AdminAdjustmentReference): void {
    this.toggle(
      reference.publicId,
      this.api.setAdjustmentReferenceActive(reference.publicId, !reference.activo),
      !reference.activo,
    );
  }

  clearFilters(): void {
    this.search.set('');
    this.statusFilter.set('ALL');
  }

  private toggle(publicId: string, request: Observable<unknown>, activo: boolean): void {
    if (this.busyId()) {
      return;
    }
    this.busyId.set(publicId);
    this.loadError.set(null);
    request.subscribe({
      next: () => {
        this.busyId.set(null);
        this.notice.set(activo ? 'Registro activado.' : 'Registro desactivado: ya no aparece en la operación.');
        this.load();
      },
      error: (error: unknown) => {
        this.busyId.set(null);
        this.loadError.set(backendErrorMessage(error, 'No pudimos cambiar el estado.'));
      },
    });
  }

  private matchesStatus(activo: boolean): boolean {
    const filter = this.statusFilter();
    return filter === 'ALL' || (filter === 'ACTIVE') === activo;
  }

  private matchesSearch(text: string): boolean {
    const term = this.search().trim().toLowerCase();
    return !term || text.toLowerCase().includes(term);
  }
}
