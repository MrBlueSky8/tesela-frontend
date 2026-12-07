import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { CompanyContextService } from '../../../core/services/company-context-service';
import { InclusionApiService } from '../inclusion-api-service';
import { PlanWizard } from './plan-wizard';

/** QA del asistente (S2) y del atajo desde la viabilidad (S4). */
describe('PlanWizard', () => {
  function create(query: Record<string, string>) {
    const api = {
      applicants: vi.fn(() => of([])),
      positions: vi.fn(() => of([{ evaluacionPublicId: 'pev_1', puestoPublicId: 'pue_1', puesto: 'Auxiliar' }])),
      compatibleProfiles: vi.fn(() =>
        of([{ publicId: 'pdi_2', nombre: 'Usuario de silla de ruedas', orden: 1, categoria: 'X', categoriaEtiqueta: 'Totalmente adaptable', resultado: 90 }]),
      ),
      sites: vi.fn(() => of([])),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: InclusionApiService, useValue: api },
        { provide: CompanyContextService, useValue: { company: signal({ publicId: 'emp_1', nombre: 'Empresa' }) } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(query) } } },
      ],
    });
    const fixture = TestBed.createComponent(PlanWizard);
    fixture.detectChanges();
    return { fixture, api, wizard: fixture.componentInstance, host: fixture.nativeElement as HTMLElement };
  }

  it('no avanza sin elegir el modo', () => {
    const { fixture, wizard, host } = create({});
    wizard.next();
    fixture.detectChanges();
    expect(wizard.step()).toBe(0);
    expect(host.textContent).toContain('Elige si el plan es para una persona o para un puesto.');
  });

  it('el atajo de la viabilidad abre el paso 2 con el puesto y el perfil elegidos', () => {
    const { fixture, wizard, api, host } = create({ modo: 'PUESTO', puesto: 'pev_1', perfil: 'pdi_2' });
    expect(wizard.step()).toBe(1);
    expect(wizard.state().perfil).toBe('pdi_2');
    expect(api.compatibleProfiles).toHaveBeenCalledWith('emp_1', 'pev_1');

    fixture.detectChanges();
    const select = host.querySelector('#pw-puesto') as HTMLSelectElement;
    expect(select.options[select.selectedIndex].text).toBe('Auxiliar');
    const radio = host.querySelector('input[type=radio]') as HTMLInputElement;
    expect(radio.checked).toBe(true);

    wizard.next();
    expect(wizard.step()).toBe(2);
  });
});
