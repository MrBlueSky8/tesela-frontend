import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { PlanDetail, PlanViability } from '../../../core/models/adjustment-plan';
import { InclusionApiService } from '../inclusion-api-service';
import { ViabilityPanel } from './viability-panel';

/** QA de la viabilidad (S4): veredicto, enlace a barreras y atajo para crear plan. */
describe('ViabilityPanel', () => {
  const REGLAS = { urgenciaAltaBloquea: true, urgenciaMediaBloquea: false, sinSolucionBloquea: false };

  function render(viability: PlanViability) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: InclusionApiService, useValue: { viability: () => of(viability) } }],
    });
    const fixture = TestBed.createComponent(ViabilityPanel);
    fixture.componentRef.setInput('companyPublicId', 'emp_1');
    fixture.componentRef.setInput('plan', {
      publicId: 'pla_1',
      postulante: { publicId: 'pos_1', nombre: 'Ana Pérez' },
    } as PlanDetail);
    fixture.detectChanges();
    return fixture;
  }

  it('responde por la persona y lleva a la barrera que lo impide', () => {
    const fixture = render({
      modo: 'PERSONA',
      reglas: REGLAS,
      puesto: null,
      persona: {
        habilitacion: 'NO',
        puesto: 'Auxiliar',
        cruce: { publicId: 'cru_1', resultado: 62.5, categoria: 'ADAPTABLE_CON_AJUSTES', categoriaEtiqueta: 'Adaptable con ajustes', desactualizado: false },
        brechas: [],
        alertas: [],
        bloqueantesPendientes: [
          { publicId: 'plb_9', espacio: 'Ingreso', elemento: 'Puerta', barrera: 'Vano insuficiente', urgencia: 'ALTA', estado: 'PENDIENTE', sinSolucion: false },
        ],
        bloqueantesEnProceso: [],
        abiertasNoBloqueantes: 2,
      },
    });
    const host = fixture.nativeElement as HTMLElement;
    const text = host.textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('¿Puedo contratar a Ana Pérez?');
    expect(text).toContain('Aún no: falta resolver 1 barrera que impide habilitar.');
    expect(text).toContain('Impiden habilitar las de urgencia alta');
    expect(text).toContain('Además, 2 barreras abiertas que no impiden habilitar.');

    const selected: string[] = [];
    fixture.componentInstance.barrierSelected.subscribe((id) => selected.push(id));
    (host.querySelector('.vp__barrier') as HTMLButtonElement).click();
    expect(selected).toEqual(['plb_9']);
  });

  it('por puesto ofrece crear plan solo para los perfiles ajenos no habilitados', () => {
    const fixture = render({
      modo: 'PUESTO',
      reglas: REGLAS,
      persona: null,
      puesto: {
        puestoEvaluacionPublicId: 'pev_1',
        puesto: 'Auxiliar',
        perfiles: [
          { perfilPublicId: 'pdi_1', perfil: 'Baja visión', orden: 8, categoria: 'X', categoriaEtiqueta: 'Adaptable con ajustes', resultado: 60, habilitacion: 'HOY', bloqueantesPendientes: 0, bloqueantesEnProceso: 0, fueraDelPlan: 0, delPlan: true },
          { perfilPublicId: 'pdi_2', perfil: 'Usuario de silla de ruedas', orden: 1, categoria: 'X', categoriaEtiqueta: 'Totalmente adaptable', resultado: 90, habilitacion: 'NO', bloqueantesPendientes: 1, bloqueantesEnProceso: 0, fueraDelPlan: 1, delPlan: false },
        ],
      },
    });
    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')];
    expect(links.length).toBe(1);
    const href = links[0].getAttribute('href')!;
    expect(href).toContain('modo=PUESTO');
    expect(href).toContain('puesto=pev_1');
    expect(href).toContain('perfil=pdi_2');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('1 no incluida en este plan');
  });
});
