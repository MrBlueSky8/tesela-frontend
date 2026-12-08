import { Component, input, OnInit, output, signal } from '@angular/core';

import { ModalShell } from '../../../shared/components/modal-shell/modal-shell';
import { AREA_NAME_MAX, nameError } from '../accessibility-rules';

/** Crear o renombrar un area de la sede (S1, Hito 5). */
@Component({
  selector: 'app-area-dialog',
  imports: [ModalShell],
  templateUrl: './area-dialog.html',
  styleUrl: './area-dialog.scss',
})
export class AreaDialog implements OnInit {
  /** Nombre actual al renombrar; vacio para un area nueva. */
  readonly current = input<string | null>(null);
  readonly busy = input(false);
  /** Error del backend (p. ej. nombre repetido). */
  readonly error = input<string | null>(null);

  readonly saved = output<string>();
  readonly closed = output<void>();

  readonly nameMax = AREA_NAME_MAX;
  readonly draft = signal('');
  readonly attempted = signal(false);

  ngOnInit(): void {
    this.draft.set(this.current() ?? '');
  }

  validation(): string | null {
    return nameError(this.draft(), AREA_NAME_MAX, 'del área');
  }

  onInput(event: Event): void {
    this.draft.set((event.target as HTMLInputElement).value);
  }

  submit(): void {
    this.attempted.set(true);
    if (this.validation() === null) {
      this.saved.emit(this.draft().trim());
    }
  }
}
