import { Component, computed, effect, input, output, signal } from '@angular/core';

import {
  ChecklistResult,
  ChecklistRow,
  Correctability,
  SpaceEvaluationMode,
  UpdateResultRequest,
} from '../../../core/models/accessibility';
import {
  CORRECTABILITY_LABELS,
  decimalWarning,
  measuredResult,
  parseMeasure,
  rangeLabel,
  showsMeasure,
  VERIFICATION_LABELS,
} from '../checklist-rules';

/**
 * Una fila del checklist, como en el prototipo (S2, Hito 5): urgencia y tipo
 * de verificacion, indicador, referencia e instruccion, Cumple / No cumple /
 * N/A, la medida en modo detallado y la corregibilidad de una barrera. Emite
 * cada respuesta; el padre la guarda.
 */
@Component({
  selector: 'app-checklist-row',
  templateUrl: './checklist-row.html',
  styleUrl: './checklist-row.scss',
})
export class ChecklistRowComponent {
  readonly row = input.required<ChecklistRow>();
  readonly mode = input.required<SpaceEvaluationMode>();
  readonly editable = input(true);
  readonly saving = input(false);
  readonly error = input<string | null>(null);

  readonly answered = output<UpdateResultRequest>();
  /** Abrir las fotos de la fila (S5). */
  readonly photos = output<void>();

  readonly verificationLabels = VERIFICATION_LABELS;
  readonly correctabilityLabels = CORRECTABILITY_LABELS;
  readonly correctabilities = Object.keys(CORRECTABILITY_LABELS) as Correctability[];
  readonly results: { value: ChecklistResult; label: string; icon: string }[] = [
    { value: 'CUMPLE', label: 'Cumple', icon: 'check' },
    { value: 'NO_CUMPLE', label: 'No cumple', icon: 'x' },
    { value: 'NO_APLICA', label: 'N/A', icon: 'minus' },
  ];

  /** Texto de la medida mientras se escribe; se guarda al salir del campo. */
  readonly measureText = signal('');
  readonly measureError = signal<string | null>(null);

  readonly criterion = computed(() => this.row().criterio);
  readonly withMeasure = computed(() => showsMeasure(this.mode(), this.criterion()));
  readonly range = computed(() => rangeLabel(this.criterion()));
  /** En una MEDICION con medida, Cumple / No cumple los decide la medida (como en el servidor). */
  readonly decidedByMeasure = computed(
    () => this.withMeasure() && this.criterion().tipoVerificacion === 'MEDICION' && this.row().valorMedido != null,
  );
  readonly warning = computed(() => decimalWarning(this.criterion(), parseMeasure(this.measureText()).value));
  readonly measureOk = computed(() => {
    const value = parseMeasure(this.measureText()).value;
    return value == null ? null : measuredResult(this.criterion(), value) ?? null;
  });

  constructor() {
    // Lo guardado manda: al llegar la fila del servidor se refleja su medida.
    effect(() => {
      const value = this.row().valorMedido;
      this.measureText.set(value == null ? '' : String(value));
      this.measureError.set(null);
    });
  }

  isLocked(resultado: ChecklistResult): boolean {
    return resultado !== 'NO_APLICA' && this.decidedByMeasure();
  }

  choose(resultado: ChecklistResult): void {
    const current = this.row();
    this.answered.emit({
      resultado,
      valorMedido: resultado === 'NO_APLICA' || !this.withMeasure() ? null : current.valorMedido,
      correctibilidad: resultado === 'NO_CUMPLE' ? current.correctibilidad : null,
    });
  }

  chooseCorrectability(correctibilidad: Correctability): void {
    this.answered.emit({ resultado: 'NO_CUMPLE', valorMedido: this.row().valorMedido, correctibilidad });
  }

  onMeasureInput(event: Event): void {
    this.measureText.set((event.target as HTMLInputElement).value);
    this.measureError.set(null);
  }

  /** Al salir del campo (o Enter): se guarda; en MEDICION decide el resultado. */
  commitMeasure(): void {
    const { value, error } = parseMeasure(this.measureText());
    if (error) {
      this.measureError.set(error);
      return;
    }
    const current = this.row();
    if (value === current.valorMedido) {
      return;
    }
    const derived = measuredResult(this.criterion(), value);
    const resultado = derived ?? (current.resultado === 'NO_APLICA' && value != null ? 'PENDIENTE' : current.resultado);
    this.answered.emit({
      resultado,
      valorMedido: value,
      correctibilidad: resultado === 'NO_CUMPLE' ? current.correctibilidad : null,
    });
  }
}
