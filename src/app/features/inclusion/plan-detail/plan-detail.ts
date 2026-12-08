import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import {
  PlanBarrier,
  PlanDetail,
  PlanSpace,
  ResponsibleOption,
  SpaceOption,
  UpdateBarrierRequest,
} from '../../../core/models/adjustment-plan';
import { CompanyContextService } from '../../../core/services/company-context-service';
import { ToastService } from '../../../core/services/toast-service';
import { ConfirmDialog } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { AddSpaceDialog } from '../add-space-dialog/add-space-dialog';
import { BarrierEditor } from '../barrier-editor/barrier-editor';
import { ViabilityPanel } from '../viability-panel/viability-panel';
import { InclusionApiService } from '../inclusion-api-service';
import {
  BARRIER_STATUS_BADGES,
  BARRIER_STATUS_LABELS,
  CORRECTIBILITY_LABELS,
  DISCARD_REASON_LABELS,
  formatCumplimiento,
  HABILITACION_BADGES,
  HABILITACION_LABELS,
  habilitacionHint,
  isOverdue,
  PLAN_MODE_LABELS,
  PLAN_NAME_MAX,
  PLAN_STATUS_BADGES,
  PLAN_STATUS_LABELS,
  PRIORITY_LABELS,
  TransitionAction,
  transitionAction,
} from '../plan-rules';

interface SpaceGroup {
  space: PlanSpace;
  /** Espacio que ya no esta en el plan: sus barreras quedan como historia. */
  retired: boolean;
  barriers: PlanBarrier[];
}

/**
 * Detalle y seguimiento de un plan (S2 y S3, Hito 6): indicadores, barreras
 * por espacio con edicion en linea, espacios que entran y salen, cambios de
 * estado y nombre. Cada operacion devuelve el detalle actualizado.
 */
@Component({
  selector: 'app-plan-detail',
  imports: [RouterLink, DatePipe, BarrierEditor, AddSpaceDialog, ConfirmDialog, ViabilityPanel],
  templateUrl: './plan-detail.html',
  styleUrl: './plan-detail.scss',
})
export class PlanDetailPage {
  private readonly api = inject(InclusionApiService);
  private readonly companyContext = inject(CompanyContextService);
  private readonly toast = inject(ToastService);
  private readonly planPublicId = inject(ActivatedRoute).snapshot.paramMap.get('planPublicId') ?? '';

  readonly company = this.companyContext.company;
  /** Enlaces al Modulo 2: solo para quien tiene su privilegio (S3, Hito 5). */
  readonly canOpenAccessibility = computed(() => this.companyContext.hasAnyPrivilege(['PLANES_ACCESIBILIDAD']));
  readonly plan = signal<PlanDetail | null>(null);
  readonly isLoading = signal(true);
  readonly loadError = signal<string | null>(null);

  readonly tab = signal<'seguimiento' | 'viabilidad'>('seguimiento');
  readonly openOnly = signal(false);
  readonly busy = signal(false);
  readonly pendingAction = signal<TransitionAction | null>(null);

  readonly editingName = signal(false);
  readonly nameDraft = signal('');

  readonly editingBarrier = signal<string | null>(null);
  readonly savingBarrier = signal(false);
  readonly barrierError = signal<string | null>(null);
  readonly barrierConflict = signal(false);
  readonly responsibles = signal<ResponsibleOption[] | null>(null);

  readonly addSpaceOpen = signal(false);
  readonly addingSpace = signal<string | null>(null);
  readonly spaceToRemove = signal<PlanSpace | null>(null);

  readonly statusLabels = PLAN_STATUS_LABELS;
  readonly statusBadges = PLAN_STATUS_BADGES;
  readonly modeLabels = PLAN_MODE_LABELS;
  readonly barrierLabels = BARRIER_STATUS_LABELS;
  readonly barrierBadges = BARRIER_STATUS_BADGES;
  readonly priorityLabels = PRIORITY_LABELS;
  readonly discardLabels = DISCARD_REASON_LABELS;
  readonly correctibilityLabels = CORRECTIBILITY_LABELS;
  readonly habilitacionLabels = HABILITACION_LABELS;
  readonly habilitacionBadges = HABILITACION_BADGES;
  readonly formatCumplimiento = formatCumplimiento;
  readonly isOverdue = isOverdue;
  readonly nameMax = PLAN_NAME_MAX;

