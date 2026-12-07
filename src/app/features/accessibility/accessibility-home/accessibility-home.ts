import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, Observable } from 'rxjs';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import { AccessibilitySite, SiteAreaItem, SpaceSummary } from '../../../core/models/accessibility';
import { CompanyContextService } from '../../../core/services/company-context-service';
import { ToastService } from '../../../core/services/toast-service';
import { ConfirmDialog } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { AccessibilityApiService } from '../accessibility-api-service';
import { groupByArea, MODULE_ROUTE, spaceBadge, spaceLink, spaceTypeIcon } from '../accessibility-rules';
import { AreaDialog } from '../area-dialog/area-dialog';
import { formatCompliance } from '../summary-rules';
import { MoveSpaceDialog } from '../move-space-dialog/move-space-dialog';

/**
 * Inicio del Modulo 2, como la pantalla principal del prototipo (S1, Hito 5):
 * la sede elegida, sus areas con las tarjetas de espacios y los espacios sin
 * area. La sede va en la URL (?sede=) para volver a ella.
 */
@Component({
  selector: 'app-accessibility-home',
  imports: [RouterLink, AreaDialog, MoveSpaceDialog, ConfirmDialog],
  templateUrl: './accessibility-home.html',
  styleUrl: './accessibility-home.scss',
})
export class AccessibilityHome {
  private readonly api = inject(AccessibilityApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  readonly company = inject(CompanyContextService).company;

  readonly moduleRoute = MODULE_ROUTE;
  readonly typeIcon = spaceTypeIcon;
  readonly badge = spaceBadge;
  readonly formatCompliance = formatCompliance;

  readonly sites = signal<AccessibilitySite[] | null>(null);
  readonly site = signal<string | null>(null);
  readonly areas = signal<SiteAreaItem[]>([]);
  readonly spaces = signal<SpaceSummary[]>([]);
  readonly includeInactive = signal(false);
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);

  readonly busy = signal(false);
  readonly dialogError = signal<string | null>(null);
  /** Area que se renombra; 'nueva' para crear una. */
  readonly areaDialog = signal<SiteAreaItem | 'nueva' | null>(null);
  readonly areaToDelete = signal<SiteAreaItem | null>(null);
  readonly spaceToMove = signal<SpaceSummary | null>(null);
  readonly spaceToDeactivate = signal<SpaceSummary | null>(null);

  readonly groups = computed(() => groupByArea(this.areas(), this.spaces()));
  readonly currentSite = computed(() => this.sites()?.find((s) => s.publicId === this.site()) ?? null);

  readonly stats = computed(() => {
    const active = this.spaces().filter((s) => s.estado === 'ACTIVE');
    return {
      total: active.length,
      evaluados: active.filter((s) => s.evaluacion === 'EVALUADA').length,
      conBarreras: active.filter((s) => s.barrerasAlta + s.barrerasMedia > 0).length,
      pendientes: active.filter((s) => s.evaluacion !== 'EVALUADA').length,
    };
  });

  constructor() {
    this.api.sites(this.companyId()).subscribe({
      next: (sites) => {
        this.sites.set(sites);
        const wanted = this.route.snapshot.queryParamMap.get('sede');
        const chosen = sites.find((s) => s.publicId === wanted) ?? (sites.length === 1 ? sites[0] : null);
        if (chosen) {
          this.selectSite(chosen.publicId);
        }
      },
      error: (error: unknown) => this.loadError.set(backendErrorMessage(error, 'No pudimos cargar tus sedes.')),
    });
  }

  onSite(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value) {
      this.selectSite(value);
    }
  }

  selectSite(sitePublicId: string): void {
    this.site.set(sitePublicId);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { sede: sitePublicId },
      replaceUrl: true,
    });
    this.load();
  }

  toggleInactive(event: Event): void {
    this.includeInactive.set((event.target as HTMLInputElement).checked);
    this.load();
  }

  load(): void {
    const site = this.site();
    if (!site) {
      return;
    }
    this.loading.set(true);
    this.loadError.set(null);
    forkJoin({
      areas: this.api.areas(this.companyId(), site),
      spaces: this.api.spaces(this.companyId(), site, this.includeInactive()),
    }).subscribe({
      next: ({ areas, spaces }) => {
        this.loading.set(false);
        this.areas.set(areas);
        this.spaces.set(spaces);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.loadError.set(backendErrorMessage(error, 'No pudimos cargar los espacios de la sede.'));
      },
    });
  }

  link(space: SpaceSummary): string[] {
    return spaceLink(this.site() ?? '', space.publicId);
  }

  newSpace(area: SiteAreaItem | null): void {
    void this.router.navigate([MODULE_ROUTE, 'sedes', this.site(), 'espacios', 'nuevo'], {
      queryParams: area ? { area: area.publicId } : {},
    });
  }

  // --- areas -------------------------------------------------------------------

  openAreaDialog(area: SiteAreaItem | 'nueva'): void {
    this.dialogError.set(null);
    this.areaDialog.set(area);
  }

  saveArea(nombre: string): void {
    const target = this.areaDialog();
    const site = this.site();
    if (!target || !site) {
      return;
    }
    const request =
      target === 'nueva'
        ? this.api.createArea(this.companyId(), site, nombre)
        : this.api.renameArea(this.companyId(), site, target.publicId, nombre);
    this.run(request, target === 'nueva' ? 'Área creada.' : 'Área renombrada.', () => this.areaDialog.set(null));
  }

  deleteArea(): void {
    const area = this.areaToDelete();
    const site = this.site();
    if (!area || !site) {
      return;
    }
    this.run(this.api.deleteArea(this.companyId(), site, area.publicId), 'Área eliminada.', () =>
      this.areaToDelete.set(null),
    );
  }

  // --- espacios ----------------------------------------------------------------

  openMove(space: SpaceSummary): void {
    this.dialogError.set(null);
    this.spaceToMove.set(space);
  }

  move(areaPublicId: string | null): void {
    const space = this.spaceToMove();
    const site = this.site();
    if (!space || !site) {
      return;
    }
    this.run(this.api.moveSpace(this.companyId(), site, space.publicId, areaPublicId), 'Espacio movido.', () =>
      this.spaceToMove.set(null),
    );
  }

  openDeactivate(space: SpaceSummary): void {
    this.dialogError.set(null);
    this.spaceToDeactivate.set(space);
  }

  setStatus(space: SpaceSummary, estado: 'ACTIVE' | 'INACTIVE'): void {
    const site = this.site();
    if (!site) {
      return;
    }
    this.run(
      this.api.changeSpaceStatus(this.companyId(), site, space.publicId, estado),
      estado === 'ACTIVE' ? 'Espacio reactivado.' : 'Espacio desactivado.',
      () => this.spaceToDeactivate.set(null),
    );
  }

  private run(request: Observable<unknown>, message: string, done: () => void): void {
    this.busy.set(true);
    this.dialogError.set(null);
    request.subscribe({
      next: () => {
        this.busy.set(false);
        done();
        this.toast.success(message);
        this.load();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        const text = backendErrorMessage(error, 'No pudimos guardar el cambio.');
        this.dialogError.set(text);
        if (this.areaToDelete() || this.spaceToDeactivate()) {
          this.toast.error(text);
          this.areaToDelete.set(null);
          this.spaceToDeactivate.set(null);
        }
      },
    });
  }

  private companyId(): string {
    return this.company()?.publicId ?? '';
  }
}
