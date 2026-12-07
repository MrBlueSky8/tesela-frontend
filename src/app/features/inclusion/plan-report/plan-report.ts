import { DatePipe, Location } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import { PlanBarrier, PlanDetail, PlanViability } from '../../../core/models/adjustment-plan';
import { CompanyContextService } from '../../../core/services/company-context-service';
import { InclusionApiService } from '../inclusion-api-service';
import {
  BARRIER_STATUS_LABELS,
  CORRECTIBILITY_LABELS,
  CRITICALITY_LABELS,
  discardedSummary,
  DISCARD_REASON_LABELS,
  formatCumplimiento,
  HABILITACION_LABELS,
  isOverdue,
  PLAN_MODE_LABELS,
  PLAN_STATUS_LABELS,
  personVerdict,
  PRIORITY_LABELS,
  reportGroups,
  rulesNote,
} from '../plan-rules';

/**
 * Informe imprimible del plan (S5, Hito 6): el «Exportar» del prototipo con
 * el formato del informe del Hito 4. Se imprime o se guarda como PDF desde el
 * navegador; el Anexo 1 excluye los reportes PDF avanzados, asi que no hay
 * generador en el servidor.
 */
@Component({
  selector: 'app-plan-report',
  imports: [DatePipe],
  templateUrl: './plan-report.html',
  styleUrl: './plan-report.scss',
})
export class PlanReport {
  private readonly api = inject(InclusionApiService);
  private readonly location = inject(Location);
  private readonly companyContext = inject(CompanyContextService);
  private readonly planPublicId = inject(ActivatedRoute).snapshot.paramMap.get('planPublicId') ?? '';

  readonly company = this.companyContext.company;
  readonly emitidoEn = new Date();

  readonly plan = signal<PlanDetail | null>(null);
  readonly viability = signal<PlanViability | null>(null);
  readonly isLoading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly includeDiscarded = signal(false);

  readonly statusLabels = PLAN_STATUS_LABELS;
  readonly modeLabels = PLAN_MODE_LABELS;
  readonly barrierLabels = BARRIER_STATUS_LABELS;
  readonly priorityLabels = PRIORITY_LABELS;
  readonly discardLabels = DISCARD_REASON_LABELS;
  readonly correctibilityLabels = CORRECTIBILITY_LABELS;
  readonly criticalityLabels = CRITICALITY_LABELS;
  readonly habilitacionLabels = HABILITACION_LABELS;
  readonly formatCumplimiento = formatCumplimiento;
  readonly isOverdue = isOverdue;

  readonly groups = computed(() => {
    const plan = this.plan();
    return plan ? reportGroups(plan, this.includeDiscarded()) : [];
  });

  readonly discarded = computed(() => discardedSummary(this.plan()?.barreras ?? []));
  readonly overdue = computed(() => (this.plan()?.barreras ?? []).filter((b) => isOverdue(b)).length);
  readonly rules = computed(() => {
    const v = this.viability();
    return v ? rulesNote(v.reglas) : '';
  });

  readonly verdict = computed(() => {
    const v = this.viability();
    if (v?.persona) {
      const p = v.persona;
      return personVerdict(p.habilitacion, p.bloqueantesPendientes.length, p.bloqueantesEnProceso.length, p.puesto !== null);
    }
    if (v?.puesto) {
      const total = v.puesto.perfiles.length;
      const hoy = v.puesto.perfiles.filter((p) => p.habilitacion === 'HOY').length;
      return `${hoy} de ${total} ${total === 1 ? 'perfil compatible queda habilitado' : 'perfiles compatibles quedan habilitados'} hoy en los espacios del plan.`;
    }
    return '';
  });

  constructor() {
    const company = this.company();
    if (!company || !this.planPublicId) {
      this.isLoading.set(false);
      this.loadError.set('No pudimos identificar el plan.');
      return;
    }
    forkJoin({
      plan: this.api.get(company.publicId, this.planPublicId),
      viability: this.api.viability(company.publicId, this.planPublicId),
    }).subscribe({
      next: ({ plan, viability }) => {
        this.isLoading.set(false);
        this.plan.set(plan);
        this.viability.set(viability);
      },
      error: (error: unknown) => {
        this.isLoading.set(false);
        this.loadError.set(backendErrorMessage(error, 'No pudimos preparar el informe del plan.'));
      },
    });
  }

  onIncludeDiscarded(event: Event): void {
    this.includeDiscarded.set((event.target as HTMLInputElement).checked);
  }

  imprimir(): void {
    window.print();
  }

  volver(): void {
    this.location.back();
  }

  statusText(barrier: PlanBarrier): string {
    const base = this.barrierLabels[barrier.estado];
    if (barrier.estado === 'IMPLEMENTADO' && barrier.solucionParcial) {
      return `${base} (parcial)`;
    }
    if (barrier.motivoDescarte) {
      return `${base}: ${this.discardLabels[barrier.motivoDescarte].toLowerCase()}`;
    }
    return base;
  }
}
