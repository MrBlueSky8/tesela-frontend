import { AdminCriterionRequest } from '../../../core/models/catalog-admin';
import { criterionErrors, optionalNumber, optionalText } from './catalog-rules';

function criterio(cambios: Partial<AdminCriterionRequest> = {}): AdminCriterionRequest {
  return {
    orden: 30,
    tipoElementoPublicId: 'tel_1',
    norma: 'A.120',
    referenciaNormativa: 'Art. 4b',
    tipoVerificacion: 'PRESENCIA',
    unidadMedida: null,
    dimensionMedida: null,
    valorMinimo: null,
    valorMaximo: null,
    criticidad: 'ALTA',
    indicador: 'Indicador',
    instruccion: 'Instrucción',
    barreraDescripcion: 'Barrera',
    solucionRecomendada: 'Solución',
    solucionAlternativa: null,
    perfilPublicIds: ['pdi_1'],
    ...cambios,
  };
}

describe('criterionErrors', () => {
  it('acepta un criterio de presencia sin medidas', () => {
    expect(criterionErrors(criterio())).toEqual([]);
  });

  it('exige unidad, dimensión y un límite en una medición', () => {
    expect(criterionErrors(criterio({ tipoVerificacion: 'MEDICION' }))).toHaveLength(1);
    expect(
      criterionErrors(
        criterio({ tipoVerificacion: 'MEDICION', unidadMedida: 'm', dimensionMedida: 'Ancho', valorMinimo: 0.9 }),
      ),
    ).toEqual([]);
  });

  it('no deja el mínimo por encima del máximo', () => {
    expect(criterionErrors(criterio({ valorMinimo: 2, valorMaximo: 1 }))).toEqual([
      'El valor mínimo no puede ser mayor que el máximo.',
    ]);
    expect(criterionErrors(criterio({ valorMinimo: 0.3, valorMaximo: 0.3 }))).toEqual([]);
  });

  it('pide al menos un perfil afectado', () => {
    expect(criterionErrors(criterio({ perfilPublicIds: [] }))).toEqual(['Indica al menos un perfil afectado.']);
  });
});

describe('campos opcionales', () => {
  it('convierte números con coma o punto y deja null lo vacío', () => {
    expect(optionalNumber('0,013')).toBe(0.013);
    expect(optionalNumber('1.2')).toBe(1.2);
    expect(optionalNumber('')).toBeNull();
    expect(optionalNumber('abc')).toBeNull();
    expect(optionalNumber(null)).toBeNull();
  });

  it('recorta el texto y deja null lo vacío', () => {
    expect(optionalText('  m ')).toBe('m');
    expect(optionalText('   ')).toBeNull();
    expect(optionalText(null)).toBeNull();
  });
});
