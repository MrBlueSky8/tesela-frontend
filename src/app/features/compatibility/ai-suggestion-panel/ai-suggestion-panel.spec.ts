import { TestBed } from '@angular/core/testing';

import { AiSuggestionPanel } from './ai-suggestion-panel';

/** Límite mensual de IA en la evaluación de puesto (complemento del Hito 6). */
describe('AiSuggestionPanel', () => {
  function create(notice: string | null, exhausted: boolean) {
    const fixture = TestBed.createComponent(AiSuggestionPanel);
    fixture.componentRef.setInput('quotaNotice', notice);
    fixture.componentRef.setInput('quotaExhausted', exhausted);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const suggest = () =>
      Array.from(host.querySelectorAll('button')).find((b) => b.textContent?.includes('Sugerir con IA'))!;
    return { fixture, host, suggest };
  }

  it('con saldo no muestra aviso y deja pedir la propuesta', () => {
    const { fixture, host, suggest } = create(null, false);
    const emitted: unknown[] = [];
    fixture.componentInstance.suggest.subscribe(() => emitted.push(true));

    expect(host.querySelector('.alert')).toBeNull();
    suggest().click();
    expect(emitted).toHaveLength(1);
  });

  it('con el límite agotado avisa y deshabilita «Sugerir con IA»', () => {
    const { host, suggest } = create('Tu empresa alcanzó su límite mensual de asistencia de IA.', true);

    expect(host.querySelector('.alert')?.textContent).toContain('alcanzó su límite mensual');
    expect(suggest().disabled).toBe(true);
  });
});
