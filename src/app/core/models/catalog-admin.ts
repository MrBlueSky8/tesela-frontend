/**
 * Catálogos que administra FUNDADES desde Plataforma > Catálogos (S0, Hito 6).
 * Espejo de los DTO de /api/admin/catalogs/**.
 */

export type VerificationType = 'MEDICION' | 'PRESENCIA' | 'CONDICIONAL';
export type CriterionCriticality = 'ALTA' | 'MEDIA';

/** Espejo de site/dto/AdminCriterionResponse. */
export interface AdminCriterion {
  publicId: string;
  orden: number;
  tipoElementoPublicId: string;
  tipoElementoNombre: string;
  norma: string;
  referenciaNormativa: string;
  tipoVerificacion: VerificationType;
  unidadMedida: string | null;
  dimensionMedida: string | null;
  valorMinimo: number | null;
  valorMaximo: number | null;
  criticidad: CriterionCriticality;
  indicador: string;
  instruccion: string;
  barreraDescripcion: string;
  solucionRecomendada: string;
  solucionAlternativa: string | null;
  activo: boolean;
  perfiles: { publicId: string; nombre: string }[];
  fechaActualizacion: string;
}

/** Espejo de site/dto/AdminCriterionRequest. */
export interface AdminCriterionRequest {
  orden: number;
  tipoElementoPublicId: string;
  norma: string;
  referenciaNormativa: string;
  tipoVerificacion: VerificationType;
  unidadMedida: string | null;
  dimensionMedida: string | null;
  valorMinimo: number | null;
  valorMaximo: number | null;
  criticidad: CriterionCriticality;
  indicador: string;
  instruccion: string;
  barreraDescripcion: string;
  solucionRecomendada: string;
  solucionAlternativa: string | null;
  perfilPublicIds: string[];
}

/** Tipo de espacio (detalle = categoría) o de elemento (detalle = descripción). */
export interface AdminCatalogType {
  publicId: string;
  nombre: string;
  detalle: string;
  activo: boolean;
  fechaActualizacion: string;
}

export interface AdminCatalogTypeRequest {
  nombre: string;
  detalle: string;
}

/** Espejo de methodology/dto/AdminAdjustmentReferenceResponse. */
export interface AdminAdjustmentReference {
  publicId: string;
  areaPublicId: string;
  areaOrden: number;
  areaNombre: string;
  texto: string;
  orden: number;
  activo: boolean;
  fechaActualizacion: string;
}

export interface AdminAdjustmentReferenceRequest {
  areaPublicId: string;
  texto: string;
  /** Si falta en un alta, va al final del área. */
  orden: number | null;
}

/** Espejo de plan/dto/InclusionParametersResponse. */
export interface InclusionParameters {
  urgenciaAltaBloquea: boolean;
  urgenciaMediaBloquea: boolean;
  sinSolucionBloquea: boolean;
  diasLimiteAlta: number;
  diasLimiteMedia: number;
  fechaActualizacion: string;
}

export type InclusionParametersRequest = Omit<InclusionParameters, 'fechaActualizacion'>;

export const VERIFICATION_LABELS: Record<VerificationType, string> = {
  MEDICION: 'Medición',
  PRESENCIA: 'Presencia',
  CONDICIONAL: 'Condicional',
};

export const CRITICALITY_LABELS: Record<CriterionCriticality, string> = {
  ALTA: 'Alta',
  MEDIA: 'Media',
};
