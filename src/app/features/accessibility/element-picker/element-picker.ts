import { Component, input, model } from '@angular/core';

import { CatalogTypeItem } from '../../../core/models/accessibility';
import {
  ELEMENT_NAME_MAX,
  ElementDraft,
  elementTypeIcon,
  newDraftKey,
  suggestedInstanceName,
} from '../accessibility-rules';

/**
 * Grilla de elementos del espacio, como el paso 2 del prototipo: se marca un
 * tipo para agregar una instancia, se agregan mas instancias del mismo tipo y
 * cada una se renombra o se quita. La usan el asistente de nuevo espacio y la
 * edicion de elementos (S1, Hito 5).
 */
@Component({
  selector: 'app-element-picker',
  templateUrl: './element-picker.html',
  styleUrl: './element-picker.scss',
})
export class ElementPicker {
  readonly types = input.required<CatalogTypeItem[]>();
  /** Items normativos por tipo de elemento. */
  readonly criteriaCount = input<Record<string, number>>({});
  readonly drafts = model.required<ElementDraft[]>();

  readonly nameMax = ELEMENT_NAME_MAX;
  readonly icon = elementTypeIcon;

  countOf(type: CatalogTypeItem): number {
    return this.criteriaCount()[type.publicId] ?? 0;
  }

  instancesOf(type: CatalogTypeItem): ElementDraft[] {
    return this.drafts().filter((d) => d.tipoElementoPublicId === type.publicId);
  }

  /** Marcar un tipo sin instancias agrega una; desmarcarlo quita todas las suyas. */
  toggle(type: CatalogTypeItem): void {
    if (this.instancesOf(type).length > 0) {
      this.drafts.set(this.drafts().filter((d) => d.tipoElementoPublicId !== type.publicId));
    } else {
      this.add(type);
    }
  }

  add(type: CatalogTypeItem): void {
    const current = this.drafts();
    this.drafts.set([
      ...current,
      {
        key: newDraftKey(),
        publicId: null,
        tipoElementoPublicId: type.publicId,
        tipoNombre: type.nombre,
        nombre: suggestedInstanceName(type.nombre, current),
      },
    ]);
  }

  remove(draft: ElementDraft): void {
    this.drafts.set(this.drafts().filter((d) => d.key !== draft.key));
  }

  rename(draft: ElementDraft, event: Event): void {
    const nombre = (event.target as HTMLInputElement).value;
    this.drafts.set(this.drafts().map((d) => (d.key === draft.key ? { ...d, nombre } : d)));
  }
}
