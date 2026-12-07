import {
  BarrierPriority,
  BarrierStatus,
  DiscardReason,
  Habilitacion,
  PlanMode,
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
