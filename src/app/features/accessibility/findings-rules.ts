import { AccessibilityState, Correctability, Finding, FindingProfile } from '../../core/models/accessibility';

/**
 * Reglas puras de los hallazgos del Modulo 2 (S3, Hito 5): etiquetas, filtro
 * por perfil y la relacion base barreras - perfiles - gravedad que pide el
 * contrato ("segun la matriz validada").
 */

export const STATE_LABELS: Record<AccessibilityState, string> = {
  SIN_EVALUAR: 'Sin evaluar',
  CON_BARRERAS: 'Con barreras',
  ACCESIBLE: 'Accesible',
};

export const STATE_TONES: Record<AccessibilityState, string> = {
  SIN_EVALUAR: 'bdg-gray',
  CON_BARRERAS: 'bdg-red',
  ACCESIBLE: 'bdg-green',
};

/** Etiqueta de corregibilidad de una barrera: "sin solucion" en rojo, "parcial" en ambar. */
export function correctabilityTag(value: Correctability | null): { label: string; tone: string } | null {
  switch (value) {
    case 'SIN_SOLUCION_VIABLE':
      return { label: 'Sin solución viable', tone: 'bdg-red' };
    case 'PARCIALMENTE':
      return { label: 'Solución parcial', tone: 'bdg-amber' };
    case 'CORREGIBLE':
      return { label: 'Corregible', tone: 'bdg-green' };
    default:
      return null;
  }
}

/** Medida con su unidad, para la tarjeta ("medido: 0.85 m"). */
export function measuredLabel(finding: Finding): string | null {
  if (finding.valorMedido == null) {
    return null;
  }
  return `medido: ${finding.valorMedido}${finding.unidad ? ' ' + finding.unidad : ''}`;
}

/** Barreras que afectan al perfil; sin perfil, todas. */
export function filterByProfile(findings: Finding[], profilePublicId: string | null): Finding[] {
  if (!profilePublicId) {
    return findings;
  }
  return findings.filter((f) => f.perfiles.some((p) => p.publicId === profilePublicId));
}

export interface ProfileSummary {
  perfil: FindingProfile;
  barreras: number;
  alta: number;
  sinSolucion: number;
}

/**
 * Por cada perfil afectado: cuantas barreras lo afectan, cuantas son de
 * urgencia alta y cuantas no tienen solucion viable. Mas afectados primero;
 * a igual cantidad, en el orden oficial de los perfiles.
 */
export function profileSummary(findings: Finding[]): ProfileSummary[] {
  const byProfile = new Map<string, ProfileSummary>();
  for (const f of findings) {
    for (const p of f.perfiles) {
      const row = byProfile.get(p.publicId) ?? { perfil: p, barreras: 0, alta: 0, sinSolucion: 0 };
      row.barreras += 1;
      if (f.urgencia === 'ALTA') {
        row.alta += 1;
      }
      if (f.correctibilidad === 'SIN_SOLUCION_VIABLE') {
        row.sinSolucion += 1;
      }
      byProfile.set(p.publicId, row);
    }
  }
  return [...byProfile.values()].sort(
    (a, b) => b.barreras - a.barreras || b.alta - a.alta || (a.perfil.orden ?? 99) - (b.perfil.orden ?? 99),
  );
}

/** Ancla de una tarjeta de barrera: el Modulo 3 enlaza a ella. */
export function findingAnchor(resultadoPublicId: string): string {
  return `hallazgo-${resultadoPublicId}`;
}
