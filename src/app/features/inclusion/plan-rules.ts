import {
  BarrierPriority,
  BarrierStatus,
  DiscardReason,
  Habilitacion,
  PlanBarrier,
  PlanMode,
  PlanSpace,
  PlanStatus,
  SpaceSituation,
} from '../../core/models/adjustment-plan';

/** Etiquetas y reglas de presentacion del Modulo 3 (S2, Hito 6). */

export const PLAN_STATUS_LABELS: Record<PlanStatus, string> = {
  BORRADOR: 'Borrador',
  ACTIVO: 'Activo',
  PAUSADO: 'Pausado',
  COMPLETADO: 'Completado',
  ARCHIVADO: 'Archivado',
};

export const PLAN_STATUS_BADGES: Record<PlanStatus, string> = {
  BORRADOR: 'bdg-gray',
  ACTIVO: 'bdg-blue',
  PAUSADO: 'bdg-amber',
  COMPLETADO: 'bdg-green',
  ARCHIVADO: 'bdg-gray',
};

export const PLAN_MODE_LABELS: Record<PlanMode, string> = {
  PERSONA: 'Por persona',
  PUESTO: 'Por puesto',
};

export const BARRIER_STATUS_LABELS: Record<BarrierStatus, string> = {
  PENDIENTE: 'Pendiente',
  EN_PROCESO: 'En proceso',
  IMPLEMENTADO: 'Implementado',
  DESCARTADO: 'Descartado',
};

export const BARRIER_STATUS_BADGES: Record<BarrierStatus, string> = {
  PENDIENTE: 'bdg-red',
  EN_PROCESO: 'bdg-amber',
  IMPLEMENTADO: 'bdg-green',
  DESCARTADO: 'bdg-gray',
};

export const PRIORITY_LABELS: Record<BarrierPriority, string> = {
  ALTA: 'Alta',
  NORMAL: 'Normal',
};

export const DISCARD_REASON_LABELS: Record<DiscardReason, string> = {
  BARRERA_RESUELTA: 'Resuelta en una nueva evaluación',
  REEVALUADA: 'Reemplazada por una nueva evaluación',
  ESPACIO_RETIRADO: 'Espacio retirado del plan',
  MANUAL: 'Descartada por el equipo',
};

export const HABILITACION_LABELS: Record<Habilitacion, string> = {
  HOY: 'Habilitado hoy',
  CON_CAMBIOS: 'Habilitado con cambios en curso',
  NO: 'Aún no habilitado',
  SIN_CRUCE: 'Sin cruce compatible',
};

export const HABILITACION_BADGES: Record<Habilitacion, string> = {
  HOY: 'bdg-green',
  CON_CAMBIOS: 'bdg-amber',
  NO: 'bdg-red',
  SIN_CRUCE: 'bdg-gray',
};

export const SPACE_SITUATION_LABELS: Record<SpaceSituation, string> = {
  SIN_EVALUAR: 'Pendiente de evaluar',
  CON_BARRERAS: 'Con barreras',
  SIN_BARRERAS: 'Sin barreras',
};

export const SPACE_SITUATION_BADGES: Record<SpaceSituation, string> = {
  SIN_EVALUAR: 'bdg-gray',
  CON_BARRERAS: 'bdg-red',
  SIN_BARRERAS: 'bdg-green',
};

export const CORRECTIBILITY_LABELS: Partial<Record<string, string>> = {
  CORREGIBLE: 'Corregible',
  PARCIALMENTE: 'Parcialmente corregible',
  SIN_SOLUCION_VIABLE: 'Sin solución viable',
};

/** Porcentaje de cumplimiento para mostrar; sin barreras aplicables no hay porcentaje. */
export function formatCumplimiento(value: number | null): string {
  return value === null ? 'Sin barreras' : `${value.toLocaleString('es-PE', { maximumFractionDigits: 1 })} %`;
}

export const PLAN_NAME_MAX = 200;

/** Lo elegido en el asistente de creacion. */
export interface WizardState {
  modo: PlanMode | null;
  postulante: string | null;
  puestoObjetivo: string | null;
  puesto: string | null;
  perfil: string | null;
  sede: string | null;
  evaluador: string | null;
  /** El usuario no tiene asignacion propia a la sede (p. ej. un admin) y debe elegir evaluador. */
  requiereEvaluador: boolean;
  espacios: string[];
  nombre: string;
}