  readonly actions = computed(() => {
    const plan = this.plan();
    return plan ? plan.transicionesPermitidas.map((target) => transitionAction(plan.estado, target)) : [];
  });

  readonly habilitacionHint = computed(() => {
    const plan = this.plan();
    return plan ? habilitacionHint(plan.indicadores.habilitacion, plan.indicadores.abiertas) : null;
  });

  readonly profileIds = computed(() => this.plan()?.perfiles.map((p) => p.publicId) ?? []);
  readonly spaceIds = computed(() => this.plan()?.espacios.map((s) => s.publicId) ?? []);
  readonly overdueCount = computed(() => (this.plan()?.barreras ?? []).filter((b) => isOverdue(b)).length);

  /** Barreras agrupadas por los espacios del plan; las de espacios retirados van al final. */
  readonly groups = computed<SpaceGroup[]>(() => {
    const plan = this.plan();
    if (!plan) {
      return [];
    }
    const visible = (b: PlanBarrier) => !this.openOnly() || b.estado === 'PENDIENTE' || b.estado === 'EN_PROCESO';
    const groups: SpaceGroup[] = plan.espacios.map((space) => ({
      space,
      retired: false,
      barriers: plan.barreras.filter((b) => b.espacioPublicId === space.publicId && visible(b)),
    }));
    const linked = new Set(plan.espacios.map((s) => s.publicId));
    const orphan = plan.barreras.filter((b) => !linked.has(b.espacioPublicId) && visible(b));
    if (orphan.length > 0) {
      groups.push({
        space: { publicId: '__retirados', nombre: 'Espacios retirados del plan', tipo: '', evaluado: true, activo: true },
        retired: true,
        barriers: orphan,
      });
    }
    return groups;
  });

  constructor() {
    this.load();
  }

  load(): void {
    const company = this.companyContext.company();
    if (!company) {
      this.isLoading.set(false);
      this.loadError.set('No hay una empresa seleccionada.');
      return;
    }
    this.isLoading.set(true);
    this.loadError.set(null);
    this.api.get(company.publicId, this.planPublicId).subscribe({
      next: (plan) => {
        this.isLoading.set(false);
        this.plan.set(plan);
      },
      error: (error: unknown) => {
        this.isLoading.set(false);
        this.loadError.set(backendErrorMessage(error, 'No pudimos cargar el plan.'));
      },
    });
  }

  /** Recarga tras un conflicto de edicion simultanea, descartando el editor abierto. */
  reloadAfterConflict(): void {
    this.closeEditor();
    this.load();
  }

  listPath(plan: PlanDetail): string {
    return plan.modo === 'PERSONA' ? '../../personas' : '../../puestos';
  }

