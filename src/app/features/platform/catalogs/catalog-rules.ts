import { AdminCriterionRequest } from '../../../core/models/catalog-admin';

/**
 * Reglas que cruzan campos de un criterio de accesibilidad. Son las mismas que
 * valida el backend (AdminCatalogService): aquí solo adelantan el aviso.
 */
export function criterionErrors(request: AdminCriterionRequest): string[] {
  const errors: string[] = [];
  const minimo = request.valorMinimo;
  const maximo = request.valorMaximo;

  if (
    request.tipoVerificacion === 'MEDICION' &&
    (!request.unidadMedida || !request.dimensionMedida || (minimo === null && maximo === null))
  ) {
    errors.push('Un criterio de medición necesita unidad, dimensión y al menos un valor mínimo o máximo.');
  }
  if (minimo !== null && maximo !== null && minimo > maximo) {
    errors.push('El valor mínimo no puede ser mayor que el máximo.');
  }
  if (request.perfilPublicIds.length === 0) {
    errors.push('Indica al menos un perfil afectado.');
  }
  return errors;
}

/** Número del campo de texto, o null si está vacío o no es un número. */
export function optionalNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  const text = String(value).trim().replace(',', '.');
  if (!text) {
    return null;
  }
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Texto recortado, o null si queda vacío. */
export function optionalText(value: string | null | undefined): string | null {
  const text = (value ?? '').trim();
  return text ? text : null;
}
