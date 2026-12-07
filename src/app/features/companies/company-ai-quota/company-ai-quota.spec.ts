import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

import { AiQuotaResponse } from '../../../core/models/company';
import { ToastService } from '../../../core/services/toast-service';
import { CompanyApiService } from '../company-api-service';
import { aiQuotaNotice, aiQuotaTone, usd } from './ai-quota-rules';
import { CompanyAiQuota } from './company-ai-quota';

/** Límite mensual de IA por empresa (complemento del Hito 6). */
describe('CompanyAiQuota', () => {
  function quota(cambios: Partial<AiQuotaResponse> = {}): AiQuotaResponse {
    return {
      periodo: '2026-12',
      renuevaEl: '2027-01-01',
      porcentajeUsado: 40,
      agotado: false,
      limiteUsd: 10,
      gastadoUsd: 4,
      disponibleUsd: 6,
      personalizado: false,
      limitePorDefectoUsd: 10,
      advertencia: null,
      ...cambios,
    };
  }

  /** Lo que ve la empresa: sin montos. */
  function forCompany(cambios: Partial<AiQuotaResponse> = {}): AiQuotaResponse {
    return quota({
      limiteUsd: null,
      gastadoUsd: null,
      disponibleUsd: null,
      personalizado: null,
      limitePorDefectoUsd: null,
      ...cambios,
    });
  }

  function create(response: AiQuotaResponse, editable: boolean) {
    const api = {
      aiQuota: vi.fn(() => of(response)),
      updateAiLimit: vi.fn((_id: string, value: number | null) =>
        of(quota({ personalizado: value !== null, limiteUsd: value ?? 10 })),
      ),
    };
    const toast = { success: vi.fn(), error: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: CompanyApiService, useValue: api },
        { provide: ToastService, useValue: toast },
      ],
    });
    const fixture = TestBed.createComponent(CompanyAiQuota);
    fixture.componentRef.setInput('companyPublicId', 'emp_1');
    fixture.componentRef.setInput('editable', editable);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const buttons = () => Array.from(host.querySelectorAll('button')) as HTMLButtonElement[];
    const button = (text: string) => buttons().find((b) => b.textContent?.includes(text));
    return { fixture, host, api, toast, button };
  }

  it('la empresa ve el porcentaje y la renovación, nunca montos ni el campo', () => {
    const { host, api } = create(forCompany(), false);

    expect(api.aiQuota).toHaveBeenCalledWith('emp_1');
    expect(host.textContent).toContain('40 %');
    expect(host.textContent).toContain('1 de enero');
    expect(host.textContent).not.toContain('USD');
    expect(host.querySelector('input')).toBeNull();
    expect(host.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('40');
  });

  it('agotada, la empresa ve el aviso de que los botones de IA quedan deshabilitados', () => {
    const { host } = create(forCompany({ porcentajeUsado: 100, agotado: true }), false);

    expect(host.textContent).toContain('Se alcanzó el límite de este mes');
    expect(host.querySelector('.aiq__fill--out')).not.toBeNull();
  });

  it('Fundades ve los montos y la advertencia de precio', () => {
    const { host } = create(quota({ advertencia: 'El modelo gpt-7 no tiene precio configurado.' }), true);

    expect(host.textContent).toContain('Por defecto');
    expect(host.textContent).toContain(usd(4));
    expect(host.textContent).toContain(usd(6));
    expect(host.textContent).toContain('gpt-7 no tiene precio');
  });

  it('Fundades personaliza el límite y puede volver al valor por defecto', () => {
    const { fixture, host, api, toast, button } = create(quota(), true);
    const input = host.querySelector('input') as HTMLInputElement;

    expect(button('Aplicar')!.disabled).toBe(true);
    expect(button('Usar el límite por defecto')).toBeUndefined();

    input.value = '25.5';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    button('Aplicar')!.click();
    fixture.detectChanges();

    expect(api.updateAiLimit).toHaveBeenCalledWith('emp_1', 25.5);
    expect(toast.success).toHaveBeenCalled();
    expect(host.textContent).toContain('Personalizado');

    button('Usar el límite por defecto')!.click();
    fixture.detectChanges();
    expect(api.updateAiLimit).toHaveBeenLastCalledWith('emp_1', null);
    expect(host.textContent).toContain('Por defecto');
  });

  it('no envía un monto con más de 2 decimales', () => {
    const { fixture, host, api, button } = create(quota(), true);
    const input = host.querySelector('input') as HTMLInputElement;

    input.value = '1.005';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    button('Aplicar')!.click();
    fixture.detectChanges();

    expect(api.updateAiLimit).not.toHaveBeenCalled();
    expect(host.textContent).toContain('Usa como máximo 2 decimales.');
  });

  it('si no se puede leer el uso, lo dice sin romper la ficha', () => {
    const api = {
      aiQuota: vi.fn(() => throwError(() => new HttpErrorResponse({ status: 500 }))),
      updateAiLimit: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: CompanyApiService, useValue: api },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(CompanyAiQuota);
    fixture.componentRef.setInput('companyPublicId', 'emp_1');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')).not.toBeNull();
  });
});

describe('ai-quota-rules', () => {
  const base: AiQuotaResponse = {
    periodo: '2026-12',
    renuevaEl: '2027-01-01',
    porcentajeUsado: 10,
    agotado: false,
    limiteUsd: null,
    gastadoUsd: null,
    disponibleUsd: null,
    personalizado: null,
    limitePorDefectoUsd: null,
    advertencia: null,
  };

  it('solo avisa desde el 80 % y al agotarse', () => {
    expect(aiQuotaNotice(null)).toBeNull();
    expect(aiQuotaNotice(base)).toBeNull();
    expect(aiQuotaNotice({ ...base, porcentajeUsado: 85 })).toContain('85 %');
    expect(aiQuotaNotice({ ...base, porcentajeUsado: 100, agotado: true })).toContain(
      'Se renueva el 1 de enero',
    );
  });

  it('el tono sigue al uso', () => {
    expect(aiQuotaTone(base)).toBe('ok');
    expect(aiQuotaTone({ ...base, porcentajeUsado: 80 })).toBe('warn');
    expect(aiQuotaTone({ ...base, porcentajeUsado: 100, agotado: true })).toBe('out');
  });
});
