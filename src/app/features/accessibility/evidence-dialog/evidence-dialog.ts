import { Component, computed, inject, input, output, signal } from '@angular/core';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import { EvidenceItem } from '../../../core/models/accessibility';
import { CompanyContextService } from '../../../core/services/company-context-service';
import { ModalShell } from '../../../shared/components/modal-shell/modal-shell';
import { AccessibilityApiService } from '../accessibility-api-service';
import { EvidenceImage } from '../evidence-image/evidence-image';
import { ACCEPTED_TYPES, MAX_UPLOAD_BYTES, prepareImage } from '../image-resize';

const MAX_PHOTOS = 3;

/**
 * Fotos de una fila del checklist, como el dialogo del prototipo (S5, Hito
 * 5): hasta 3, con descripcion opcional; en el celular abre la camara. Solo
 * se agregan o quitan en un borrador. Emite la lista actualizada.
 */
@Component({
  selector: 'app-evidence-dialog',
  imports: [ModalShell, EvidenceImage],
  templateUrl: './evidence-dialog.html',
  styleUrl: './evidence-dialog.scss',
})
export class EvidenceDialog {
  private readonly api = inject(AccessibilityApiService);
  private readonly company = inject(CompanyContextService).company;

  readonly sitePublicId = input.required<string>();
  readonly spacePublicId = input.required<string>();
  readonly evaluationPublicId = input.required<string>();
  readonly resultPublicId = input.required<string>();
  readonly title = input('Fotos de evidencia');
  readonly evidences = input.required<EvidenceItem[]>();
  readonly editable = input(false);

  readonly changed = output<EvidenceItem[]>();
  readonly closed = output<void>();

  readonly accept = ACCEPTED_TYPES.join(',');
  readonly maxPhotos = MAX_PHOTOS;
  readonly description = signal('');
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly enlarged = signal<EvidenceItem | null>(null);
  readonly canAdd = computed(() => this.editable() && this.evidences().length < MAX_PHOTOS);

  onDescription(event: Event): void {
    this.description.set((event.target as HTMLInputElement).value);
  }

  async onFile(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) {
      return;
    }
    if (!ACCEPTED_TYPES.includes(file.type)) {
      this.error.set('Formato no permitido. Usa JPG, PNG o WEBP.');
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    const { blob, name } = await prepareImage(file);
    if (blob.size > MAX_UPLOAD_BYTES) {
      this.busy.set(false);
      this.error.set('La foto supera el máximo de 5 MB.');
      return;
    }
    this.api
      .uploadEvidence(this.companyId(), this.sitePublicId(), this.spacePublicId(), this.evaluationPublicId(),
        this.resultPublicId(), blob, name, this.description().trim() || null)
      .subscribe({
        next: (item) => {
          this.busy.set(false);
          this.description.set('');
          this.changed.emit([...this.evidences(), item]);
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.error.set(backendErrorMessage(error, 'No se pudo subir la foto.'));
        },
      });
  }

  remove(item: EvidenceItem): void {
    this.busy.set(true);
    this.error.set(null);
    this.api
      .deleteEvidence(this.companyId(), this.sitePublicId(), this.spacePublicId(), this.evaluationPublicId(),
        this.resultPublicId(), item.publicId)
      .subscribe({
        next: () => {
          this.busy.set(false);
          if (this.enlarged()?.publicId === item.publicId) {
            this.enlarged.set(null);
          }
          this.changed.emit(this.evidences().filter((e) => e.publicId !== item.publicId));
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.error.set(backendErrorMessage(error, 'No se pudo quitar la foto.'));
        },
      });
  }

  private companyId(): string {
    return this.company()?.publicId ?? '';
  }
}
