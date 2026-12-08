import { Component, input, output, signal } from '@angular/core';

import { EvaluatorOption } from '../../../core/models/accessibility';
import { ModalShell } from '../../../shared/components/modal-shell/modal-shell';

/**
 * Quien no tiene asignada la sede (un administrador) elige al evaluador
 * responsable antes de iniciar la evaluacion (S2, Hito 5).
 */
@Component({
  selector: 'app-evaluator-dialog',
  imports: [ModalShell],
  templateUrl: './evaluator-dialog.html',
  styleUrls: ['../move-space-dialog/move-space-dialog.scss'],
})
export class EvaluatorDialog {
  readonly evaluators = input.required<EvaluatorOption[]>();
  readonly busy = input(false);
  readonly error = input<string | null>(null);

  readonly chosen = output<string>();
  readonly closed = output<void>();

  readonly selected = signal<string | null>(null);
}
