import { SummarySpaceRow } from '../../core/models/accessibility';

/**
 * Reglas puras del resumen de una sede del Modulo 2 (S4, Hito 5). El
 * porcentaje lo calcula el backend (ComplianceCalculator); aqui solo se
 * formatea y se ordenan los rankings.
 */

/** "60 %", "66.7 %" o "Sin datos" (nada verificable: no es 100 %). */
export function formatCompliance(value: number | null): string {
  return value === null ? 'Sin datos' : `${value.toLocaleString('es-PE', { maximumFractionDigits: 1 })} %`;
}

/** Ancho de la barra de cumplimiento, de 0 a 100. */
export function complianceWidth(value: number | null): number {
  return value === null ? 0 : Math.max(0, Math.min(100, value));
}

export function coverageLabel(evaluated: number, active: number): string {
  if (active === 0) {
    return 'La sede no tiene espacios activos.';
  }
  return `${evaluated} de ${active} ${active === 1 ? 'espacio evaluado' : 'espacios evaluados'}`;
}

function barriers(row: SummarySpaceRow): number {
  return row.barrerasAlta + row.barrerasMedia;
}

/**
 * Mayores barreras: espacios evaluados con barreras, por urgencia alta, luego
 * media y luego menor cumplimiento.
 */
export function mostBarriers(rows: SummarySpaceRow[]): SummarySpaceRow[] {
  return rows
    .filter((r) => r.estado === 'CON_BARRERAS')
    .sort(
      (a, b) =>
        b.barrerasAlta - a.barrerasAlta ||
        b.barrerasMedia - a.barrerasMedia ||
        (a.cumplimiento ?? 0) - (b.cumplimiento ?? 0) ||
        a.nombre.localeCompare(b.nombre),
    );
}

/**
 * Mayores posibilidades: primero los evaluados sin barreras (para el perfil
 * elegido, si hay), luego de mayor a menor cumplimiento y con menos barreras.
 * Los sin evaluar no entran.
 */
export function mostPossibilities(rows: SummarySpaceRow[]): SummarySpaceRow[] {
  return rows
    .filter((r) => r.estado !== 'SIN_EVALUAR')
    .sort(
      (a, b) =>
        Number(barriers(a) > 0) - Number(barriers(b) > 0) ||
        (b.cumplimiento ?? -1) - (a.cumplimiento ?? -1) ||
        barriers(a) - barriers(b) ||
        a.nombre.localeCompare(b.nombre),
    );
}

export function pendingSpaces(rows: SummarySpaceRow[]): SummarySpaceRow[] {
  return rows.filter((r) => r.estado === 'SIN_EVALUAR');
}
