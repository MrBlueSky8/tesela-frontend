import { Component, computed, input, OnInit, output, signal } from '@angular/core';

import {
  BarrierPriority,
  BarrierStatus,
  PlanBarrier,
  ResponsibleOption,
  UpdateBarrierRequest,
} from '../../../core/models/adjustment-plan';
import {
  BARRIER_STATUS_LABELS,
  barrierDraftError,
  BarrierDraft,
  isSystemDiscarded,
  OBSERVATIONS_MAX,
  PRIORITY_LABELS,
  suggestedDeadline,
} from '../plan-rules';

/**
 * Edicion en linea de una barrera del plan (S3, Hito 6): estado, prioridad,
 * responsable, fecha limite, observaciones y solucion parcial. Envia la
 * fecha de actualizacion que vio, para que el backend rechace si otra
 * persona la cambio entretanto.
 */
@Component({
  selector: 'app-barrier-editor',
  templateUrl: './barrier-editor.html',
  styleUrl: './barrier-editor.scss',
})
export class BarrierEditor implements OnInit {
  readonly barrier = input.required<PlanBarrier>();
  readonly responsibles = input<ResponsibleOption[] | null>(null);
  readonly diasAlta = input(30);
  readonly diasMedia = input(90);
  readonly saving = input(false);

  readonly saved = output<UpdateBarrierRequest>();
  readonly cancelled = output<void>();

  readonly statuses = Object.keys(BARRIER_STATUS_LABELS) as BarrierStatus[];
  readonly priorities = Object.keys(PRIORITY_LABELS) as BarrierPriority[];
  readonly statusLabels = BARRIER_STATUS_LABELS;
  readonly priorityLabels = PRIORITY_LABELS;
  readonly observationsMax = OBSERVATIONS_MAX;
  readonly idPrefix = `be-${Math.random().toString(36).slice(2, 8)}`;

  readonly draft = signal<BarrierDraft>({
    estado: 'PENDIENTE',
    prioridad: 'NORMAL',
    responsable: null,
    fechaLimite: null,
    observaciones: '',
    solucionParcial: false,
  });
  readonly attempted = signal(false);

  readonly locked = computed(() => isSystemDiscarded(this.barrier()));
  readonly error = computed(() => barrierDraftError(this.draft(), this.barrier()));
  readonly suggestion = computed(() =>
    suggestedDeadline(this.barrier().urgencia, this.diasAlta(), this.diasMedia()),
  );
  readonly suggestionDays = computed(() => (this.barrier().urgencia === 'ALTA' ? this.diasAlta() : this.diasMedia()));

  ngOnInit(): void {
    const b = this.barrier();
    this.draft.set({
      estado: b.estado,
      prioridad: b.prioridad ?? (b.urgencia === 'ALTA' ? 'ALTA' : 'NORMAL'),
      responsable: b.responsable?.publicId ?? null,
      fechaLimite: b.fechaLimite,
      observaciones: b.observaciones ?? '',
      solucionParcial: b.solucionParcial,
    });
  }

  onStatus(event: Event): void {
    const estado = (event.target as HTMLSelectElement).value as BarrierStatus;
    this.patch({ estado, solucionParcial: estado === 'IMPLEMENTADO' ? this.draft().solucionParcial : false });
  }

  onPriority(event: Event): void {
    this.patch({ prioridad: (event.target as HTMLSelectElement).value as BarrierPriority });
  }

  onResponsible(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.patch({ responsable: value || null });
  }

  onDeadline(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.patch({ fechaLimite: value || null });
  }

  useSuggestion(): void {
    this.patch({ fechaLimite: this.suggestion() });
  }

  onObservations(event: Event): void {
    this.patch({ observaciones: (event.target as HTMLTextAreaElement).value });
  }

  onPartial(event: Event): void {
    this.patch({ solucionParcial: (event.target as HTMLInputElement).checked });
  }

  submit(): void {
    this.attempted.set(true);
    if (this.error() || this.saving()) {
      return;
    }
    const d = this.draft();
    this.saved.emit({
      estado: d.estado,
      prioridad: d.prioridad,
      responsablePublicId: d.responsable,
      fechaLimite: d.fechaLimite,
      observaciones: d.observaciones.trim() || null,
      solucionParcial: d.solucionParcial,
      fechaActualizacion: this.barrier().fechaActualizacion,
    });
  }

  private patch(cambios: Partial<BarrierDraft>): void {
    this.draft.update((d) => ({ ...d, ...cambios }));
  }
}
