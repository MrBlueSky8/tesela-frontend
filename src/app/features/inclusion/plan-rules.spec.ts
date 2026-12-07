import { emptyWizard, formatCumplimiento, stepError, suggestedName, WizardState } from './plan-rules';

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