  /** Desde la viabilidad: muestra la barrera en el seguimiento y la abre para editar. */
  goToBarrier(barrierPublicId: string): void {
    this.tab.set('seguimiento');
    this.openOnly.set(false);
    const barrier = this.plan()?.barreras.find((b) => b.publicId === barrierPublicId);
    if (barrier && this.plan()?.editable) {
      this.openEditor(barrier);
    }
    setTimeout(() => document.getElementById('barrera-' + barrierPublicId)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }

  // --- estado ---------------------------------------------------------------------

  requestTransition(action: TransitionAction): void {
    if (action.confirm) {
      this.pendingAction.set(action);
    } else {
      this.applyTransition(action);
    }
  }

  applyTransition(action: TransitionAction): void {
    this.busy.set(true);
    this.api.changeStatus(this.companyId(), this.planPublicId, action.target).subscribe({
      next: (plan) => {
        this.finish(plan, `Plan ${PLAN_STATUS_LABELS[plan.estado].toLowerCase()}.`);
        this.pendingAction.set(null);
        this.closeEditor();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.pendingAction.set(null);
        this.toast.error(backendErrorMessage(error, 'No pudimos cambiar el estado del plan.'));
      },
    });
  }

  // --- nombre ---------------------------------------------------------------------

  startRename(): void {
    this.nameDraft.set(this.plan()?.nombre ?? '');
    this.editingName.set(true);
  }

  onNameInput(event: Event): void {
    this.nameDraft.set((event.target as HTMLInputElement).value);
  }

  saveName(): void {
    const nombre = this.nameDraft().trim();
    if (!nombre || this.busy()) {
      return;
    }
    if (nombre === this.plan()?.nombre) {
      this.editingName.set(false);
      return;
    }
    this.busy.set(true);
    this.api.rename(this.companyId(), this.planPublicId, nombre).subscribe({
      next: (plan) => {
        this.finish(plan, 'Nombre actualizado.');
        this.editingName.set(false);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.toast.error(backendErrorMessage(error, 'No pudimos cambiar el nombre.'));
      },
    });
  }

  // --- barreras -------------------------------------------------------------------

  openEditor(barrier: PlanBarrier): void {
    this.editingBarrier.set(barrier.publicId);
    this.barrierError.set(null);
    this.barrierConflict.set(false);
    if (this.responsibles() === null) {
      this.api.responsibles(this.companyId(), this.planPublicId).subscribe({
        next: (list) => this.responsibles.set(list),
        error: () => this.responsibles.set([]),
      });
    }
  }

  closeEditor(): void {
    this.editingBarrier.set(null);
    this.barrierError.set(null);
    this.barrierConflict.set(false);
  }

  saveBarrier(barrier: PlanBarrier, payload: UpdateBarrierRequest): void {
    this.savingBarrier.set(true);
    this.barrierError.set(null);
    this.api.updateBarrier(this.companyId(), this.planPublicId, barrier.publicId, payload).subscribe({
      next: (plan) => {
        this.savingBarrier.set(false);
        this.plan.set(plan);
        this.closeEditor();
        this.toast.success('Barrera actualizada.');
      },
      error: (error: unknown) => {
        this.savingBarrier.set(false);
        this.barrierConflict.set(
          error instanceof HttpErrorResponse && error.status === 409 && /Otra persona/.test(error.error?.message ?? ''),
        );
        this.barrierError.set(backendErrorMessage(error, 'No pudimos guardar la barrera.'));
      },
    });
  }

  // --- espacios -------------------------------------------------------------------

  addSpace(space: SpaceOption): void {
    this.addingSpace.set(space.publicId);
    this.api.addSpace(this.companyId(), this.planPublicId, space.publicId).subscribe({
      next: (plan) => {
        this.addingSpace.set(null);
        this.addSpaceOpen.set(false);
        this.finish(plan, `«${space.nombre}» se agregó al plan.`);
      },
      error: (error: unknown) => {
        this.addingSpace.set(null);
        this.toast.error(backendErrorMessage(error, 'No pudimos agregar el espacio.'));
      },
    });
  }

  removeSpace(): void {
    const space = this.spaceToRemove();
    if (!space) {
      return;
    }
    this.busy.set(true);
    this.api.removeSpace(this.companyId(), this.planPublicId, space.publicId).subscribe({
      next: (plan) => {
        this.spaceToRemove.set(null);
        this.closeEditor();
        this.finish(plan, `«${space.nombre}» se retiró del plan.`);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.spaceToRemove.set(null);
        this.toast.error(backendErrorMessage(error, 'No pudimos retirar el espacio.'));
      },
    });
  }

  removeMessage(space: PlanSpace): string {
    return `Sus barreras pendientes o en proceso quedarán descartadas como «espacio retirado» y volverán si agregas «${space.nombre}» de nuevo. Las implementadas se conservan.`;
  }

  private finish(plan: PlanDetail, message: string): void {
    this.busy.set(false);
    this.plan.set(plan);
    this.toast.success(message);
  }

  private companyId(): string {
    return this.companyContext.company()?.publicId ?? '';
  }
}
