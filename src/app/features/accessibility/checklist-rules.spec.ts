import { ChecklistCriterion, ChecklistElement, ChecklistRow, EvaluationCounters } from '../../core/models/accessibility';
import {
  answeredCount,
  decimalWarning,
  firstToReview,
  inRange,
  measuredResult,
  parseMeasure,
  publishBlocker,
  rangeLabel,
  showsMeasure,
} from './checklist-rules';

function criterion(cambios: Partial<ChecklistCriterion> = {}): ChecklistCriterion {
  return {
    publicId: 'cri_1',
    orden: 3,
    norma: 'A.120',
    referencia: 'Art. 8',
    indicador: 'Ancho libre de la puerta',
    instruccion: 'Mida el vano',
    tipoVerificacion: 'MEDICION',
    unidad: 'm',
    dimension: 'Ancho',
    minimo: 0.9,
    maximo: null,
    criticidad: 'ALTA',
    diagramaUrl: null,
    ...cambios,
  };
}

function row(publicId: string, cambios: Partial<ChecklistRow> = {}): ChecklistRow {
  return { publicId, criterio: criterion(), resultado: 'PENDIENTE', valorMedido: null, correctibilidad: null, evidencias: [], ...cambios };
}

function counters(cambios: Partial<EvaluationCounters> = {}): EvaluationCounters {
  return { total: 5, pendientes: 0, cumple: 5, noCumple: 0, noAplica: 0, barrerasAlta: 0, sinCorregibilidad: 0, ...cambios };
}

describe('medidas', () => {
  it('solo se piden en modo detallado y en criterios con unidad', () => {
    expect(showsMeasure('DETALLADO', criterion())).toBe(true);
    expect(showsMeasure('SIMPLIFICADO', criterion())).toBe(false);
    expect(showsMeasure('DETALLADO', criterion({ unidad: null }))).toBe(false);
  });

  it('en MEDICION la medida decide el resultado, con limites inclusivos; en los demas no', () => {
    expect(inRange(criterion(), 0.9)).toBe(true);
    expect(measuredResult(criterion(), 0.85)).toBe('NO_CUMPLE');
    expect(measuredResult(criterion(), 1.2)).toBe('CUMPLE');
    expect(measuredResult(criterion({ minimo: null, maximo: 0.013 }), 0.013)).toBe('CUMPLE');
    expect(measuredResult(criterion({ tipoVerificacion: 'CONDICIONAL' }), 0.5)).toBeNull();
    expect(measuredResult(criterion(), null)).toBeNull();
  });

  it('muestra el rango con su equivalencia en centimetros', () => {
    expect(rangeLabel(criterion())).toBe('mín. 0.9 m = 90 cm');
    expect(rangeLabel(criterion({ minimo: null, maximo: 0.013 }))).toBe('máx. 0.013 m = 1.3 cm');
    expect(rangeLabel(criterion({ minimo: 0.8, maximo: 1.2 }))).toBe('0.8–1.2 m (80–120 cm)');
  });

  it('acepta coma decimal, hasta tres decimales y vacio', () => {
    expect(parseMeasure('0,95')).toEqual({ value: 0.95, error: null });
    expect(parseMeasure(' ')).toEqual({ value: null, error: null });
    expect(parseMeasure('0.1234').error).not.toBeNull();
    expect(parseMeasure('-1').error).not.toBeNull();
    expect(parseMeasure('abc').error).not.toBeNull();
  });

  it('avisa de errores de escala como el prototipo', () => {
    expect(decimalWarning(criterion({ minimo: null, maximo: 0.013 }), 0.1)).toBe('¿Quisiste decir 0.010 m?');
    expect(decimalWarning(criterion(), 90)).toContain('centímetros');
    expect(decimalWarning(criterion(), 0.95)).toBeNull();
  });
});

describe('publicar', () => {
  it('pide responder todo y la corregibilidad de cada barrera', () => {
    expect(publishBlocker(counters({ pendientes: 2 }))).toBe('Faltan 2 criterios por responder.');
    expect(publishBlocker(counters({ noCumple: 1, sinCorregibilidad: 1 }))).toBe('Indica si es corregible en 1 barrera.');
    expect(publishBlocker(counters({ total: 0 }))).toContain('no tiene elementos');
    expect(publishBlocker(counters())).toBeNull();
  });

  it('lleva a la primera pendiente y luego a la primera barrera sin corregibilidad', () => {
    const element = (resultados: ChecklistRow[]): ChecklistElement => ({
      publicId: 'eel_1',
      nombre: 'Puerta',
      tipo: { publicId: 'tel_1', nombre: 'Puerta', categoria: null },
      resultados,
    });
    expect(firstToReview([element([row('a', { resultado: 'CUMPLE' }), row('b')])])).toBe('b');
    expect(firstToReview([element([row('a', { resultado: 'NO_CUMPLE' }), row('b', { resultado: 'CUMPLE' })])])).toBe('a');
    expect(firstToReview([element([row('a', { resultado: 'NO_CUMPLE', correctibilidad: 'CORREGIBLE' })])])).toBeNull();
    expect(answeredCount(element([row('a', { resultado: 'NO_APLICA' }), row('b')]))).toBe(1);
  });
});
