import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import {
  ChecklistRow,
  ChecklistView,
  SpaceEvaluationMode,
  UpdateResultRequest,
} from '../../../core/models/accessibility';
import { CompanyContextService } from '../../../core/services/company-context-service';
import { ToastService } from '../../../core/services/toast-service';
import { ConfirmDialog } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { AccessibilityApiService } from '../accessibility-api-service';
import { elementTypeIcon, spaceLink } from '../accessibility-rules';
import { ChecklistRowComponent } from '../checklist-row/checklist-row';
import { answeredCount, firstToReview, MODE_LABELS, publishBlocker } from '../checklist-rules';

/**
 * Checklist de un espacio, como la pantalla del prototipo (S2, Hito 5): modo
 * detallado o simplificado, contadores, un bloque por elemento con sus
 * criterios, y publicar o descartar el borrador. Cada respuesta se guarda al
 * momento. Una evaluacion publicada se ve en solo lectura.
 */
@Component({
  selector: 'app-space-checklist',
  imports: [RouterLink, DatePipe, ConfirmDialog, ChecklistRowComponent],
  templateUrl: './space-checklist.html',
  styleUrl: './space-checklist.scss',
})
export class SpaceChecklistPage {
  private readonly api = inject(AccessibilityApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly company = inject(CompanyContextService).company;

  readonly sitePublicId = this.route.snapshot.paramMap.get('sitePublicId') ?? '';
  readonly spacePublicId = this.route.snapshot.paramMap.get('spacePublicId') ?? '';
  readonly evaluationPublicId = this.route.snapshot.paramMap.get('evaluationPublicId') ?? '';
  readonly detailLink = spaceLink(this.sitePublicId, this.spacePublicId);
  readonly findingsLink = spaceLink(this.sitePublicId, this.spacePublicId, 'evaluacion', this.evaluationPublicId, 'hallazgos');
  readonly modeLabels = MODE_LABELS;
  readonly modes: SpaceEvaluationMode[] = ['DETALLADO', 'SIMPLIFICADO'];
  readonly elementIcon = elementTypeIcon;
  readonly answeredCount = answeredCount;

  readonly view = signal<ChecklistView | null>(null);
  readonly loadError = signal<string | null>(null);
  readonly savingRows = signal<ReadonlySet<string>>(new Set());
  readonly rowErrors = signal<Record<string, string>>({});
  readonly busy = signal(false);
  readonly actionError = signal<string | null>(null);
  readonly confirming = signal<'publicar' | 'descartar' | null>(null);

  readonly editable = computed(() => this.view()?.evaluacion.estado === 'BORRADOR');
  readonly counters = computed(() => this.view()?.evaluacion.contadores ?? null);
  readonly blocker = computed(() => {
    const c = this.counters();
    return c ? publishBlocker(c) : null;
  });
  readonly verified = computed(() => {
    const c = this.counters();
    return c ? c.total - c.pendientes : 0;
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loadError.set(null);
    this.api.evaluation(this.companyId(), this.sitePublicId, this.spacePublicId, this.evaluationPublicId).subscribe({
      next: (view) => this.view.set(view),
      error: (error: unknown) => this.loadError.set(backendErrorMessage(error, 'No pudimos cargar la evaluación.')),
    });
  }

  answer(row: ChecklistRow, payload: UpdateResultRequest): void {
    this.setSaving(row.publicId, true);
    this.setRowError(row.publicId, null);
    this.api
      .answer(this.companyId(), this.sitePublicId, this.spacePublicId, this.evaluationPublicId, row.publicId, payload)
      .subscribe({
        next: ({ fila, contadores }) => {
          this.setSaving(row.publicId, false);
          const current = this.view();
          if (!current) {
            return;
          }
          this.view.set({
            ...current,
            evaluacion: { ...current.evaluacion, contadores },
            elementos: current.elementos.map((e) => ({
              ...e,
              resultados: e.resultados.map((r) => (r.publicId === fila.publicId ? fila : r)),
            })),
          });
        },
        error: (error: unknown) => {
          this.setSaving(row.publicId, false);
          this.setRowError(row.publicId, backendErrorMessage(error, 'No se guardó la respuesta.'));
        },
      });
  }

  changeMode(modo: SpaceEvaluationMode): void {
    if (this.view()?.evaluacion.modo === modo) {
      return;
    }
    this.busy.set(true);
    this.api.changeMode(this.companyId(), this.sitePublicId, this.spacePublicId, this.evaluationPublicId, modo).subscribe({
      next: (view) => {
        this.busy.set(false);
        this.view.set(view);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.toast.error(backendErrorMessage(error, 'No pudimos cambiar el modo.'));
      },
    });
  }

  goToNext(): void {
    const current = this.view();
    const target = current ? firstToReview(current.elementos) : null;
    if (target) {
      const row = document.getElementById(`fila-${target}`);
      row?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      row?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
    }
  }

  publish(): void {
    this.busy.set(true);
    this.actionError.set(null);
    this.api.publish(this.companyId(), this.sitePublicId, this.spacePublicId, this.evaluationPublicId).subscribe({
      next: () => {
        this.toast.success('Evaluación publicada.');
        void this.router.navigate(this.findingsLink);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.confirming.set(null);
        this.actionError.set(backendErrorMessage(error, 'No pudimos publicar la evaluación.'));
      },
    });
  }

  discard(): void {
    this.busy.set(true);
    this.api.discard(this.companyId(), this.sitePublicId, this.spacePublicId, this.evaluationPublicId).subscribe({
      next: () => {
        this.toast.success('Borrador descartado.');
        void this.router.navigate(this.detailLink);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.confirming.set(null);
        this.actionError.set(backendErrorMessage(error, 'No pudimos descartar el borrador.'));
      },
    });
  }

  rowError(publicId: string): string | null {
    return this.rowErrors()[publicId] ?? null;
  }

  isSaving(publicId: string): boolean {
    return this.savingRows().has(publicId);
  }

  private setSaving(publicId: string, saving: boolean): void {
    const next = new Set(this.savingRows());
    if (saving) {
      next.add(publicId);
    } else {
      next.delete(publicId);
    }
    this.savingRows.set(next);
  }

  private setRowError(publicId: string, message: string | null): void {
    const next = { ...this.rowErrors() };
    if (message) {
      next[publicId] = message;
    } else {
      delete next[publicId];
    }
    this.rowErrors.set(next);
  }

  private companyId(): string {
    return this.company()?.publicId ?? '';
  }
}
