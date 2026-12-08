import { PlanBarrier } from '../../core/models/adjustment-plan';
import {
  barrierDraftError,
  compareForReport,
  discardedSummary,
  BarrierDraft,
  emptyWizard,
  formatCumplimiento,
  habilitacionHint,
  isOverdue,
  isSystemDiscarded,
  personVerdict,
  reportGroups,
  rulesNote,
  stepError,
  suggestedDeadline,
  suggestedName,
  transitionAction,
  WizardState,
} from './plan-rules';

function wizard(cambios: Partial<WizardState> = {}): WizardState {
  return { ...emptyWizard(), ...cambios };
}

describe('stepError', () => {
  it('pide el modo', () => {
    expect(stepError(0, wizard())).not.toBeNull();
    expect(stepError(0, wizard({ modo: 'PERSONA' }))).toBeNull();
  });

  it('en Modo A pide la persona; el puesto objetivo es opcional', () => {
    expect(stepError(1, wizard({ modo: 'PERSONA' }))).toBe('Elige a la persona.');
    expect(stepError(1, wizard({ modo: 'PERSONA', postulante: 'pos_1' }))).toBeNull();
  });

  it('en Modo B pide puesto y perfil', () => {
    expect(stepError(1, wizard({ modo: 'PUESTO' }))).toBe('Elige el puesto.');
    expect(stepError(1, wizard({ modo: 'PUESTO', puesto: 'pev_1' }))).toContain('perfil');
    expect(stepError(1, wizard({ modo: 'PUESTO', puesto: 'pev_1', perfil: 'pdi_1' }))).toBeNull();
  });

  it('pide el evaluador solo a quien no tiene asignacion en la sede', () => {
    expect(stepError(2, wizard({ sede: 'sed_1' }))).toBeNull();
    expect(stepError(2, wizard({ sede: 'sed_1', requiereEvaluador: true }))).toContain('evaluador');
    expect(stepError(2, wizard({ sede: 'sed_1', requiereEvaluador: true, evaluador: 'sev_1' }))).toBeNull();
  });

  it('acepta un plan sin espacios', () => {
    expect(stepError(3, wizard())).toBeNull();
  });

  it('valida el nombre', () => {
    expect(stepError(4, wizard({ nombre: '   ' }))).not.toBeNull();
    expect(stepError(4, wizard({ nombre: 'x'.repeat(201) }))).toContain('200');
    expect(stepError(4, wizard({ nombre: 'Plan de ingreso' }))).toBeNull();
  });
});

describe('suggestedName', () => {
  it('usa la persona o el puesto con el perfil', () => {
    expect(suggestedName('PERSONA', 'Ana Pérez')).toBe('Ajustes para Ana Pérez');
    expect(suggestedName('PUESTO', undefined, 'Auxiliar', 'Baja visión')).toBe('Ajustes para Auxiliar · Baja visión');
    expect(suggestedName('PUESTO', undefined, 'Auxiliar')).toBe('');
  });
});

describe('formatCumplimiento', () => {
  it('distingue sin barreras de cero por ciento', () => {
    expect(formatCumplimiento(null)).toBe('Sin barreras');
    expect(formatCumplimiento(0)).toBe('0 %');
    expect(formatCumplimiento(66.7)).toContain('66');
  });
});

describe('barrierDraftError', () => {
  const draft = (cambios: Partial<BarrierDraft> = {}): BarrierDraft => ({
    estado: 'EN_PROCESO',
    prioridad: 'ALTA',
    responsable: null,
    fechaLimite: null,
    observaciones: '',
    solucionParcial: false,
    ...cambios,
  });
  const abierta = { estado: 'PENDIENTE' as const, motivoDescarte: null };

  it('acepta un cambio valido', () => {
    expect(barrierDraftError(draft(), abierta)).toBeNull();
  });

  it('pide observaciones al descartar', () => {
    expect(barrierDraftError(draft({ estado: 'DESCARTADO' }), abierta)).toContain('observaciones');
    expect(barrierDraftError(draft({ estado: 'DESCARTADO', observaciones: 'Ingreso lateral' }), abierta)).toBeNull();
  });

  it('solo admite solucion parcial si esta implementada', () => {
    expect(barrierDraftError(draft({ solucionParcial: true }), abierta)).not.toBeNull();
    expect(barrierDraftError(draft({ estado: 'IMPLEMENTADO', solucionParcial: true }), abierta)).toBeNull();
  });

  it('no reabre lo que descarto el sistema, pero si lo descartado a mano', () => {
    const sistema = { estado: 'DESCARTADO' as const, motivoDescarte: 'REEVALUADA' as const };
    const manual = { estado: 'DESCARTADO' as const, motivoDescarte: 'MANUAL' as const };
    expect(isSystemDiscarded(sistema)).toBe(true);
    expect(barrierDraftError(draft(), sistema)).not.toBeNull();
    expect(barrierDraftError(draft(), manual)).toBeNull();
  });
});

