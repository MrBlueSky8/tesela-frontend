import { SummarySpaceRow } from '../../core/models/accessibility';
import {
  complianceWidth,
  coverageLabel,
  formatCompliance,
  mostBarriers,
  mostPossibilities,
  pendingSpaces,
} from './summary-rules';

function row(nombre: string, cambios: Partial<SummarySpaceRow> = {}): SummarySpaceRow {
  return {
    publicId: nombre,
    nombre,
    tipo: 'Oficina',
    area: null,
    estado: 'ACCESIBLE',
    cumplimiento: 100,
    cumple: 5,
    noCumple: 0,
    barrerasAlta: 0,
    barrerasMedia: 0,
    sinSolucion: 0,
    evaluacionPublicId: 'eev_' + nombre,
    fechaEvaluacion: '2026-12-07T10:00:00Z',
    ...cambios,
  };
}

describe('formato', () => {
  it('muestra el porcentaje como en los planes (es-PE) y sin datos cuando no hay nada verificable', () => {
    expect(formatCompliance(66.7)).toBe('66.7 %');
    expect(formatCompliance(60)).toBe('60 %');
    expect(formatCompliance(null)).toBe('Sin datos');
    expect(complianceWidth(null)).toBe(0);
    expect(complianceWidth(66.7)).toBe(66.7);
  });

  it('describe la cobertura', () => {
    expect(coverageLabel(3, 4)).toBe('3 de 4 espacios evaluados');
    expect(coverageLabel(0, 0)).toContain('no tiene espacios');
  });
});

describe('rankings', () => {
  const rows = [
    row('Accesible', {}),
    row('Media', { estado: 'CON_BARRERAS', cumplimiento: 80, barrerasMedia: 2, noCumple: 2 }),
    row('Alta', { estado: 'CON_BARRERAS', cumplimiento: 90, barrerasAlta: 1, noCumple: 1 }),
    row('Sin datos', { cumplimiento: null, cumple: 0 }),
    row('Pendiente', { estado: 'SIN_EVALUAR', cumplimiento: null, evaluacionPublicId: null }),
  ];

  it('mayores barreras: urgencia alta primero; sin barreras y sin evaluar no entran', () => {
    expect(mostBarriers(rows).map((r) => r.nombre)).toEqual(['Alta', 'Media']);
  });

  it('mayores posibilidades: sin barreras primero, luego mayor cumplimiento', () => {
    expect(mostPossibilities(rows).map((r) => r.nombre)).toEqual(['Accesible', 'Sin datos', 'Alta', 'Media']);
    expect(pendingSpaces(rows).map((r) => r.nombre)).toEqual(['Pendiente']);
  });
});
