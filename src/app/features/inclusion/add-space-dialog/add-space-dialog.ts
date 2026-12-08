import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import { SpaceOption } from '../../../core/models/adjustment-plan';
import { ModalShell } from '../../../shared/components/modal-shell/modal-shell';
import { InclusionApiService } from '../inclusion-api-service';
import { SPACE_SITUATION_BADGES, SPACE_SITUATION_LABELS } from '../plan-rules';

/**
 * Agregar un espacio de la sede a un plan (S3, Hito 6). Lista los que aun no
 * estan, con su situacion en el Modulo 2 para los perfiles del plan.
 */
@Component({
  selector: 'app-add-space-dialog',
  imports: [ModalShell],
  templateUrl: './add-space-dialog.html',
  styleUrl: './add-space-dialog.scss',
})
export class AddSpaceDialog implements OnInit {
  private readonly api = inject(InclusionApiService);

  readonly companyPublicId = input.required<string>();
  readonly sitePublicId = input.required<string>();
  readonly profilePublicIds = input.required<string[]>();
  readonly existing = input.required<string[]>();
  /** Espacio que se esta agregando; deshabilita las acciones. */
  readonly busyId = input<string | null>(null);

  readonly added = output<SpaceOption>();
  readonly closed = output<void>();

  readonly spaces = signal<SpaceOption[] | null>(null);
  readonly loadError = signal<string | null>(null);
  readonly situationLabels = SPACE_SITUATION_LABELS;
  readonly situationBadges = SPACE_SITUATION_BADGES;

  readonly available = computed(() => {
    const inPlan = new Set(this.existing());
    return (this.spaces() ?? []).filter((s) => !inPlan.has(s.publicId));
  });

  ngOnInit(): void {
    this.api.spaces(this.companyPublicId(), this.sitePublicId(), this.profilePublicIds()).subscribe({
      next: (spaces) => this.spaces.set(spaces),
      error: (error: unknown) =>
        this.loadError.set(backendErrorMessage(error, 'No pudimos cargar los espacios de la sede.')),
    });
  }
}
