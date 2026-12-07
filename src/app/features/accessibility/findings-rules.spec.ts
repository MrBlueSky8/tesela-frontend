import { Finding } from '../../core/models/accessibility';
import { correctabilityTag, filterByProfile, findingAnchor, measuredLabel, profileSummary } from './findings-rules';

const WHEELCHAIR = { publicId: 'pdi_4', nombre: 'Usuario de silla de ruedas', orden: 4 };
const LOW_VISION = { publicId: 'pdi_5', nombre: 'Baja visión', orden: 5 };

function finding(cambios: Partial<Finding> = {}): Finding {
  return {
    resultadoPublicId: 'eer_1',
    elemento: 'Puerta',
    tipoElemento: 'Puerta',
    criterioOrden: 3,
    norma: 'A.120',
    referencia: 'Art. 4b',
    indicador: 'Ancho del vano',
    barrera: 'Vano insuficiente',
    solucionRecomendada: 'Ampliar el vano',
    solucionAlternativa: null,
    urgencia: 'ALTA',
    correctibilidad: 'CORREGIBLE',
    valorMedido: null,
    unidad: null,
    dimension: null,
    perfiles: [WHEELCHAIR],
    evidencias: [],
    ...cambios,
  };
}

describe('etiquetas', () => {
  it('distingue sin solucion y solucion parcial', () => {
    expect(correctabilityTag('SIN_SOLUCION_VIABLE')).toEqual({ label: 'Sin solución viable', tone: 'bdg-red' });
    expect(correctabilityTag('PARCIALMENTE')?.tone).toBe('bdg-amber');
    expect(correctabilityTag(null)).toBeNull();
  });

  it('muestra la medida con su unidad', () => {
    expect(measuredLabel(finding({ valorMedido: 0.85, unidad: 'm' }))).toBe('medido: 0.85 m');
    expect(measuredLabel(finding())).toBeNull();
    expect(findingAnchor('eer_9')).toBe('hallazgo-eer_9');
  });
});

describe('perfiles', () => {
  const findings = [
    finding({ resultadoPublicId: 'a', perfiles: [WHEELCHAIR, LOW_VISION], correctibilidad: 'SIN_SOLUCION_VIABLE' }),
    finding({ resultadoPublicId: 'b', urgencia: 'MEDIA', perfiles: [WHEELCHAIR] }),
  ];

  it('filtra las barreras que afectan a un perfil', () => {
    expect(filterByProfile(findings, LOW_VISION.publicId).map((f) => f.resultadoPublicId)).toEqual(['a']);
    expect(filterByProfile(findings, null).length).toBe(2);
  });

  it('resume barreras, urgencia alta y sin solucion por perfil, el mas afectado primero', () => {
    expect(profileSummary(findings)).toEqual([
      { perfil: WHEELCHAIR, barreras: 2, alta: 1, sinSolucion: 1 },
      { perfil: LOW_VISION, barreras: 1, alta: 1, sinSolucion: 1 },
    ]);
    expect(profileSummary([])).toEqual([]);
  });
});
