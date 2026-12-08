/**
 * Planes de ajustes del Modulo 3 (S2, Hito 6). Espejo de los DTO de
 * plan/dto en TeselaBackend.
 */

export type PlanMode = 'PERSONA' | 'PUESTO';
export type PlanStatus = 'BORRADOR' | 'ACTIVO' | 'PAUSADO' | 'COMPLETADO' | 'ARCHIVADO';
export type BarrierStatus = 'PENDIENTE' | 'EN_PROCESO' | 'IMPLEMENTADO' | 'DESCARTADO';
export type BarrierPriority = 'ALTA' | 'NORMAL';
export type DiscardReason = 'BARRERA_RESUELTA' | 'REEVALUADA' | 'ESPACIO_RETIRADO' | 'MANUAL';
export type Habilitacion = 'HOY' | 'CON_CAMBIOS' | 'NO' | 'SIN_CRUCE';
export type SpaceSituation = 'SIN_EVALUAR' | 'CON_BARRERAS' | 'SIN_BARRERAS';

/** Referencia a otra entidad: id publico y nombre visible. */
export interface PlanRef {
  publicId: string;
  nombre: string;
}

export interface PlanSummary {
  publicId: string;
  nombre: string;
  modo: PlanMode;
  estado: PlanStatus;
  postulante: PlanRef | null;
  puesto: PlanRef | null;
  perfiles: string[];
  sede: PlanRef;
  barrerasAbiertas: number;
  barrerasTotal: number;
  /** Porcentaje con un decimal; null si no hay barreras aplicables. */
  cumplimiento: number | null;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface PlanIndicators {
  cumplimiento: number | null;
  abiertas: number;
  total: number;
  habilitacion: Habilitacion;
}

export interface PlanSpace {
  publicId: string;
  nombre: string;
  tipo: string;
  evaluado: boolean;
  /** false si se desactivo en el Modulo 2: el plan lo conserva (S3, Hito 5). */
  activo: boolean;
}

export interface PlanBarrier {
  publicId: string;
  espacioPublicId: string;
  espacioNombre: string;
  elemento: string;
  criterioOrden: number;
  referenciaNormativa: string;
  indicador: string;
  barrera: string;
  solucionRecomendada: string;
  solucionAlternativa: string | null;
  urgencia: string;
  correctibilidad: string | null;
  prioridad: BarrierPriority | null;
  estado: BarrierStatus;
  motivoDescarte: DiscardReason | null;
  responsable: PlanRef | null;
  fechaLimite: string | null;
  fechaImplementacion: string | null;
  solucionParcial: boolean;
  observaciones: string | null;
  /** Se devuelve al guardar para detectar ediciones simultaneas. */
  fechaActualizacion: string;
  /** Evaluacion y resultado del Modulo 2 de donde sale: enlace al hallazgo (S3, Hito 5). */
  evaluacionPublicId: string;
  resultadoPublicId: string;
}

export interface PlanDetail {
  publicId: string;
  nombre: string;
  modo: PlanMode;
  estado: PlanStatus;
  postulante: PlanRef | null;
  puesto: PlanRef | null;
  perfiles: PlanRef[];
  sede: PlanRef;
  evaluador: PlanRef;
  indicadores: PlanIndicators;
  espacios: PlanSpace[];
  barreras: PlanBarrier[];
  fechaCreacion: string;
  fechaActualizacion: string;
  /** Se pueden editar barreras y espacios (borrador, activo o pausado). */
  editable: boolean;
  transicionesPermitidas: PlanStatus[];
  diasLimiteAlta: number;
  diasLimiteMedia: number;
}

export interface CreatePersonPlanRequest {
  nombre: string;
  postulantePublicId: string;
  puestoEvaluacionPublicId: string | null;
  sedePublicId: string;
  sedeEvaluadorPublicId: string | null;
  espacioPublicIds: string[];
}

export interface CreatePositionPlanRequest {
  nombre: string;
  puestoEvaluacionPublicId: string;
  perfilPublicId: string;
  sedePublicId: string;
  sedeEvaluadorPublicId: string | null;
  espacioPublicIds: string[];
}

// --- seguimiento (S3) ----------------------------------------------------------

export interface UpdateBarrierRequest {
  estado: BarrierStatus;
  prioridad: BarrierPriority;
  responsablePublicId: string | null;
  fechaLimite: string | null;
  observaciones: string | null;
  solucionParcial: boolean;
  fechaActualizacion: string;
}

export interface ResponsibleOption {
  publicId: string;
  nombre: string;
  email: string;
}

// --- opciones del asistente ---------------------------------------------------

export interface ProfileOption {
  publicId: string;
  nombre: string;
  orden: number;
}

export interface ApplicantOption {
  publicId: string;
  nombre: string;
  documento: string;
  perfiles: ProfileOption[];
}

export interface PositionOption {
  evaluacionPublicId: string;
  puestoPublicId: string;
  puesto: string;
}

export interface CompatibleProfileOption {
  publicId: string;
  nombre: string;
  orden: number;
  categoria: string;
  categoriaEtiqueta: string;
  resultado: number;
}

export interface SiteOption {
  publicId: string;
  nombre: string;
  ciudad: string | null;
}

export interface EvaluatorOption {
  publicId: string;
  nombre: string;
  email: string;
  /** Es la asignacion del usuario que consulta. */
  propio: boolean;
}

export interface SpaceOption {
  publicId: string;
  nombre: string;
  tipo: string;
  situacion: SpaceSituation;
  barreras: number;
  barrerasAlta: number;
  fechaEvaluacion: string | null;
}

// --- viabilidad (S4) -------------------------------------------------------------

export interface ViabilityRules {
  urgenciaAltaBloquea: boolean;
  urgenciaMediaBloquea: boolean;
  sinSolucionBloquea: boolean;
}

export interface ViabilityCross {
  publicId: string;
  resultado: number;
  categoria: string;
  categoriaEtiqueta: string;
  desactualizado: boolean;
}

export interface ViabilityGap {
  areaOrden: number;
  area: string;
  grupo: string;
  exigencia: number;
  capacidad: number;
  brecha: number;
  criticidad: 'NORMAL' | 'ALTA' | 'CRITICA';
  ajustesSugeridos: string[];
}

export interface ViabilityAlert {
  codigo: string;
  tipo: string;
  seguridad: boolean;
  mensaje: string;
  accionRecomendada: string;
}

export interface ViabilityBarrier {
  publicId: string;
  espacio: string;
  elemento: string;
  barrera: string;
  urgencia: string;
  estado: BarrierStatus;
  sinSolucion: boolean;
}

export interface PersonViability {
  habilitacion: Habilitacion;
  /** Puesto objetivo; null si el plan no tiene. */
  puesto: string | null;
  cruce: ViabilityCross | null;
  brechas: ViabilityGap[];
  alertas: ViabilityAlert[];
  bloqueantesPendientes: ViabilityBarrier[];
  bloqueantesEnProceso: ViabilityBarrier[];
  abiertasNoBloqueantes: number;
}

export interface ProfileViability {
  perfilPublicId: string;
  perfil: string;
  orden: number;
  categoria: string;
  categoriaEtiqueta: string;
  resultado: number;
  habilitacion: Habilitacion;
  bloqueantesPendientes: number;
  bloqueantesEnProceso: number;
  /** Barreras bloqueantes de ese perfil que este plan no sigue. */
  fueraDelPlan: number;
  delPlan: boolean;
}

export interface PositionViability {
  puestoEvaluacionPublicId: string;
  puesto: string;
  perfiles: ProfileViability[];
}

export interface PlanViability {
  modo: PlanMode;
  reglas: ViabilityRules;
  persona: PersonViability | null;
  puesto: PositionViability | null;
}
