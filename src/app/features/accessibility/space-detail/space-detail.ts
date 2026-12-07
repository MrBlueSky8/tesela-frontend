import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import { SiteAreaItem, SpaceDetail } from '../../../core/models/accessibility';
import { CompanyContextService } from '../../../core/services/company-context-service';
import { ToastService } from '../../../core/services/toast-service';
import { ConfirmDialog } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { AccessibilityApiService } from '../accessibility-api-service';
import {
  elementTypeIcon,
  MODULE_ROUTE,
  nameError,
  SPACE_NAME_MAX,
  spaceBadge,
  spaceLink,
  spaceTypeIcon,
} from '../accessibility-rules';
import { MoveSpaceDialog } from '../move-space-dialog/move-space-dialog';

/**
 * Detalle de un espacio (S1, Hito 5): datos, elementos y acciones (renombrar,
 * mover de area, editar elementos, desactivar o reactivar). El checklist de
 * evaluacion se suma aqui en S2.
 */
@Component({
  selector: 'app-space-detail',
  imports: [RouterLink, DatePipe, ConfirmDialog, MoveSpaceDialog],
  templateUrl: './space-detail.html',
  styleUrl: './space-detail.scss',
})
export class SpaceDetailPage {
  private readonly api = inject(AccessibilityApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly company = inject(CompanyContextService).company;

  readonly sitePublicId = this.route.snapshot.paramMap.get('sitePublicId') ?? '';
  readonly spacePublicId = this.route.snapshot.paramMap.get('spacePublicId') ?? '';
  readonly moduleRoute = MODULE_ROUTE;
  readonly elementsLink = spaceLink(this.sitePublicId, this.spacePublicId, 'elementos');
  readonly nameMax = SPACE_NAME_MAX;
  readonly typeIcon = spaceTypeIcon;
  readonly elementIcon = elementTypeIcon;

  readonly detail = signal<SpaceDetail | null>(null);
  readonly loadError = signal<string | null>(null);
  readonly busy = signal(false);
  readonly actionError = signal<string | null>(null);

  readonly editingName = signal(false);
  readonly nameDraft = signal('');
  readonly areas = signal<SiteAreaItem[] | null>(null);
  readonly moving = signal(false);
  readonly confirmingStatus = signal(false);

  readonly badge = computed(() => {
    const current = this.detail();
    return current ? spaceBadge(current.espacio) : null;
  });

  readonly active = computed(() => this.detail()?.espacio.estado === 'ACTIVE');

  constructor() {
    this.load();
  }

  load(): void {
    this.loadError.set(null);
    this.api.space(this.companyId(), this.sitePublicId, this.spacePublicId).subscribe({
      next: (detail) => this.detail.set(detail),
      error: (error: unknown) => this.loadError.set(backendErrorMessage(error, 'No pudimos cargar el espacio.')),
    });
  }

  startRename(): void {
    this.nameDraft.set(this.detail()?.espacio.nombre ?? '');
    this.actionError.set(null);
    this.editingName.set(true);
  }

  onNameInput(event: Event): void {
    this.nameDraft.set((event.target as HTMLInputElement).value);
  }

  saveName(): void {
    const error = nameError(this.nameDraft(), SPACE_NAME_MAX, 'del espacio');
    if (error) {
      this.actionError.set(error);
      return;
    }
    this.run(
      this.api.renameSpace(this.companyId(), this.sitePublicId, this.spacePublicId, this.nameDraft().trim()),
      'Nombre actualizado.',
      () => this.editingName.set(false),
    );
  }

  openMove(): void {
    this.actionError.set(null);
    this.moving.set(true);
    if (this.areas() === null) {
      this.api.areas(this.companyId(), this.sitePublicId).subscribe({
        next: (areas) => this.areas.set(areas),
        error: (error: unknown) => this.actionError.set(backendErrorMessage(error, 'No pudimos cargar las áreas.')),
      });
    }
  }

  move(areaPublicId: string | null): void {
    this.run(
      this.api.moveSpace(this.companyId(), this.sitePublicId, this.spacePublicId, areaPublicId),
      'Espacio movido.',
      () => this.moving.set(false),
    );
  }

  toggleStatus(): void {
    const next = this.active() ? 'INACTIVE' : 'ACTIVE';
    this.run(
      this.api.changeSpaceStatus(this.companyId(), this.sitePublicId, this.spacePublicId, next),
      next === 'ACTIVE' ? 'Espacio reactivado.' : 'Espacio desactivado.',
      () => this.confirmingStatus.set(false),
    );
  }

  private run(request: Observable<SpaceDetail>, message: string, done: () => void): void {
    this.busy.set(true);
    this.actionError.set(null);
    request.subscribe({
      next: (detail) => {
        this.busy.set(false);
        this.detail.set(detail);
        done();
        this.toast.success(message);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.actionError.set(backendErrorMessage(error, 'No pudimos guardar el cambio.'));
      },
    });
  }

  private companyId(): string {
    return this.company()?.publicId ?? '';
  }
}
