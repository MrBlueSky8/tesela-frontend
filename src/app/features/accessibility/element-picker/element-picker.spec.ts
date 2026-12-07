import { TestBed } from '@angular/core/testing';

import { CatalogTypeItem } from '../../../core/models/accessibility';
import { ElementDraft } from '../accessibility-rules';
import { ElementPicker } from './element-picker';

/** Grilla de elementos del espacio (S1, Hito 5). */
describe('ElementPicker', () => {
  const TYPES: CatalogTypeItem[] = [
    { publicId: 'tel_1', nombre: 'Puerta', category: 'Puertas de acceso', order: null, active: true },
    { publicId: 'tel_2', nombre: 'Iluminación', category: null, order: null, active: true },
  ];

  function create(drafts: ElementDraft[] = []) {
    const fixture = TestBed.createComponent(ElementPicker);
    fixture.componentRef.setInput('types', TYPES);
    fixture.componentRef.setInput('criteriaCount', { tel_1: 6 });
    fixture.componentRef.setInput('drafts', drafts);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const picker = fixture.componentInstance;
    const click = (label: string) => {
      const button = Array.from(host.querySelectorAll('button')).find(
        (b) => b.getAttribute('aria-label') === label || b.textContent?.trim() === label,
      );
      button!.click();
      fixture.detectChanges();
    };
    return { fixture, host, picker, click };
  }

  it('marcar un tipo agrega una instancia con su nombre y muestra los items normativos', () => {
    const { host, picker, click } = create();
    expect(host.textContent).toContain('6 ítems normativos');
    click('Agregar Puerta');
    expect(picker.drafts().map((d) => d.nombre)).toEqual(['Puerta']);
    expect(picker.drafts()[0].publicId).toBeNull();
  });

  it('agrega mas instancias con nombres libres y quita una sola', () => {
    const { picker, click } = create();
    click('Agregar Puerta');
    click('Agregar otro');
    click('Agregar otro');
    expect(picker.drafts().map((d) => d.nombre)).toEqual(['Puerta', 'Puerta 2', 'Puerta 3']);
    click('Quitar Puerta 2');
    expect(picker.drafts().map((d) => d.nombre)).toEqual(['Puerta', 'Puerta 3']);
  });

  it('desmarcar el tipo quita todas sus instancias y renombrar conserva la identidad', () => {
    const existing: ElementDraft = {
      key: 'k1',
      publicId: 'eel_1',
      tipoElementoPublicId: 'tel_1',
      tipoNombre: 'Puerta',
      nombre: 'Puerta',
    };
    const { host, picker, fixture, click } = create([existing]);
    const input = host.querySelector('input') as HTMLInputElement;
    input.value = 'Puerta principal';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(picker.drafts()).toEqual([{ ...existing, nombre: 'Puerta principal' }]);
    click('Quitar Puerta');
    expect(picker.drafts()).toEqual([]);
  });
});
