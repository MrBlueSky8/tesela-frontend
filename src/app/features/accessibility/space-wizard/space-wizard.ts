import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import { CatalogTypeItem, SiteAreaItem } from '../../../core/models/accessibility';
import { CompanyContextService } from '../../../core/services/company-context-service';
import { ToastService } from '../../../core/services/toast-service';
import { AccessibilityApiService } from '../accessibility-api-service';
import {
  criteriaByType,
  ElementDraft,
  elementsError,
  nameError,
  SPACE_NAME_MAX,
  spaceLink,
  spaceTypeIcon,
  toElementRequests,
} from '../accessibility-rules';
import { ElementPicker } from '../element-picker/element-picker';

/**
 * Nuevo espacio, como el asistente del prototipo (S1, Hito 5): paso 1 tipo,
 * nombre y area; paso 2 elementos. Se guarda todo junto al final.
 */
@Component({
  selector: 'app-space-wizard',
  imports: [RouterLink, ElementPicker],
  templateUrl: './space-wizard.html',
  styleUrl: './space-wizard.scss',
})
export class SpaceWizard {
  private readonly api = inject(AccessibilityApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly company = inject(CompanyContextService).company;

  readonly sitePublicId = this.route.snapshot.paramMap.get('sitePublicId') ?? '';
  readonly steps = ['Tipo y nombre', 'Elementos del espacio'];
  readonly nameMax = SPACE_NAME_MAX;
  readonly typeIcon = spaceTypeIcon;

  readonly spaceTypes = signal<CatalogTypeItem[]>([]);
  readonly elementTypes = signal<CatalogTypeItem[]>([]);
  readonly criteriaCount = signal<Record<string, number>>({});
  readonly areas = signal<SiteAreaItem[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  readonly step = signal(0);
  readonly attempted = signal(false);
  readonly saving = signal(false);
  readonly saveError = signal<string | null>(null);

  readonly tipo = signal<string | null>(null);
  readonly nombre = signal('');
  readonly area = signal<string | null>(this.route.snapshot.queryParamMap.get('area'));
  readonly drafts = signal<ElementDraft[]>([]);

  readonly currentError = computed(() => {
    if (this.step() === 0) {
      return this.tipo() ? nameError(this.nombre(), SPACE_NAME_MAX, 'del espacio') : 'Elige el tipo de espacio.';
    }
    return elementsError(this.drafts(), true);
  });

  readonly totalCriteria = computed(() =>
    this.drafts().reduce((total, d) => total + (this.criteriaCount()[d.tipoElementoPublicId] ?? 0), 0),
  );

  constructor() {
    const companyId = this.companyId();
    forkJoin({
      spaceTypes: this.api.spaceTypes(),
      elementTypes: this.api.elementTypes(),
      criteria: this.api.criteria(),
      areas: this.api.areas(companyId, this.sitePublicId),
    }).subscribe({
      next: ({ spaceTypes, elementTypes, criteria, areas }) => {
        this.spaceTypes.set(spaceTypes);
        this.elementTypes.set(elementTypes);
        this.criteriaCount.set(criteriaByType(criteria));
        this.areas.set(areas);
        if (!areas.some((a) => a.publicId === this.area())) {
          this.area.set(null);
        }
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.loadError.set(backendErrorMessage(error, 'No pudimos cargar los datos para crear el espacio.'));
      },
    });
  }

  chooseType(type: CatalogTypeItem): void {
    this.tipo.set(type.publicId);
    if (!this.nombre().trim()) {
      this.nombre.set(type.nombre);
    }
  }

  onName(event: Event): void {
    this.nombre.set((event.target as HTMLInputElement).value);
  }

  onArea(event: Event): void {
    this.area.set((event.target as HTMLSelectElement).value || null);
  }

  next(): void {
    this.attempted.set(true);
    if (this.currentError() === null) {
      this.attempted.set(false);
      this.step.set(this.step() + 1);
    }
  }

  back(): void {
    this.attempted.set(false);
    this.step.set(this.step() - 1);
  }

  save(): void {
    this.attempted.set(true);
    const tipo = this.tipo();
    if (this.currentError() !== null || !tipo) {
      return;
    }
    this.saving.set(true);
    this.saveError.set(null);
    this.api
      .createSpace(this.companyId(), this.sitePublicId, {
        nombre: this.nombre().trim(),
        tipoEspacioPublicId: tipo,
        areaPublicId: this.area(),
        elementos: toElementRequests(this.drafts()),
      })
      .subscribe({
        next: (detail) => {
          this.toast.success(`Espacio «${detail.espacio.nombre}» creado.`);
          void this.router.navigate(spaceLink(this.sitePublicId, detail.espacio.publicId));
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.saveError.set(backendErrorMessage(error, 'No pudimos crear el espacio.'));
        },
      });
  }

  private companyId(): string {
    return this.company()?.publicId ?? '';
  }
}
