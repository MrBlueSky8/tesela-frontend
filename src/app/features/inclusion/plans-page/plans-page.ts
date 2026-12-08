import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import { PlanMode, PlanStatus, PlanSummary } from '../../../core/models/adjustment-plan';
import { CompanyContextService } from '../../../core/services/company-context-service';
import { InclusionApiService } from '../inclusion-api-service';
import { formatCumplimiento, PLAN_STATUS_BADGES, PLAN_STATUS_LABELS } from '../plan-rules';

/**
 * Planes de la empresa en un modo (por persona o por puesto), de las sedes
 * que el usuario alcanza. El modo llega en los datos de la ruta.
 */
@Component({
  selector: 'app-plans-page',
  imports: [RouterLink, DatePipe],
  templateUrl: './plans-page.html',
  styleUrl: './plans-page.scss',
})
export class PlansPage {
  private readonly api = inject(InclusionApiService);
  private readonly companyContext = inject(CompanyContextService);

  readonly modo: PlanMode = inject(ActivatedRoute).snapshot.data['modo'] === 'PUESTO' ? 'PUESTO' : 'PERSONA';
  readonly company = this.companyContext.company;

  readonly plans = signal<PlanSummary[]>([]);
  readonly isLoading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly search = signal('');
  readonly statusFilter = signal<PlanStatus | ''>('');

  readonly statusLabels = PLAN_STATUS_LABELS;
  readonly statusBadges = PLAN_STATUS_BADGES;
  readonly statuses = Object.keys(PLAN_STATUS_LABELS) as PlanStatus[];
  readonly formatCumplimiento = formatCumplimiento;

  readonly filtered = computed(() => {
    const termino = normalize(this.search());
    const estado = this.statusFilter();
    return this.plans().filter((plan) => {
      if (estado && plan.estado !== estado) {
        return false;
      }
      if (!termino) {
        return true;
      }
      const texto = `${plan.nombre} ${plan.postulante?.nombre ?? ''} ${plan.puesto?.nombre ?? ''} ${plan.perfiles.join(' ')} ${plan.sede.nombre}`;
      return normalize(texto).includes(termino);
    });
  });

  readonly stats = computed(() => {
    const todos = this.plans();
    return {
      enCurso: todos.filter((p) => p.estado === 'ACTIVO' || p.estado === 'PAUSADO').length,
      borradores: todos.filter((p) => p.estado === 'BORRADOR').length,
      abiertas: todos
        .filter((p) => p.estado !== 'ARCHIVADO')
        .reduce((total, p) => total + p.barrerasAbiertas, 0),
    };
  });

  constructor() {
    this.load();
  }

  load(): void {
    const company = this.company();
    if (!company) {
      this.isLoading.set(false);
      this.loadError.set('No hay una empresa seleccionada.');
      return;
    }
    this.isLoading.set(true);
    this.loadError.set(null);
    this.api.list(company.publicId, { modo: this.modo }).subscribe({
      next: (plans) => {
        this.isLoading.set(false);
        this.plans.set(plans);
      },
      error: (error: unknown) => {
        this.isLoading.set(false);
        this.loadError.set(backendErrorMessage(error, 'No pudimos cargar los planes.'));
      },
    });
  }

  onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  onFilter(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value as PlanStatus | '');
  }

  subject(plan: PlanSummary): string {
    if (plan.modo === 'PERSONA') {
      return plan.puesto ? `${plan.postulante?.nombre} · ${plan.puesto.nombre}` : (plan.postulante?.nombre ?? '');
    }
    return `${plan.puesto?.nombre ?? ''} · ${plan.perfiles.join(', ')}`;
  }
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}
