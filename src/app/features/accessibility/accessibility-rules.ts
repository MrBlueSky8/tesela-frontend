import {
  AccessibilityCriterionItem,
  SiteAreaItem,
  SpaceElementRequest,
  SpaceSummary,
} from '../../core/models/accessibility';

/**
 * Reglas puras de la estructura fisica del Modulo 2 (S1, Hito 5): iconos,
 * etiquetas de las tarjetas, nombres sugeridos y validacion de la grilla de
 * elementos. Sin dependencias de Angular para probarlas solas.
 */

export const SPACE_NAME_MAX = 200;
export const AREA_NAME_MAX = 150;
export const ELEMENT_NAME_MAX = 200;

/** Ruta absoluta del modulo: las rutas hijas tienen varios tramos, asi que no se navega relativo. */
export const MODULE_ROUTE = '/modulos/accesibilidad';

export function spaceLink(sitePublicId: string, spacePublicId: string, ...rest: string[]): string[] {
  return [MODULE_ROUTE, 'sedes', sitePublicId, 'espacios', spacePublicId, ...rest];
}

/** Iconos del prototipo de FUNDADES por tipo de espacio (Tabler). */
const SPACE_ICONS: Record<string, string> = {
  'ingreso exterior': 'door-enter',
  'ingreso interno': 'door',
  'pasillo interno': 'route',
  estacionamiento: 'car',
  oficina: 'building',
  'sala de reuniones': 'users',
  almacen: 'package',
  'bano / sshh': 'bath',
  comedor: 'tools-kitchen-2',
  recepcion: 'user-check',
  'zona de espera': 'armchair',
  'otro espacio': 'map-pin',
};

/** Si FUNDADES agrega o renombra un tipo, el icono sale de su categoria. */
const CATEGORY_ICONS: Record<string, string> = {
  accesos: 'door-enter',
  circulacion: 'route',
  'zonas de trabajo': 'building',
  'zonas de servicio': 'tools-kitchen-2',
  'zonas de atencion': 'user-check',
};

const ELEMENT_ICONS: Record<string, string> = {
  desnivel: 'arrows-down-up',
  rejilla: 'grid-pattern',
  puerta: 'door-enter',
  'puerta giratoria': 'rotate-clockwise',
  'puertas batientes consecutivas': 'layout-columns',
  'mampara / puerta de cristal': 'box',
  'superficie del piso': 'texture',
  iluminacion: 'bulb',
  escalera: 'stairs',
  alfombra: 'square-rotated',
  'ruta accesible / circulacion': 'route',
  'elementos salientes': 'arrow-bar-right',
  'mobiliario en circulacion': 'armchair',
};

export function spaceTypeIcon(nombre: string, categoria: string | null): string {
  return SPACE_ICONS[normalize(nombre)] ?? CATEGORY_ICONS[normalize(categoria ?? '')] ?? 'building';
}

export function elementTypeIcon(nombre: string): string {
  return ELEMENT_ICONS[normalize(nombre)] ?? 'box';
}

export interface Badge {
  label: string;
  tone: string;
}

/** Etiqueta de la tarjeta de un espacio, como en el prototipo. */
export function spaceBadge(space: SpaceSummary): Badge {
  if (space.estado === 'INACTIVE') {
    return { label: 'Inactivo', tone: 'bdg-gray' };
  }
  switch (space.evaluacion) {
    case 'SIN_ELEMENTOS':
      return { label: 'Sin elementos', tone: 'bdg-blue' };
    case 'SIN_EVALUAR':
      return { label: 'Sin evaluar', tone: 'bdg-gray' };
    case 'EN_BORRADOR':
      return { label: 'En evaluación', tone: 'bdg-purple' };
    case 'EVALUADA':
      if (space.barrerasAlta > 0) {
        return { label: `${space.barrerasAlta} barr. alta`, tone: 'bdg-red' };
      }
      if (space.barrerasMedia > 0) {
        return { label: `${space.barrerasMedia} barr. media`, tone: 'bdg-amber' };
      }
      return { label: 'Sin barreras', tone: 'bdg-green' };
  }
}

export interface AreaGroup {
  /** null = espacios sin area. */
  area: SiteAreaItem | null;
  spaces: SpaceSummary[];
}

/** Areas en orden con sus espacios y, al final, los espacios sin area (si hay). */
export function groupByArea(areas: SiteAreaItem[], spaces: SpaceSummary[]): AreaGroup[] {
  const groups: AreaGroup[] = areas.map((area) => ({
    area,
    spaces: spaces.filter((s) => s.area?.publicId === area.publicId),
  }));
  const known = new Set(areas.map((a) => a.publicId));
  const loose = spaces.filter((s) => !s.area || !known.has(s.area.publicId));
  if (loose.length > 0 || areas.length === 0) {
    groups.push({ area: null, spaces: loose });
  }
  return groups;
}

/** Criterios activos por tipo de elemento: los "items normativos" de cada elemento. */
export function criteriaByType(criteria: AccessibilityCriterionItem[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const c of criteria) {
    counts[c.elementTypePublicId] = (counts[c.elementTypePublicId] ?? 0) + 1;
  }
  return counts;
}

// --- grilla de elementos ------------------------------------------------------

/** Un elemento en la grilla. `key` identifica la fila en pantalla; sin publicId es nuevo. */
export interface ElementDraft {
  key: string;
  publicId: string | null;
  tipoElementoPublicId: string;
  tipoNombre: string;
  nombre: string;
}

let draftSequence = 0;

export function newDraftKey(): string {
  draftSequence += 1;
  return `el-${draftSequence}`;
}

/** Primer nombre libre para otra instancia del tipo: "Puerta", "Puerta 2", "Puerta 3"... */
export function suggestedInstanceName(tipoNombre: string, drafts: ElementDraft[]): string {
  const taken = new Set(drafts.map((d) => normalize(d.nombre)));
  if (!taken.has(normalize(tipoNombre))) {
    return tipoNombre;
  }
  let n = 2;
  while (taken.has(normalize(`${tipoNombre} ${n}`))) {
    n += 1;
  }
  return `${tipoNombre} ${n}`;
}

/** Error de la grilla o null. Para un espacio nuevo exige al menos un elemento. */
export function elementsError(drafts: ElementDraft[], requireOne: boolean): string | null {
  if (requireOne && drafts.length === 0) {
    return 'Selecciona al menos un elemento para evaluar.';
  }
  const seen = new Set<string>();
  for (const d of drafts) {
    const nombre = d.nombre.trim();
    if (!nombre) {
      return 'Cada elemento necesita un nombre.';
    }
    if (nombre.length > ELEMENT_NAME_MAX) {
      return `El nombre «${nombre.slice(0, 30)}…» supera los ${ELEMENT_NAME_MAX} caracteres.`;
    }
    const key = normalize(nombre);
    if (seen.has(key)) {
      return `El nombre «${nombre}» está repetido: cada elemento del espacio necesita uno distinto.`;
    }
    seen.add(key);
  }
  return null;
}

export function toElementRequests(drafts: ElementDraft[]): SpaceElementRequest[] {
  return drafts.map((d) => ({
    publicId: d.publicId,
    tipoElementoPublicId: d.tipoElementoPublicId,
    nombre: d.nombre.trim(),
  }));
}

/** Error del nombre de un espacio o area, o null. */
export function nameError(value: string, max: number, label: string): string | null {
  const nombre = value.trim();
  if (!nombre) {
    return `Escribe el nombre ${label}.`;
  }
  if (nombre.length > max) {
    return `El nombre ${label} admite como máximo ${max} caracteres.`;
  }
  return null;
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}
