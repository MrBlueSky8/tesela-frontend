import { TestBed } from '@angular/core/testing';

import { ChecklistRow, SpaceEvaluationMode, UpdateResultRequest } from '../../../core/models/accessibility';
import { ChecklistRowComponent } from './checklist-row';

/** Fila del checklist (S2, Hito 5). */
describe('ChecklistRowComponent', () => {
  function row(cambios: Partial<ChecklistRow> = {}): ChecklistRow {
    return {
      publicId: 'eer_1',
      criterio: {
        publicId: 'cri_1',
        orden: 3,
        norma: 'A.120',
        referencia: 'Art. 8',
        indicador: 'Ancho libre de la puerta',
        instruccion: 'Mida el vano',
        tipoVerificacion: 'MEDICION',
        unidad: 'm',
        dimension: 'Ancho',
        minimo: 0.9,
        maximo: null,
        criticidad: 'ALTA',
        diagramaUrl: null,
      },
      resultado: 'PENDIENTE',
      valorMedido: null,
      correctibilidad: null,
      evidencias: [],
      ...cambios,
    };
  }

  function create(r: ChecklistRow, mode: SpaceEvaluationMode = 'DETALLADO') {
    const fixture = TestBed.createComponent(ChecklistRowComponent);
    fixture.componentRef.setInput('row', r);
    fixture.componentRef.setInput('mode', mode);
    fixture.detectChanges();
    const emitted: UpdateResultRequest[] = [];
    fixture.componentInstance.answered.subscribe((payload) => emitted.push(payload));
    const host = fixture.nativeElement as HTMLElement;
    const button = (label: string) =>
      Array.from(host.querySelectorAll('button')).find((b) => b.textContent?.trim() === label) as HTMLButtonElement;
    const measure = (value: string) => {
      const input = host.querySelector('input') as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };
    return { fixture, host, emitted, button, measure };
  }

  it('en modo detallado la medida decide el resultado de una medicion', () => {
    const { emitted, measure, host } = create(row());
    expect(host.textContent).toContain('mín. 0.9 m = 90 cm');
    measure('0,85');
    expect(emitted).toEqual([{ resultado: 'NO_CUMPLE', valorMedido: 0.85, correctibilidad: null }]);
  });

  it('con medida, cumple y no cumple los decide la medida; no aplica sigue disponible', () => {
    const { button, host } = create(row({ resultado: 'NO_CUMPLE', valorMedido: 0.85 }));
    expect(button('Cumple').disabled).toBe(true);
    expect(button('No cumple').disabled).toBe(true);
    expect(button('N/A').disabled).toBe(false);
    expect(host.textContent).toContain('Lo decide la medida');
  });

  it('una medida mal escrita no se guarda', () => {
    const { emitted, measure, host } = create(row());
    measure('0.12345');
    expect(emitted).toEqual([]);
    expect(host.textContent).toContain('hasta 3 decimales');
  });

  it('en modo simplificado no hay medida y se marca a mano', () => {
    const { host, emitted, button } = create(row(), 'SIMPLIFICADO');
    expect(host.querySelector('input')).toBeNull();
    button('Cumple').click();
    expect(emitted).toEqual([{ resultado: 'CUMPLE', valorMedido: null, correctibilidad: null }]);
  });

  it('una barrera pide la corregibilidad y la conserva al guardar', () => {
    const { host, emitted, button } = create(row({ resultado: 'NO_CUMPLE', valorMedido: 0.8 }));
    expect(host.textContent).toContain('¿Es corregible?');
    button('Sin solución viable').click();
    expect(emitted).toEqual([{ resultado: 'NO_CUMPLE', valorMedido: 0.8, correctibilidad: 'SIN_SOLUCION_VIABLE' }]);
  });

  it('muestra cuantas fotos tiene la fila y pide abrirlas', () => {
    const foto = {
      publicId: 'evi_1',
      nombreArchivo: 'puerta.jpg',
      tipoMime: 'image/jpeg',
      tamanioBytes: 1000,
      descripcion: null,
      subidoPor: 'Ana',
      fechaCreacion: '2026-12-07T10:00:00Z',
    };
    const { fixture, host } = create(row({ evidencias: [foto] }));
    let opened = 0;
    fixture.componentInstance.photos.subscribe(() => opened++);
    const button = Array.from(host.querySelectorAll('button')).find((b) => b.textContent?.includes('Fotos'))!;
    expect(button.textContent).toContain('Fotos (1/3)');
    button.click();
    expect(opened).toBe(1);
  });

  it('una fila publicada sin fotos no muestra el boton', () => {
    const fixture = TestBed.createComponent(ChecklistRowComponent);
    fixture.componentRef.setInput('row', row());
    fixture.componentRef.setInput('mode', 'DETALLADO');
    fixture.componentRef.setInput('editable', false);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Fotos');
  });

  it('no aplica descarta la medida', () => {
    const { emitted, button } = create(row({ resultado: 'NO_CUMPLE', valorMedido: 0.8, correctibilidad: 'CORREGIBLE' }));
    button('N/A').click();
    expect(emitted).toEqual([{ resultado: 'NO_APLICA', valorMedido: null, correctibilidad: null }]);
  });
});
