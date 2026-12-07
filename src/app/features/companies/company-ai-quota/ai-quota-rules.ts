import { AiQuotaResponse } from '../../../core/models/company';

/** Desde este porcentaje se avisa que queda poco. */
export const AI_QUOTA_WARNING_PERCENT = 80;

export type AiQuotaTone = 'ok' | 'warn' | 'out';

export function aiQuotaTone(quota: AiQuotaResponse): AiQuotaTone {
  if (quota.agotado) return 'out';
  return quota.porcentajeUsado >= AI_QUOTA_WARNING_PERCENT ? 'warn' : 'ok';
}

/** "1 de enero". La fecha llega como AAAA-MM-DD y se lee sin zona horaria. */
export function aiQuotaRenewalLabel(renuevaEl: string): string {
  const [year, month, day] = renuevaEl.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('es-PE', { day: 'numeric', month: 'long' });
}

/** "USD 3.10". Solo para Fundades: la empresa nunca ve montos. */
export function usd(value: number | null): string {
  return value == null
    ? '—'
    : `USD ${value.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Texto corto para los paneles de IA de la empresa. Nulo mientras quede
 * holgura: no hace falta recordar el límite en cada pantalla.
 */
export function aiQuotaNotice(quota: AiQuotaResponse | null): string | null {
  if (!quota) return null;
  const renewal = aiQuotaRenewalLabel(quota.renuevaEl);
  if (quota.agotado) {
    return `Tu empresa alcanzó su límite mensual de asistencia de IA. Se renueva el ${renewal}. Puedes continuar manualmente.`;
  }
  if (quota.porcentajeUsado >= AI_QUOTA_WARNING_PERCENT) {
    return `Tu empresa ya usó el ${quota.porcentajeUsado} % de su asistencia de IA de este mes. Se renueva el ${renewal}.`;
  }
  return null;
}
