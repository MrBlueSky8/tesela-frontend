import { Component, input, OnInit, output, signal } from '@angular/core';

import { SiteAreaItem } from '../../../core/models/accessibility';
import { ModalShell } from '../../../shared/components/modal-shell/modal-shell';

/** Mover un espacio a otra area de su sede o dejarlo sin area (S1, Hito 5). */
@Component({
  selector: 'app-move-space-dialog',
  imports: [ModalShell],
  templateUrl: './move-space-dialog.html',
  styleUrl: './move-space-dialog.scss',
})
export class MoveSpaceDialog implements OnInit {
  readonly spaceName = input.required<string>();
  readonly areas = input.required<SiteAreaItem[]>();
  readonly currentAreaId = input<string | null>(null);
  readonly busy = input(false);
  readonly error = input<string | null>(null);

  readonly moved = output<string | null>();
  readonly closed = output<void>();

  readonly selected = signal<string | null>(null);

  ngOnInit(): void {
    this.selected.set(this.currentAreaId());
  }
}
