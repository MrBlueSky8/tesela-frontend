/**
 * Estructura fisica del Modulo 2 (S1, Hito 5): sedes, areas, espacios y
 * elementos. Espejo de site/dto/AccessibilityStructureResponses en TeselaBackend.
 */

export type RecordStatus = 'ACTIVE' | 'INACTIVE';
export type SpaceEvaluationState = 'SIN_ELEMENTOS' | 'SIN_EVALUAR' | 'EN_BORRADOR' | 'EVALUADA';

export interface AccessibilityRef {
  publicId: string;
  nombre: string;
}

export interface AccessibilityTypeRef extends AccessibilityRef {
  categoria: string | null;
}

export interface AccessibilitySite {
  publicId: string;
  nombre: string;
  ciudad: string | null;
  estado: RecordStatus;
  /** Espacios activos. */
  espacios: number;
}

export interface SiteAreaItem {
  publicId: string;
  nombre: string;
  espacios: number;
  espaciosInactivos: number;
}

export interface SpaceSummary {
  publicId: string;
  nombre: string;
  tipo: AccessibilityTypeRef;
  area: AccessibilityRef | null;
  estado: RecordStatus;
  /** Elementos activos. */
  elementos: number;
  /** Items normativos que suman sus elementos activos. */
  criterios: number;
  evaluacion: SpaceEvaluationState;
  barrerasAlta: number;
  barrerasMedia: number;
  fechaEvaluacion: string | null;
  fechaActualizacion: string;
}

export interface SpaceElementItem {
  publicId: string;
  nombre: string;
  tipo: AccessibilityTypeRef;
  criterios: number;
}

export interface SpaceDetail {
  espacio: SpaceSummary;
  sede: AccessibilityRef;
  elementos: SpaceElementItem[];
}

/** Elemento en la grilla del asistente; sin publicId es nuevo. */
export interface SpaceElementRequest {
  publicId: string | null;
  tipoElementoPublicId: string;
  nombre: string;
}

export interface CreateSpaceRequest {
  nombre: string;
  tipoEspacioPublicId: string;
  areaPublicId: string | null;
  elementos: SpaceElementRequest[];
}

/** Item de los catalogos publicos /api/catalogs/space-types y /element-types. */
export interface CatalogTypeItem {
  publicId: string;
  nombre: string;
  /** Categoria del tipo de espacio o descripcion del tipo de elemento. */
  category: string | null;
  order: number | null;
  active: boolean;
}

/** Lo que el Modulo 2 necesita de /api/catalogs/accessibility-criteria. */
export interface AccessibilityCriterionItem {
  publicId: string;
  order: number;
  elementTypePublicId: string;
  elementType: string;
}

// --- checklist y evaluaciones (S2, Hito 5) -------------------------------------

export type SpaceEvaluationMode = 'DETALLADO' | 'SIMPLIFICADO';
export type SpaceEvaluationStatus = 'BORRADOR' | 'VIGENTE' | 'REEMPLAZADA' | 'ANULADA';
export type ChecklistResult = 'PENDIENTE' | 'CUMPLE' | 'NO_CUMPLE' | 'NO_APLICA';
export type Correctability = 'CORREGIBLE' | 'PARCIALMENTE' | 'SIN_SOLUCION_VIABLE';
export type VerificationType = 'MEDICION' | 'PRESENCIA' | 'CONDICIONAL';

export interface EvaluatorOption {
  publicId: string;
  nombre: string;
  email: string;
  /** Es la asignacion del usuario que consulta. */
  propio: boolean;
}

export interface EvaluationCounters {
  total: number;
  pendientes: number;
  cumple: number;
  noCumple: number;
  noAplica: number;
  barrerasAlta: number;
  sinCorregibilidad: number;
}

export interface EvaluationSummary {
  publicId: string;
  estado: SpaceEvaluationStatus;
  modo: SpaceEvaluationMode;
  evaluador: AccessibilityRef;
  fechaCreacion: string;
  fechaFinalizacion: string | null;
  contadores: EvaluationCounters;
}

export interface ChecklistCriterion {
  publicId: string;
  orden: number;
  norma: string;
  referencia: string;
  indicador: string;
  instruccion: string;
  tipoVerificacion: VerificationType;
  unidad: string | null;
  dimension: string | null;
  minimo: number | null;
  maximo: number | null;
  criticidad: string;
  diagramaUrl: string | null;
}

export interface ChecklistRow {
  publicId: string;
  criterio: ChecklistCriterion;
  resultado: ChecklistResult;
  valorMedido: number | null;
  correctibilidad: Correctability | null;
}

export interface ChecklistElement {
  publicId: string;
  nombre: string;
  tipo: AccessibilityTypeRef;
  resultados: ChecklistRow[];
}

export interface ChecklistView {
  evaluacion: EvaluationSummary;
  espacio: AccessibilityRef;
  sede: AccessibilityRef;
  elementos: ChecklistElement[];
}

export interface UpdateResultRequest {
  resultado: ChecklistResult;
  valorMedido: number | null;
  correctibilidad: Correctability | null;
}

export interface ResultUpdate {
  fila: ChecklistRow;
  contadores: EvaluationCounters;
}

// --- hallazgos (S3, Hito 5) ----------------------------------------------------

export type AccessibilityState = 'SIN_EVALUAR' | 'CON_BARRERAS' | 'ACCESIBLE';

export interface FindingProfile {
  publicId: string;
  nombre: string;
  orden: number | null;
}

export interface Finding {
  resultadoPublicId: string;
  elemento: string;
  tipoElemento: string;
  criterioOrden: number;
  norma: string;
  referencia: string;
  indicador: string;
  barrera: string;
  solucionRecomendada: string;
  solucionAlternativa: string | null;
  /** ALTA o MEDIA. */
  urgencia: string;
  correctibilidad: Correctability | null;
  valorMedido: number | null;
  unidad: string | null;
  dimension: string | null;
  perfiles: FindingProfile[];
}

export interface FindingsView {
  evaluacion: EvaluationSummary;
  espacio: AccessibilityRef;
  sede: AccessibilityRef;
  estado: AccessibilityState;
  barreras: Finding[];
}
