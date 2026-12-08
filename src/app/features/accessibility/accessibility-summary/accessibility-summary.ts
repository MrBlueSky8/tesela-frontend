import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import { AccessibilitySite, SiteSummary, SummarySpaceRow } from '../../../core/models/accessibility';
import { CompanyContextService } from '../../../core/services/company-context-service';
import { AccessibilityApiService } from '../accessibility-api-service';
import { MODULE_ROUTE, spaceLink } from '../accessibility-rules';
import { STATE_LABELS, STATE_TONES } from '../findings-rules';
import {
  complianceWidth,
  coverageLabel,
  formatCompliance,
  mostBarriers,
  mostPossibilities,
  pendingSpaces,
} from '../summary-rules';

/**
 * Resumen de accesibilidad de una sede (S4, Hito 5): cumplimiento de la sede
 * y por area, cobertura, y los espacios con mayores barreras y con mayores
 * posibilidades, para todos los perfiles o para uno. Sede y perfil van en la
 * URL (?sede=&perfil=).
 */
@Component({
  selector: 'app-accessibility-summary',
  imports: [RouterLink],
  templateUrl: './accessibility-summary.html',
  styleUrl: './accessibility-summary.scss',
})
export class AccessibilitySummaryPage {
  private readonly api = inject(AccessibilityApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly company = inject(CompanyContextService).company;

  readonly moduleRoute = MODULE_ROUTE;
  readonly formatCompliance = formatCompliance;
  readonly complianceWidth = complianceWidth;
  readonly stateLabels = STATE_LABELS;
  readonly stateTones = STATE_TONES;

  readonly sites = signal<AccessibilitySite[] | null>(null);
  readonly site = signal<string | null>(null);
  readonly profile = signal<string | null>(this.route.snapshot.queryParamMap.get('perfil'));
  readonly summary = signal<SiteSummary | null>(null);
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);

  readonly barriersRanking = computed(() => mostBarriers(this.summary()?.espacios ?? []));
  readonly possibilitiesRanking = computed(() => mostPossibilities(this.summary()?.espacios ?? []));
  readonly pending = computed(() => pendingSpaces(this.summary()?.espacios ?? []));
  readonly coverage = computed(() => {
    const s = this.summary();
    return s ? coverageLabel(s.espaciosEvaluados, s.espaciosActivos) : '';
  });

  constructor() {
    this.api.sites(this.companyId()).subscribe({
      next: (sites) => {
        this.sites.set(sites);
        const wanted = this.route.snapshot.queryParamMap.get('sede');
        const chosen = sites.find((s) => s.publicId === wanted) ?? (sites.length === 1 ? sites[0] : null);
        if (chosen) {
          this.site.set(chosen.publicId);
          this.load();
        }
      },
      error: (error: unknown) => this.loadError.set(backendErrorMessage(error, 'No pudimos cargar tus sedes.')),
    });
  }

  onSite(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value) {
      this.site.set(value);
      this.load();
    }
  }

  onProfile(event: Event): void {
    this.profile.set((event.target as HTMLSelectElement).value || null);
    this.load();
  }

  load(): void {
    const site = this.site();
    if (!site) {
      return;
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { sede: site, perfil: this.profile() },
      replaceUrl: true,
    });
    this.loading.set(true);
    this.loadError.set(null);
    this.api.summary(this.companyId(), site, this.profile()).subscribe({
      next: (summary) => {
        this.loading.set(false);
        this.summary.set(summary);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.loadError.set(backendErrorMessage(error, 'No pudimos cargar el resumen de la sede.'));
      },
    });
  }

  spaceLink(row: SummarySpaceRow): string[] {
    return spaceLink(this.site() ?? '', row.publicId);
  }

  findingsLink(row: SummarySpaceRow): string[] | null {
    return row.evaluacionPublicId
      ? spaceLink(this.site() ?? '', row.publicId, 'evaluacion', row.evaluacionPublicId, 'hallazgos')
      : null;
  }

  private companyId(): string {
    return this.company()?.publicId ?? '';
  }
}
