import {
  ChecklistCriterion,
  ChecklistElement,
  ChecklistResult,
  Correctability,
  EvaluationCounters,
  SpaceEvaluationMode,
  VerificationType,
} from '../../core/models/accessibility';

/**
 * Reglas puras del checklist del Modulo 2 (S2, Hito 5). La decision de
 * CUMPLE / NO_CUMPLE por medida es la misma que aplica el backend
 * (SpaceEvaluationService.withinRange): la pantalla solo la anticipa.
 */

export const RESULT_LABELS: Record<ChecklistResult, string> = {
  PENDIENTE: 'Pendiente',
  CUMPLE: 'Cumple',
  NO_CUMPLE: 'No cumple',
  NO_APLICA: 'No aplica',
};

export const CORRECTABILITY_LABELS: Record<Correctability, string> = {
  CORREGIBLE: 'Corregible',
  PARCIALMENTE: 'Parcialmente',
  SIN_SOLUCION_VIABLE: 'Sin solución viable',
};

export const VERIFICATION_LABELS: Record<VerificationType, string> = {
  MEDICION: 'Medición',
  PRESENCIA: 'Presencia',
  CONDICIONAL: 'Condicional',
};

export const MODE_LABELS: Record<SpaceEvaluationMode, string> = {
  DETALLADO: 'Detallado — ingreso de medidas y verificación automática',
  SIMPLIFICADO: 'Simplificado — marcación Cumple / No cumple',
};

/** La medida se registra en modo detallado y en criterios con unidad. */
export function showsMeasure(mode: SpaceEvaluationMode, criterion: ChecklistCriterion): boolean {
  return mode === 'DETALLADO' && !!criterion.unidad;
}

export function inRange(criterion: ChecklistCriterion, value: number): boolean {
  return (criterion.minimo == null || value >= criterion.minimo) && (criterion.maximo == null || value <= criterion.maximo);
}

/** En criterios de MEDICION la medida decide el resultado; en los demas, no. */
export function measuredResult(criterion: ChecklistCriterion, value: number | null): ChecklistResult | null {
  if (value == null || criterion.tipoVerificacion !== 'MEDICION') {
    return null;
  }
  return inRange(criterion, value) ? 'CUMPLE' : 'NO_CUMPLE';
}

/** Rango exigido, con su equivalencia en centimetros cuando la unidad es metros (como el prototipo). */
export function rangeLabel(criterion: ChecklistCriterion): string {
  const unit = criterion.unidad ?? '';
  const cm = (v: number) => (unit === 'm' ? ` = ${round(v * 100)} cm` : '');
  const { minimo: min, maximo: max } = criterion;
  if (min != null && max != null) {
    return `${min}–${max} ${unit}${unit === 'm' ? ` (${round(min * 100)}–${round(max * 100)} cm)` : ''}`;
  }
  if (min != null) {
    return `mín. ${min} ${unit}${cm(min)}`;
  }
  if (max != null) {
    return `máx. ${max} ${unit}${cm(max)}`;
  }
  return unit;
}

export type MeasureParse = { value: number | null; error: string | null };

/** Acepta coma o punto decimal; vacio = sin medida. Hasta 3 decimales, no negativa. */
export function parseMeasure(text: string): MeasureParse {
  const raw = text.trim().replace(',', '.');
  if (!raw) {
    return { value: null, error: null };
  }
  if (!/^\d+(\.\d{1,3})?$/.test(raw)) {
    return { value: null, error: 'Escribe la medida con hasta 3 decimales, por ejemplo 0.90.' };
  }
  return { value: Number(raw), error: null };
}

/**
 * Aviso de un probable error de escala, como el prototipo: un valor muy por
 * encima de un maximo pequeño (0.10 por 0.010) o metros escritos en centimetros.
 */
export function decimalWarning(criterion: ChecklistCriterion, value: number | null): string | null {
  if (value == null || criterion.unidad !== 'm') {
    return null;
  }
  if (criterion.maximo != null && criterion.maximo < 0.1 && value > criterion.maximo * 5) {
    return `¿Quisiste decir ${(value / 10).toFixed(3)} m?`;
  }
  if (value >= 10) {
    return '¿Lo escribiste en centímetros? La medida va en metros (por ejemplo, 0.90).';
  }
  return null;
}

/** Motivo por el que aun no se puede publicar, o null. */
export function publishBlocker(counters: EvaluationCounters): string | null {
  if (counters.total === 0) {
    return 'El espacio no tiene elementos que evaluar.';
  }
  if (counters.pendientes > 0) {
    return `Faltan ${counters.pendientes} ${counters.pendientes === 1 ? 'criterio' : 'criterios'} por responder.`;
  }
  if (counters.sinCorregibilidad > 0) {
    return `Indica si es corregible en ${counters.sinCorregibilidad} ${counters.sinCorregibilidad === 1 ? 'barrera' : 'barreras'}.`;
  }
  return null;
}

/** Fila a la que ir: la primera pendiente o, si no hay, la primera barrera sin corregibilidad. */
export function firstToReview(elements: ChecklistElement[]): string | null {
  const rows = elements.flatMap((e) => e.resultados);
  return (
    rows.find((r) => r.resultado === 'PENDIENTE')?.publicId ??
    rows.find((r) => r.resultado === 'NO_CUMPLE' && !r.correctibilidad)?.publicId ??
    null
  );
}

/** Filas respondidas de un elemento, para su cabecera ("3/7 verificados"). */
export function answeredCount(element: ChecklistElement): number {
  return element.resultados.filter((r) => r.resultado !== 'PENDIENTE').length;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
