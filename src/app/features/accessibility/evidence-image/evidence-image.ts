import { Component, effect, inject, input, OnDestroy, signal } from '@angular/core';

import { CompanyContextService } from '../../../core/services/company-context-service';
import { AccessibilityApiService } from '../accessibility-api-service';

/**
 * Una foto de evidencia (S5, Hito 5). Las fotos no tienen URL publica y una
 * etiqueta img no envia el token: se piden al backend con la sesion y se
 * muestran como blob local, que se libera al salir.
 */
@Component({
  selector: 'app-evidence-image',
  template: `
    @if (url(); as src) {
      <img [src]="src" [alt]="alt()" [class]="imageClass()" />
    } @else if (failed()) {
      <span class="ei__placeholder" role="img" [attr.aria-label]="'No se pudo cargar: ' + alt()">
        <i class="ti ti-photo-off" aria-hidden="true"></i>
      </span>
    } @else {
      <span class="ei__placeholder" role="status" aria-label="Cargando foto"><span class="ts-spinner"></span></span>
    }
  `,
  styles: `
    :host { display: block; }
    img { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: 6px; }
    img.ei--full { object-fit: contain; max-height: 70vh; }
    .ei__placeholder {
      display: grid; place-items: center; width: 100%; height: 100%; min-height: 80px;
      border-radius: 6px; background: var(--ts-surface-alt); color: var(--ts-text-3);
    }
  `,
})
export class EvidenceImage implements OnDestroy {
  private readonly api = inject(AccessibilityApiService);
  private readonly company = inject(CompanyContextService).company;

  readonly sitePublicId = input.required<string>();
  readonly spacePublicId = input.required<string>();
  readonly evidencePublicId = input.required<string>();
  readonly alt = input('Foto de evidencia');
  /** 'ei--full' para la vista ampliada. */
  readonly imageClass = input('');

  readonly url = signal<string | null>(null);
  readonly failed = signal(false);

  constructor() {
    effect((onCleanup) => {
      const id = this.evidencePublicId();
      this.failed.set(false);
      const sub = this.api
        .evidenceContent(this.company()?.publicId ?? '', this.sitePublicId(), this.spacePublicId(), id)
        .subscribe({
          next: (blob) => this.setUrl(URL.createObjectURL(blob)),
          error: () => this.failed.set(true),
        });
      onCleanup(() => sub.unsubscribe());
    });
  }

  ngOnDestroy(): void {
    this.setUrl(null);
  }

  private setUrl(next: string | null): void {
    const previous = this.url();
    if (previous) {
      URL.revokeObjectURL(previous);
    }
    this.url.set(next);
  }
}
