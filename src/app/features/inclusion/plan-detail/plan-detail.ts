import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import { PlanBarrier, PlanDetail, PlanSpace } from '../../../core/models/adjustment-plan';
import { CompanyContextService } from '../../../core/services/company-context-service';
import { InclusionApiService } from '../inclusion-api-service';
import {
  BARRIER_STATUS_BADGES,
  BARRIER_STATUS_LABELS,
  CORRECTIBILITY_LABELS,
  DISCARD_REASON_LABELS,
  formatCumplimiento,
  HABILITACION_BADGES,
  HABILITACION_LABELS,
  PLAN_MODE_LABELS,
  PLAN_STATUS_BADGES,
  PLAN_STATUS_LABELS,
  PRIORITY_LABELS,
} from '../plan-rules';

interface SpaceGroup {
  space: PlanSpace;
  barriers: PlanBarrier[];
}

/**
 * Detalle de un plan (S2, Hito 6), de solo lectura: cabecera, indicadores y
 * barreras por espacio. La edicion llega con el seguimiento (S3).
 */
@Component({
  selector: 'app-plan-detail',
  imports: [RouterLink, DatePipe],
  templateUrl: './plan-detail.html',
  styleUrl: './plan-detail.scss',
})
export class PlanDetailPage {
  private readonly api = inject(InclusionApiService);
  private readonly companyContext = inject(CompanyContextService);
  private readonly planPublicId = inject(ActivatedRoute).snapshot.paramMap.get('planPublicId') ?? '';

  readonly plan = signal<PlanDetail | null>(null);
  readonly isLoading = signal(true);
  readonly loadError = signal<string | null>(null);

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

  /** Barreras agrupadas por los espacios del plan; las de espacios retirados van al final. */
  readonly groups = computed<SpaceGroup[]>(() => {
    const plan = this.plan();
    if (!plan) {
      return [];
    }
    const groups = plan.espacios.map((space) => ({
      space,
      barriers: plan.barreras.filter((b) => b.espacioPublicId === space.publicId),
    }));
    const linked = new Set(plan.espacios.map((s) => s.publicId));
    const orphan = plan.barreras.filter((b) => !linked.has(b.espacioPublicId));
    if (orphan.length > 0) {
      groups.push({
        space: { publicId: '', nombre: 'Espacios retirados del plan', tipo: '', evaluado: true },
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

  listPath(plan: PlanDetail): string {
    return plan.modo === 'PERSONA' ? '../../personas' : '../../puestos';
  }
}
