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