describe('suggestedDeadline e isOverdue', () => {
  const hoy = new Date(2026, 11, 7);

  it('suma los dias segun la urgencia', () => {
    expect(suggestedDeadline('ALTA', 30, 90, hoy)).toBe('2027-01-06');
    expect(suggestedDeadline('MEDIA', 30, 90, hoy)).toBe('2027-03-07');
  });

  it('marca vencidas solo las abiertas con fecha pasada', () => {
    expect(isOverdue({ estado: 'PENDIENTE', fechaLimite: '2026-12-06' }, hoy)).toBe(true);
    expect(isOverdue({ estado: 'PENDIENTE', fechaLimite: '2026-12-07' }, hoy)).toBe(false);
    expect(isOverdue({ estado: 'IMPLEMENTADO', fechaLimite: '2026-01-01' }, hoy)).toBe(false);
  });
});

describe('transitionAction', () => {
  it('nombra la accion segun el estado de partida', () => {
    expect(transitionAction('BORRADOR', 'ACTIVO').label).toBe('Activar');
    expect(transitionAction('PAUSADO', 'ACTIVO').label).toBe('Reanudar');
    expect(transitionAction('COMPLETADO', 'ACTIVO').confirm).not.toBeNull();
    expect(transitionAction('ACTIVO', 'ARCHIVADO').danger).toBe(true);
  });
});

describe('viabilidad', () => {
  it('redacta el veredicto por persona', () => {
    expect(personVerdict('HOY', 0, 0, true)).toContain('Puede empezar hoy');
    expect(personVerdict('CON_CAMBIOS', 0, 2, true)).toContain('los 2 ajustes en curso');
    expect(personVerdict('NO', 1, 1, false)).toBe('Aún no: falta resolver 1 barrera que impide habilitar y hay 1 en curso.');
    expect(personVerdict('NO', 3, 0, false)).toBe('Aún no: faltan resolver 3 barreras que impiden habilitar.');
    expect(personVerdict('SIN_CRUCE', 0, 0, true)).toContain('Módulo 1');
  });

  it('explica las reglas por defecto de FUNDADES', () => {
    expect(rulesNote({ urgenciaAltaBloquea: true, urgenciaMediaBloquea: false, sinSolucionBloquea: false })).toBe(
      'Impiden habilitar las de urgencia alta; las de urgencia media y las sin solución viable se siguen en el plan pero no lo impiden (parámetros de FUNDADES).',
    );
  });

  it('aclara habilitado con barreras abiertas', () => {
    expect(habilitacionHint('HOY', 2)).not.toBeNull();
    expect(habilitacionHint('HOY', 0)).toBeNull();
    expect(habilitacionHint('NO', 3)).toBeNull();
  });
});

describe('informe imprimible', () => {
  const barrera = (cambios: Partial<PlanBarrier>): PlanBarrier =>
    ({
      publicId: 'b',
      espacioPublicId: 'esp_1',
      urgencia: 'MEDIA',
      prioridad: 'NORMAL',
      estado: 'PENDIENTE',
      criterioOrden: 1,
      motivoDescarte: null,
      ...cambios,
    }) as PlanBarrier;
  const espacio = { publicId: 'esp_1', nombre: 'Ingreso', tipo: 'Almacén', evaluado: true, activo: true };

  it('ordena por urgencia, prioridad, estado y criterio', () => {
    const lista = [
      barrera({ publicId: 'media', criterioOrden: 1 }),
      barrera({ publicId: 'alta-implementada', urgencia: 'ALTA', prioridad: 'ALTA', estado: 'IMPLEMENTADO' }),
      barrera({ publicId: 'alta-pendiente', urgencia: 'ALTA', prioridad: 'ALTA' }),
    ];
    expect([...lista].sort(compareForReport).map((b) => b.publicId)).toEqual([
      'alta-pendiente',
      'alta-implementada',
      'media',
    ]);
  });

  it('deja fuera las descartadas salvo que se pidan y agrupa las de espacios retirados', () => {
    const plan = {
      espacios: [espacio],
      barreras: [
        barrera({ publicId: 'a' }),
        barrera({ publicId: 'd', estado: 'DESCARTADO', motivoDescarte: 'BARRERA_RESUELTA' }),
        barrera({ publicId: 'r', espacioPublicId: 'esp_2' }),
      ],
    };
    const sin = reportGroups(plan, false);
    expect(sin.map((g) => g.barreras.length)).toEqual([1, 1]);
    expect(sin[1].retirado).toBe(true);
    expect(reportGroups(plan, true)[0].barreras.length).toBe(2);
  });

  it('resume las descartadas por motivo', () => {
    expect(discardedSummary([barrera({})])).toBeNull();
    expect(
      discardedSummary([
        barrera({ estado: 'DESCARTADO', motivoDescarte: 'BARRERA_RESUELTA' }),
        barrera({ estado: 'DESCARTADO', motivoDescarte: 'BARRERA_RESUELTA' }),
        barrera({ estado: 'DESCARTADO', motivoDescarte: 'MANUAL' }),
      ]),
    ).toBe('3 barreras descartadas: 2 resueltas en una nueva evaluación y 1 por el equipo.');
  });
});
