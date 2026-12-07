import { TestBed } from '@angular/core/testing';

import { PlanBarrier, ResponsibleOption, UpdateBarrierRequest } from '../../../core/models/adjustment-plan';
import { BarrierEditor } from './barrier-editor';

/** QA del seguimiento (S3) y la correccion de S4: el editor de barreras. */
describe('BarrierEditor', () => {
  const RESPONSABLES: ResponsibleOption[] = [
    { publicId: 'eus_1', nombre: 'Ana Pérez', email: 'ana@test.pe' },
    { publicId: 'eus_2', nombre: 'Luis Soto', email: 'luis@test.pe' },
  ];

  function barrier(cambios: Partial<PlanBarrier> = {}): PlanBarrier {
    return {
      publicId: 'plb_1',
      espacioPublicId: 'esp_1',
      espacioNombre: 'Ingreso',
      elemento: 'Puerta',
      criterioOrden: 3,
      referenciaNormativa: 'Art. 4b',
      indicador: 'Ancho libre',
      barrera: 'Vano insuficiente',
      solucionRecomendada: 'Ampliar el vano',
      solucionAlternativa: null,
      urgencia: 'ALTA',
      correctibilidad: 'CORREGIBLE',
      prioridad: 'ALTA',
      estado: 'PENDIENTE',
      motivoDescarte: null,
      responsable: { publicId: 'eus_2', nombre: 'Luis Soto' },
      fechaLimite: null,
      fechaImplementacion: null,
      solucionParcial: false,
      observaciones: null,
      fechaActualizacion: '2026-12-07T07:00:00.123456Z',
      evaluacionPublicId: 'eev_1',
      resultadoPublicId: 'eer_1',
      ...cambios,
    };
  }

  function create(b: PlanBarrier, responsables: ResponsibleOption[] | null = RESPONSABLES) {
    const fixture = TestBed.createComponent(BarrierEditor);
    fixture.componentRef.setInput('barrier', b);
    fixture.componentRef.setInput('responsibles', responsables);
    fixture.detectChanges();
    const saved: UpdateBarrierRequest[] = [];
    fixture.componentInstance.saved.subscribe((payload) => saved.push(payload));
    const host = fixture.nativeElement as HTMLElement;
    const selects = () => host.querySelectorAll('select');
    const change = (select: HTMLSelectElement, value: string) => {
      select.value = value;
      select.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };
    const submit = () => {
      host.querySelector('form')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    };
    return { fixture, host, selects, change, submit, saved };
  }

  it('muestra el responsable asignado aunque la lista llegue despues', () => {
    const { fixture, selects } = create(barrier(), null);
    fixture.componentRef.setInput('responsibles', RESPONSABLES);
    fixture.detectChanges();
    const responsable = selects()[2];
    expect(responsable.options[responsable.selectedIndex].text).toBe('Luis Soto');
  });

  it('no descarta sin observaciones', () => {
    const { selects, change, submit, saved, host } = create(barrier());
    change(selects()[0], 'DESCARTADO');
    submit();
    expect(saved.length).toBe(0);
    expect(host.textContent).toContain('Escribe en observaciones por qué se descarta.');
  });

  it('la solucion parcial solo aparece al implementar', () => {
    const { selects, change, host } = create(barrier());
    expect(host.querySelector('input[type=checkbox]')).toBeNull();
    change(selects()[0], 'IMPLEMENTADO');
    expect(host.querySelector('input[type=checkbox]')).not.toBeNull();
  });

  it('guarda con la fecha de actualizacion que vio y sin espacios sobrantes', () => {
    const { selects, change, submit, saved, host, fixture } = create(barrier());
    change(selects()[0], 'EN_PROCESO');
    const textarea = host.querySelector('textarea')!;
    textarea.value = '  Cotizando rampa  ';
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    submit();
    expect(saved).toEqual([
      {
        estado: 'EN_PROCESO',
        prioridad: 'ALTA',
        responsablePublicId: 'eus_2',
        fechaLimite: null,
        observaciones: 'Cotizando rampa',
        solucionParcial: false,
        fechaActualizacion: '2026-12-07T07:00:00.123456Z',
      },
    ]);
  });

  it('una barrera descartada por el sistema no se puede reabrir', () => {
    const { host, selects } = create(barrier({ estado: 'DESCARTADO', motivoDescarte: 'REEVALUADA' }));
    expect(selects()[0].disabled).toBe(true);
    expect(host.textContent).toContain('El sistema descartó esta barrera');
  });
});