export const WIZARD_STEPS = ['Modo', 'Persona o puesto', 'Sede', 'Espacios', 'Datos del plan'] as const;

export function emptyWizard(): WizardState {
  return {
    modo: null,
    postulante: null,
    puestoObjetivo: null,
    puesto: null,
    perfil: null,
    sede: null,
    evaluador: null,
    requiereEvaluador: false,
    espacios: [],
    nombre: '',
  };
}

/** Que falta para dejar el paso (0 a 4); null si esta completo. Los espacios son opcionales. */
export function stepError(step: number, state: WizardState): string | null {
  switch (step) {
    case 0:
      return state.modo ? null : 'Elige si el plan es para una persona o para un puesto.';
    case 1:
      if (state.modo === 'PERSONA') {
        return state.postulante ? null : 'Elige a la persona.';
      }
      if (!state.puesto) {
        return 'Elige el puesto.';
      }
      return state.perfil ? null : 'Elige un perfil compatible con el puesto.';
    case 2:
      if (!state.sede) {
        return 'Elige la sede.';
      }
      return state.requiereEvaluador && !state.evaluador ? 'Elige el evaluador a cargo del plan.' : null;
    case 3:
      return null;
    case 4: {
      const nombre = state.nombre.trim();
      if (!nombre) {
        return 'Escribe el nombre del plan.';
      }
      return nombre.length > PLAN_NAME_MAX ? `El nombre admite hasta ${PLAN_NAME_MAX} caracteres.` : null;
    }
    default:
      return null;
  }
}

/** Nombre sugerido a partir de lo elegido. */
export function suggestedName(modo: PlanMode, persona?: string, puesto?: string, perfil?: string): string {
  if (modo === 'PERSONA') {
    return persona ? `Ajustes para ${persona}` : '';
  }
  return puesto && perfil ? `Ajustes para ${puesto} · ${perfil}` : '';
}

// --- seguimiento (S3) ------------------------------------------------------------

export const OBSERVATIONS_MAX = 2000;

/** Lo que se edita de una barrera. */
export interface BarrierDraft {
  estado: BarrierStatus;
  prioridad: BarrierPriority;
  responsable: string | null;
  fechaLimite: string | null;
  observaciones: string;
  solucionParcial: boolean;
}

/** Descartada por el sistema (resuelta, reevaluada o espacio retirado): no se reabre a mano. */
export function isSystemDiscarded(barrier: { estado: BarrierStatus; motivoDescarte: DiscardReason | null }): boolean {
  return barrier.estado === 'DESCARTADO' && barrier.motivoDescarte !== null && barrier.motivoDescarte !== 'MANUAL';
}

/** Mismas reglas que el backend, para avisar antes de guardar; null si se puede guardar. */
export function barrierDraftError(
  draft: BarrierDraft,
  barrier: { estado: BarrierStatus; motivoDescarte: DiscardReason | null },
): string | null {
  if (isSystemDiscarded(barrier) && draft.estado !== 'DESCARTADO') {
    return 'El sistema descartó esta barrera y no se puede reabrir.';
  }
  if (draft.estado === 'DESCARTADO' && barrier.estado !== 'DESCARTADO' && !draft.observaciones.trim()) {
    return 'Escribe en observaciones por qué se descarta.';
  }
  if (draft.solucionParcial && draft.estado !== 'IMPLEMENTADO') {
    return 'Solo una barrera implementada puede tener solución parcial.';
  }
  if (draft.observaciones.length > OBSERVATIONS_MAX) {
    return `Las observaciones admiten hasta ${OBSERVATIONS_MAX} caracteres.`;
  }
  return null;
}

