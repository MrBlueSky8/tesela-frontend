import { DatePipe } from '@angular/common';
import { afterNextRender, Component, computed, inject, Injector, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import { Finding, FindingsView } from '../../../core/models/accessibility';
import { CompanyContextService } from '../../../core/services/company-context-service';
import { AccessibilityApiService } from '../accessibility-api-service';
import { spaceLink } from '../accessibility-rules';
import { EvidenceDialog } from '../evidence-dialog/evidence-dialog';
import { EvidenceImage } from '../evidence-image/evidence-image';
import {
  correctabilityTag,
  filterByProfile,
  findingAnchor,
  measuredLabel,
  profileSummary,
  STATE_LABELS,
  STATE_TONES,
} from '../findings-rules';

/**
 * Hallazgos de una evaluacion, como la pantalla del prototipo (S3, Hito 5):
 * estado de accesibilidad, barreras con su solucion, perfiles afectados y
 * corregibilidad, y la relacion perfiles - gravedad con filtro por perfil. De
 * un borrador es una vista previa. El Modulo 3 enlaza a una tarjeta con
 * #hallazgo-{resultado}.
 */
@Component({
  selector: 'app-space-findings',
  imports: [RouterLink, DatePipe, EvidenceImage, EvidenceDialog],
  templateUrl: './space-findings.html',
  styleUrl: './space-findings.scss',
})
export class SpaceFindingsPage {
  private readonly api = inject(AccessibilityApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);
  private readonly company = inject(CompanyContextService).company;

  readonly sitePublicId = this.route.snapshot.paramMap.get('sitePublicId') ?? '';
  readonly spacePublicId = this.route.snapshot.paramMap.get('spacePublicId') ?? '';
  readonly evaluationPublicId = this.route.snapshot.paramMap.get('evaluationPublicId') ?? '';
  readonly detailLink = spaceLink(this.sitePublicId, this.spacePublicId);
  readonly checklistLink = spaceLink(this.sitePublicId, this.spacePublicId, 'evaluacion', this.evaluationPublicId);
  readonly stateLabels = STATE_LABELS;
  readonly stateTones = STATE_TONES;
  readonly correctabilityTag = correctabilityTag;
  readonly measuredLabel = measuredLabel;
  readonly anchor = findingAnchor;

  readonly view = signal<FindingsView | null>(null);
  readonly loadError = signal<string | null>(null);
  readonly profile = signal<string | null>(null);
  /** Tarjeta a la que se llego desde un plan del Modulo 3. */
  readonly highlighted = signal<string | null>(null);
  /** Barrera cuyas fotos se amplian (S5). */
  readonly photoFinding = signal<Finding | null>(null);

  readonly summary = computed(() => profileSummary(this.view()?.barreras ?? []));
  readonly visible = computed(() => filterByProfile(this.view()?.barreras ?? [], this.profile()));
  readonly counts = computed(() => {
    const barreras = this.view()?.barreras ?? [];
    return {
      alta: barreras.filter((b) => b.urgencia === 'ALTA').length,
      media: barreras.filter((b) => b.urgencia !== 'ALTA').length,
    };
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loadError.set(null);
    this.api.findings(this.companyId(), this.sitePublicId, this.spacePublicId, this.evaluationPublicId).subscribe({
      next: (view) => {
        this.view.set(view);
        this.scrollToFragment();
      },
      error: (error: unknown) => this.loadError.set(backendErrorMessage(error, 'No pudimos cargar los hallazgos.')),
    });
  }

  toggleProfile(publicId: string): void {
    this.profile.set(this.profile() === publicId ? null : publicId);
  }

  private scrollToFragment(): void {
    const fragment = this.route.snapshot.fragment;
    if (!fragment) {
      return;
    }
    this.highlighted.set(fragment);
    afterNextRender(
      () => document.getElementById(fragment)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      { injector: this.injector },
    );
  }

  private companyId(): string {
    return this.company()?.publicId ?? '';
  }
}
