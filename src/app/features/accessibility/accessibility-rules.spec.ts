import { SiteAreaItem, SpaceSummary } from '../../core/models/accessibility';
import {
  criteriaByType,
  ElementDraft,
  elementsError,
  elementTypeIcon,
  groupByArea,
  nameError,
  spaceBadge,
  spaceTypeIcon,
  suggestedInstanceName,
  toElementRequests,
} from './accessibility-rules';

function space(cambios: Partial<SpaceSummary> = {}): SpaceSummary {
  return {
    publicId: 'esp_1',
    nombre: 'Ingreso',
    tipo: { publicId: 'tes_1', nombre: 'Ingreso exterior', categoria: 'Accesos' },
    area: null,
    estado: 'ACTIVE',
    elementos: 1,
    criterios: 5,
    evaluacion: 'SIN_EVALUAR',
    barrerasAlta: 0,
    barrerasMedia: 0,
    cumplimiento: null,
    fechaEvaluacion: null,
    fechaActualizacion: '2026-12-07T10:00:00Z',
    ...cambios,
  };
}

function draft(nombre: string, publicId: string | null = null): ElementDraft {
  return { key: nombre, publicId, tipoElementoPublicId: 'tel_1', tipoNombre: 'Puerta', nombre };
}

const area = (publicId: string, nombre: string): SiteAreaItem => ({ publicId, nombre, espacios: 0, espaciosInactivos: 0 });

describe('iconos', () => {
  it('usa el icono del prototipo y, si el tipo es nuevo, el de su categoria', () => {
    expect(spaceTypeIcon('Almacén', 'Zonas de trabajo')).toBe('package');
    expect(spaceTypeIcon('Archivo', 'Zonas de trabajo')).toBe('building');
    expect(spaceTypeIcon('Algo raro', null)).toBe('building');
    expect(elementTypeIcon('Iluminación')).toBe('bulb');
    expect(elementTypeIcon('Nuevo')).toBe('box');
  });
});

describe('spaceBadge', () => {
  it('sigue al prototipo: barreras altas, medias, sin barreras y estados previos', () => {
    expect(spaceBadge(space({ evaluacion: 'EVALUADA', barrerasAlta: 2, barrerasMedia: 1 }))).toEqual({
      label: '2 barr. alta',
      tone: 'bdg-red',
    });
    expect(spaceBadge(space({ evaluacion: 'EVALUADA', barrerasMedia: 1 })).tone).toBe('bdg-amber');
    expect(spaceBadge(space({ evaluacion: 'EVALUADA' })).label).toBe('Accesible');
    expect(spaceBadge(space({ evaluacion: 'SIN_ELEMENTOS', elementos: 0 })).label).toBe('Sin elementos');
    expect(spaceBadge(space({ evaluacion: 'EN_BORRADOR' })).label).toBe('En evaluación');
    expect(spaceBadge(space({ estado: 'INACTIVE', evaluacion: 'EVALUADA', barrerasAlta: 3 })).label).toBe('Inactivo');
  });
});

describe('groupByArea', () => {
  it('pone las areas en orden y al final los espacios sin area', () => {
    const groups = groupByArea(
      [area('asd_1', 'Accesos'), area('asd_2', 'Planta 2')],
      [space({ publicId: 'a', area: { publicId: 'asd_2', nombre: 'Planta 2' } }), space({ publicId: 'b' })],
    );
    expect(groups.map((g) => g.area?.nombre ?? null)).toEqual(['Accesos', 'Planta 2', null]);
    expect(groups[0].spaces).toEqual([]);
    expect(groups[1].spaces.map((s) => s.publicId)).toEqual(['a']);
    expect(groups[2].spaces.map((s) => s.publicId)).toEqual(['b']);
  });

  it('sin areas muestra igual la seccion sin area; con areas y todo asignado no la agrega', () => {
    expect(groupByArea([], [])).toEqual([{ area: null, spaces: [] }]);
    expect(groupByArea([area('asd_1', 'Accesos')], []).length).toBe(1);
  });
});

describe('criteriaByType', () => {
  it('cuenta los criterios de cada tipo de elemento', () => {
    expect(
      criteriaByType([
        { publicId: 'c1', order: 1, elementTypePublicId: 'tel_1', elementType: 'Puerta' },
        { publicId: 'c2', order: 2, elementTypePublicId: 'tel_1', elementType: 'Puerta' },
        { publicId: 'c3', order: 3, elementTypePublicId: 'tel_2', elementType: 'Rampa' },
      ]),
    ).toEqual({ tel_1: 2, tel_2: 1 });
  });
});

describe('grilla de elementos', () => {
  it('sugiere el primer nombre libre sin distinguir mayusculas ni tildes', () => {
    expect(suggestedInstanceName('Puerta', [])).toBe('Puerta');
    expect(suggestedInstanceName('Puerta', [draft('puerta'), draft('Puerta 2')])).toBe('Puerta 3');
    expect(suggestedInstanceName('Iluminación', [draft('iluminacion')])).toBe('Iluminación 2');
  });

  it('valida nombres obligatorios, unicos y el minimo de uno para un espacio nuevo', () => {
    expect(elementsError([], true)).toContain('al menos un elemento');
    expect(elementsError([], false)).toBeNull();
    expect(elementsError([draft('  ')], false)).toContain('necesita un nombre');
    expect(elementsError([draft('Puerta'), draft('PUERTA ')], false)).toContain('repetido');
    expect(elementsError([draft('Puerta'), draft('Puerta 2')], true)).toBeNull();
  });

  it('envia los nombres sin espacios sobrantes y conserva la identidad', () => {
    expect(toElementRequests([draft(' Puerta principal ', 'eel_1')])).toEqual([
      { publicId: 'eel_1', tipoElementoPublicId: 'tel_1', nombre: 'Puerta principal' },
    ]);
  });
});

describe('nameError', () => {
  it('exige nombre y respeta el maximo', () => {
    expect(nameError(' ', 200, 'del espacio')).toBe('Escribe el nombre del espacio.');
    expect(nameError('x'.repeat(201), 200, 'del espacio')).toContain('200');
    expect(nameError('Comedor', 200, 'del espacio')).toBeNull();
  });
});
