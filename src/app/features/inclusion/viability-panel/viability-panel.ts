import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import { PlanDetail, PlanViability, ProfileViability } from '../../../core/models/adjustment-plan';
import { InclusionApiService } from '../inclusion-api-service';
import {
  CRITICALITY_LABELS,
  HABILITACION_BADGES,
  HABILITACION_LABELS,
  personVerdict,
  rulesNote,
} from '../plan-rules';

/** Brechas visibles antes de «Ver todas». */
const GAPS_PREVIEW = 4;

/**
 * Viabilidad del plan (S4, Hito 6). Por persona: «¿puedo contratar a esta
 * persona y con que cambios?»; por puesto: como queda cada perfil
 * compatible. Se recarga cada vez que cambia el plan.
 */
@Component({
  selector: 'app-viability-panel',
  imports: [RouterLink],
  templateUrl: './viability-panel.html',
  styleUrl: './viability-panel.scss',
})
export class ViabilityPanel {
  private readonly api = inject(InclusionApiService);

  readonly companyPublicId = input.required<string>();
  readonly plan = input.required<PlanDetail>();

  /** Lleva a una barrera en la pestaña de seguimiento. */
  readonly barrierSelected = output<string>();

  readonly viability = signal<PlanViability | null>(null);
  readonly loadError = signal<string | null>(null);
  readonly showAllGaps = signal(false);

  readonly habilitacionLabels = HABILITACION_LABELS;
  readonly habilitacionBadges = HABILITACION_BADGES;
  readonly criticalityLabels = CRITICALITY_LABELS;

  readonly rules = computed(() => {
    const v = this.viability();
    return v ? rulesNote(v.reglas) : '';
  });

  readonly verdict = computed(() => {
    const persona = this.viability()?.persona;
    if (!persona) {
      return '';
    }
    return personVerdict(
      persona.habilitacion,
      persona.bloqueantesPendientes.length,
      persona.bloqueantesEnProceso.length,
      persona.puesto !== null,
    );
  });

  readonly gaps = computed(() => {
    const all = this.viability()?.persona?.brechas ?? [];
    return this.showAllGaps() ? all : all.slice(0, GAPS_PREVIEW);
  });

  readonly hiddenGaps = computed(() =>
    Math.max(0, (this.viability()?.persona?.brechas.length ?? 0) - GAPS_PREVIEW),
  );

  constructor() {
    // El detalle cambia de objeto con cada operacion: entonces se recalcula.
    effect(() => {
      const plan = this.plan();
      const company = this.companyPublicId();
      untracked(() => this.load(company, plan.publicId));
    });
  }

  load(companyPublicId = this.companyPublicId(), planPublicId = this.plan().publicId): void {
    this.loadError.set(null);
    this.api.viability(companyPublicId, planPublicId).subscribe({
      next: (viability) => this.viability.set(viability),
      error: (error: unknown) =>
        this.loadError.set(backendErrorMessage(error, 'No pudimos calcular la viabilidad del plan.')),
    });
  }

  profileNote(profile: ProfileViability): string {
    if (profile.habilitacion === 'HOY') {
      return 'Ninguna barrera lo impide';
    }
    const partes: string[] = [];
    if (profile.bloqueantesPendientes > 0) {
      partes.push(`${profile.bloqueantesPendientes} pendiente${profile.bloqueantesPendientes === 1 ? '' : 's'}`);
    }
    if (profile.bloqueantesEnProceso > 0) {
      partes.push(`${profile.bloqueantesEnProceso} en curso`);
    }
    const base = partes.join(' · ');
    return profile.fueraDelPlan > 0 && !profile.delPlan
      ? `${base} (${profile.fueraDelPlan} no incluida${profile.fueraDelPlan === 1 ? '' : 's'} en este plan)`
      : base;
  }
}