/** Fecha limite sugerida (aaaa-mm-dd): hoy mas los dias de FUNDADES segun la urgencia. */
export function suggestedDeadline(urgencia: string, diasAlta: number, diasMedia: number, today = new Date()): string {
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  date.setDate(date.getDate() + (urgencia === 'ALTA' ? diasAlta : diasMedia));
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mm}-${dd}`;
}

/** Vencida: tiene fecha limite pasada y sigue abierta. */
export function isOverdue(
  barrier: { estado: BarrierStatus; fechaLimite: string | null },
  today = new Date(),
): boolean {
  if (!barrier.fechaLimite || (barrier.estado !== 'PENDIENTE' && barrier.estado !== 'EN_PROCESO')) {
    return false;
  }
  const hoy = suggestedDeadline('MEDIA', 0, 0, today);
  return barrier.fechaLimite < hoy;
}

export interface TransitionAction {
  target: PlanStatus;
  label: string;
  icon: string;
  /** Texto de confirmacion; null si no hace falta confirmar. */
  confirm: string | null;
  danger: boolean;
}

/** Boton para pasar de un estado a otro, con su texto segun desde donde se parte. */
export function transitionAction(current: PlanStatus, target: PlanStatus): TransitionAction {
  switch (target) {
    case 'ACTIVO':
      if (current === 'PAUSADO') {
        return { target, label: 'Reanudar', icon: 'player-play', confirm: null, danger: false };
      }
      if (current === 'COMPLETADO') {
        return {
          target,
          label: 'Reabrir',
          icon: 'lock-open',
          confirm: 'El plan vuelve a estar activo y se actualiza con las evaluaciones vigentes de sus espacios.',
          danger: false,
        };
      }
      return { target, label: 'Activar', icon: 'player-play', confirm: null, danger: false };
    case 'PAUSADO':
      return { target, label: 'Pausar', icon: 'player-pause', confirm: null, danger: false };
    case 'COMPLETADO':
      return {
        target,
        label: 'Completar',
        icon: 'circle-check',
        confirm: 'El plan deja de recibir barreras de nuevas evaluaciones hasta que lo reabras.',
        danger: false,
      };
    case 'ARCHIVADO':
      return {
        target,
        label: 'Archivar',
        icon: 'archive',
        confirm: 'Un plan archivado ya no se puede editar ni reabrir. Se conserva como historia.',
        danger: true,
      };
    default:
      return { target, label: PLAN_STATUS_LABELS[target], icon: 'arrow-right', confirm: null, danger: false };
  }
}

// --- viabilidad (S4) ---------------------------------------------------------------

export const CRITICALITY_LABELS: Record<string, string> = {
  NORMAL: 'Normal',
  ALTA: 'Alta',
  CRITICA: 'Crítica',
};

/** Frase del veredicto del plan por persona. */
export function personVerdict(habilitacion: Habilitacion, pendientes: number, enProceso: number, conPuesto: boolean): string {
  switch (habilitacion) {
    case 'HOY':
      return conPuesto
        ? 'Puede empezar hoy: el puesto es compatible y ninguna barrera de los espacios lo impide.'
        : 'Puede empezar hoy: ninguna barrera de los espacios lo impide.';
    case 'CON_CAMBIOS':
      return `Puede empezar cuando terminen ${enProceso === 1 ? 'el ajuste en curso' : `los ${enProceso} ajustes en curso`}.`;
    case 'NO':
      return `Aún no: ${pendientes === 1 ? 'falta resolver 1 barrera que impide habilitar' : `faltan resolver ${pendientes} barreras que impiden habilitar`}${
        enProceso > 0 ? ` y hay ${enProceso} en curso` : ''
      }.`;
    case 'SIN_CRUCE':
      return 'No hay un cruce vigente compatible con el puesto objetivo: revisa la compatibilidad en el Módulo 1.';
  }
}

/** Que barreras impiden habilitar, en palabras, segun los parametros de FUNDADES. */
export function rulesNote(reglas: { urgenciaAltaBloquea: boolean; urgenciaMediaBloquea: boolean; sinSolucionBloquea: boolean }): string {
  const bloquean: string[] = [];
  if (reglas.urgenciaAltaBloquea) {
    bloquean.push('las de urgencia alta');
  }
  if (reglas.urgenciaMediaBloquea) {
    bloquean.push('las de urgencia media');
  }
  if (reglas.sinSolucionBloquea) {
    bloquean.push('las sin solución viable');
  }
  const noBloquean: string[] = [];
  if (!reglas.urgenciaMediaBloquea) {
    noBloquean.push('las de urgencia media');
  }
  if (!reglas.sinSolucionBloquea) {
    noBloquean.push('las sin solución viable');
  }
  const si = bloquean.length > 0 ? `Impiden habilitar ${joinEs(bloquean)}` : 'Ninguna barrera impide habilitar';
  const no = noBloquean.length > 0 ? `; ${joinEs(noBloquean)} se siguen en el plan pero no lo impiden` : '';
  return `${si}${no} (parámetros de FUNDADES).`;
}

/**
 * Explica una habilitacion que puede parecer contradictoria con el avance:
 * habilitado con barreras todavia abiertas.
 */
export function habilitacionHint(habilitacion: Habilitacion, abiertas: number): string | null {
  if (habilitacion === 'HOY' && abiertas > 0) {
    return 'Las barreras abiertas no impiden habilitar: se siguen para completar el plan.';
  }
  if (habilitacion === 'CON_CAMBIOS') {
    return 'Las barreras que impiden habilitar ya están en curso.';
  }
  return null;
}

function joinEs(items: string[]): string {
  return items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
}

// --- informe imprimible (S5) ---------------------------------------------------------

export interface ReportSpaceGroup {
  space: PlanSpace;
  /** El espacio ya no esta en el plan: sus barreras se conservan como historia. */
  retirado: boolean;
  barreras: PlanBarrier[];
}

const STATUS_ORDER: Record<BarrierStatus, number> = { PENDIENTE: 0, EN_PROCESO: 1, IMPLEMENTADO: 2, DESCARTADO: 3 };

/** Orden del informe: urgencia alta, prioridad alta, estado (pendientes primero) y criterio. */
export function compareForReport(a: PlanBarrier, b: PlanBarrier): number {
  return (
    Number(b.urgencia === 'ALTA') - Number(a.urgencia === 'ALTA') ||
    Number(b.prioridad === 'ALTA') - Number(a.prioridad === 'ALTA') ||
    STATUS_ORDER[a.estado] - STATUS_ORDER[b.estado] ||
    a.criterioOrden - b.criterioOrden
  );
}

/**
 * Barreras del informe agrupadas por espacio. Sin las descartadas, salvo que
 * se pidan; los espacios retirados solo aparecen si les queda alguna barrera.
 */
export function reportGroups(
  plan: { espacios: PlanSpace[]; barreras: PlanBarrier[] },
  includeDiscarded: boolean,
): ReportSpaceGroup[] {
  const visibles = plan.barreras.filter((b) => includeDiscarded || b.estado !== 'DESCARTADO');
  const groups: ReportSpaceGroup[] = plan.espacios.map((space) => ({
    space,
    retirado: false,
    barreras: visibles.filter((b) => b.espacioPublicId === space.publicId).sort(compareForReport),
  }));
  const linked = new Set(plan.espacios.map((s) => s.publicId));
  const retiradas = visibles.filter((b) => !linked.has(b.espacioPublicId));
  if (retiradas.length > 0) {
    groups.push({
      space: { publicId: '__retirados', nombre: 'Espacios retirados del plan', tipo: '', evaluado: true, activo: true },
      retirado: true,
      barreras: retiradas.sort(compareForReport),
    });
  }
  return groups;
}

/** «3 barreras descartadas: 2 resueltas en una nueva evaluación y 1 por el equipo»; null si no hay. */
export function discardedSummary(barreras: PlanBarrier[]): string | null {
  const descartadas = barreras.filter((b) => b.estado === 'DESCARTADO');
  if (descartadas.length === 0) {
    return null;
  }
  const motivos: Record<DiscardReason, string> = {
    BARRERA_RESUELTA: 'resueltas en una nueva evaluación',
    REEVALUADA: 'reemplazadas por una nueva evaluación',
    ESPACIO_RETIRADO: 'por espacio retirado',
    MANUAL: 'por el equipo',
  };
  const conteo = new Map<DiscardReason, number>();
  for (const b of descartadas) {
    const motivo = b.motivoDescarte ?? 'MANUAL';
    conteo.set(motivo, (conteo.get(motivo) ?? 0) + 1);
  }
  const partes = [...conteo.entries()].map(([motivo, n]) => `${n} ${motivos[motivo]}`);
  const total = descartadas.length;
  return `${total} ${total === 1 ? 'barrera descartada' : 'barreras descartadas'}: ${joinEs(partes)}.`;
}
