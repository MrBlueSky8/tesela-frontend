import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import { CatalogTypeItem, SpaceDetail } from '../../../core/models/accessibility';
import { CompanyContextService } from '../../../core/services/company-context-service';
import { ToastService } from '../../../core/services/toast-service';
import { AccessibilityApiService } from '../accessibility-api-service';
import {
  criteriaByType,
  ElementDraft,
  elementsError,
  newDraftKey,
  spaceLink,
  toElementRequests,
} from '../accessibility-rules';
import { ElementPicker } from '../element-picker/element-picker';

/**
 * Editar los elementos de un espacio con la misma grilla del asistente (S1,
 * Hito 5). Los que se quitan quedan retirados, no borrados: sus evaluaciones
 * anteriores se conservan, y si se vuelven a agregar con el mismo nombre y
 * tipo, son el mismo elemento.
 */
@Component({
  selector: 'app-space-elements',
  imports: [RouterLink, ElementPicker],
  templateUrl: './space-elements.html',
  styleUrl: './space-elements.scss',
})
export class SpaceElementsPage {
  private readonly api = inject(AccessibilityApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly company = inject(CompanyContextService).company;

  readonly sitePublicId = this.route.snapshot.paramMap.get('sitePublicId') ?? '';
  readonly spacePublicId = this.route.snapshot.paramMap.get('spacePublicId') ?? '';
  readonly detailLink = spaceLink(this.sitePublicId, this.spacePublicId);

  readonly detail = signal<SpaceDetail | null>(null);
  readonly elementTypes = signal<CatalogTypeItem[]>([]);
  readonly criteriaCount = signal<Record<string, number>>({});
  readonly drafts = signal<ElementDraft[]>([]);
  readonly loadError = signal<string | null>(null);
  readonly attempted = signal(false);
  readonly saving = signal(false);
  readonly saveError = signal<string | null>(null);

  readonly error = computed(() => elementsError(this.drafts(), false));

  /** Elementos que hoy existen y no quedan en la grilla: se retiraran al guardar. */
  readonly removed = computed(() => {
    const kept = new Set(this.drafts().map((d) => d.publicId).filter((id) => id !== null));
    return (this.detail()?.elementos ?? []).filter((e) => !kept.has(e.publicId));
  });

  readonly removedNames = computed(() => this.removed().map((e) => e.nombre).join(', '));

  constructor() {
    forkJoin({
      detail: this.api.space(this.companyId(), this.sitePublicId, this.spacePublicId),
      elementTypes: this.api.elementTypes(),
      criteria: this.api.criteria(),
    }).subscribe({
      next: ({ detail, elementTypes, criteria }) => {
        this.detail.set(detail);
        this.elementTypes.set(elementTypes);
        this.criteriaCount.set(criteriaByType(criteria));
        this.drafts.set(
          detail.elementos.map((e) => ({
            key: newDraftKey(),
            publicId: e.publicId,
            tipoElementoPublicId: e.tipo.publicId,
            tipoNombre: e.tipo.nombre,
            nombre: e.nombre,
          })),
        );
      },
      error: (error: unknown) =>
        this.loadError.set(backendErrorMessage(error, 'No pudimos cargar los elementos del espacio.')),
    });
  }

  save(): void {
    this.attempted.set(true);
    if (this.error() !== null) {
      return;
    }
    this.saving.set(true);
    this.saveError.set(null);
    this.api
      .replaceElements(this.companyId(), this.sitePublicId, this.spacePublicId, toElementRequests(this.drafts()))
      .subscribe({
        next: () => {
          this.toast.success('Elementos actualizados.');
          void this.router.navigate(this.detailLink);
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.saveError.set(backendErrorMessage(error, 'No pudimos guardar los elementos.'));
        },
      });
  }

  private companyId(): string {
    return this.company()?.publicId ?? '';
  }
}
