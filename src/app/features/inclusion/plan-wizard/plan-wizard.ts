import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { backendErrorMessage } from '../../../core/helpers/backend-error-message';
import {
  ApplicantOption,
  CompatibleProfileOption,
  EvaluatorOption,
  PlanDetail,
  PlanMode,
  PositionOption,
  SiteOption,
  SpaceOption,
} from '../../../core/models/adjustment-plan';
import { CompanyContextService } from '../../../core/services/company-context-service';
import { ToastService } from '../../../core/services/toast-service';
import { InclusionApiService } from '../inclusion-api-service';
import {
  emptyWizard,
  PLAN_MODE_LABELS,
  PLAN_NAME_MAX,
  SPACE_SITUATION_BADGES,
  SPACE_SITUATION_LABELS,
  stepError,
  suggestedName,
  WIZARD_STEPS,
  WizardState,
} from '../plan-rules';

/**
 * Asistente de creacion de planes (S2, Hito 6), con los pasos del prototipo
 * de FUNDADES: modo, persona o puesto y perfil, sede, espacios y datos del
 * plan. Las barreras de los espacios evaluados entran solas al guardar; su
 * prioridad se ajusta despues, en el detalle.
 */
@Component({
  selector: 'app-plan-wizard',
  imports: [RouterLink],
  templateUrl: './plan-wizard.html',
  styleUrl: './plan-wizard.scss',
})
export class PlanWizard {
  private readonly api = inject(InclusionApiService);
  private readonly companyContext = inject(CompanyContextService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly company = this.companyContext.company;
  /** Puede ir a evaluar los espacios pendientes en el Modulo 2 (S3, Hito 5). */
  readonly canEvaluateSpaces = computed(() => this.companyContext.hasAnyPrivilege(['PLANES_ACCESIBILIDAD']));
  readonly steps = WIZARD_STEPS;
  readonly modeLabels = PLAN_MODE_LABELS;
  readonly situationLabels = SPACE_SITUATION_LABELS;
  readonly situationBadges = SPACE_SITUATION_BADGES;
  readonly nameMax = PLAN_NAME_MAX;

  readonly step = signal(0);
  readonly attempted = signal(false);
  readonly state = signal<WizardState>(emptyWizard());
  readonly saving = signal(false);
  readonly saveError = signal<string | null>(null);

  readonly applicants = signal<ApplicantOption[] | null>(null);
  readonly positions = signal<PositionOption[] | null>(null);
  readonly profiles = signal<CompatibleProfileOption[] | null>(null);
  readonly sites = signal<SiteOption[] | null>(null);
  readonly evaluators = signal<EvaluatorOption[] | null>(null);
  readonly spaces = signal<SpaceOption[] | null>(null);
  readonly optionError = signal<string | null>(null);

  readonly currentError = computed(() => stepError(this.step(), this.state()));

  readonly selectedApplicant = computed(
    () => this.applicants()?.find((a) => a.publicId === this.state().postulante) ?? null,
  );
  readonly selectedPosition = computed(
    () =>
      this.positions()?.find((p) => p.evaluacionPublicId === (this.state().puesto ?? this.state().puestoObjetivo)) ??
      null,
  );
  readonly selectedProfile = computed(() => this.profiles()?.find((p) => p.publicId === this.state().perfil) ?? null);
  readonly selectedSite = computed(() => this.sites()?.find((s) => s.publicId === this.state().sede) ?? null);
  readonly selectedEvaluator = computed(
    () => this.evaluators()?.find((e) => e.propio || e.publicId === this.state().evaluador) ?? null,
  );
  readonly selectedSpaces = computed(() => {
    const chosen = new Set(this.state().espacios);
    return (this.spaces() ?? []).filter((s) => chosen.has(s.publicId));
  });
  readonly barrierTotals = computed(() =>
    this.selectedSpaces().reduce(
      (totals, s) => ({ barreras: totals.barreras + s.barreras, alta: totals.alta + s.barrerasAlta }),
      { barreras: 0, alta: 0 },
    ),
  );

  constructor() {
    const params = this.route.snapshot.queryParamMap;
    const modo = params.get('modo');
    if (modo === 'PERSONA' || modo === 'PUESTO') {
      this.chooseMode(modo);
    }
    // Atajo desde la viabilidad (S4): puesto y perfil ya elegidos, se abre en el paso 2.
    const puesto = params.get('puesto');
    if (modo === 'PUESTO' && puesto) {
      this.patch({ puesto, perfil: params.get('perfil') });
      this.step.set(1);
      this.prepareStep(1);
    }
  }

  // --- navegacion -------------------------------------------------------------

  next(): void {
    this.attempted.set(true);
    if (this.currentError()) {
      return;
    }
    this.attempted.set(false);
    const siguiente = this.step() + 1;
    this.step.set(siguiente);
    this.prepareStep(siguiente);
  }

  back(): void {
    this.attempted.set(false);
    this.step.update((s) => Math.max(0, s - 1));
  }

  private prepareStep(step: number): void {
    if (step === 1) {
      this.loadPeopleOrPositions();
    } else if (step === 2 && this.sites() === null) {
      this.load(this.api.sites(this.companyId()), this.sites);
    } else if (step === 3) {
      this.loadSpaces();
    } else if (step === 4 && !this.state().nombre.trim()) {
      this.patch({ nombre: this.suggestion() });
    }
  }

  // --- elecciones ---------------------------------------------------------------

  chooseMode(modo: PlanMode): void {
    if (this.state().modo !== modo) {
      this.state.set({ ...emptyWizard(), modo });
      this.profiles.set(null);
      this.spaces.set(null);
    }
  }

  onApplicant(event: Event): void {
    this.patch({ postulante: value(event), espacios: [] });
    this.spaces.set(null);
  }

  onTargetPosition(event: Event): void {
    this.patch({ puestoObjetivo: value(event) });
  }

  onPosition(event: Event): void {
    const puesto = value(event);
    this.patch({ puesto, perfil: null, espacios: [] });
    this.profiles.set(null);
    this.spaces.set(null);
    if (puesto) {
      this.load(this.api.compatibleProfiles(this.companyId(), puesto), this.profiles);
    }
  }

  chooseProfile(publicId: string): void {
    this.patch({ perfil: publicId, espacios: [] });
    this.spaces.set(null);
  }

  onSite(event: Event): void {
    const sede = value(event);
    this.patch({ sede, evaluador: null, requiereEvaluador: false, espacios: [] });
    this.evaluators.set(null);
    this.spaces.set(null);
    if (!sede) {
      return;
    }
    this.api.evaluators(this.companyId(), sede).subscribe({
      next: (list) => {
        this.evaluators.set(list);
        this.patch({ requiereEvaluador: !list.some((e) => e.propio) });
      },
      error: (error: unknown) => this.optionError.set(backendErrorMessage(error, 'No pudimos cargar los evaluadores.')),
    });
  }

  onEvaluator(event: Event): void {
    this.patch({ evaluador: value(event) });
  }

  toggleSpace(publicId: string): void {
    const espacios = this.state().espacios;
    this.patch({
      espacios: espacios.includes(publicId) ? espacios.filter((id) => id !== publicId) : [...espacios, publicId],
    });
  }

  selectAllSpaces(all: boolean): void {
    this.patch({ espacios: all ? (this.spaces() ?? []).map((s) => s.publicId) : [] });
  }

  isSpaceChosen(publicId: string): boolean {
    return this.state().espacios.includes(publicId);
  }

  onName(event: Event): void {
    this.patch({ nombre: (event.target as HTMLInputElement).value });
  }

  // --- guardar --------------------------------------------------------------------

  save(): void {
    this.attempted.set(true);
    if (this.currentError() || this.saving()) {
      return;
    }
    const s = this.state();
    const comun = {
      nombre: s.nombre.trim(),
      sedePublicId: s.sede as string,
      sedeEvaluadorPublicId: s.requiereEvaluador ? s.evaluador : null,
      espacioPublicIds: s.espacios,
    };
    const request: Observable<PlanDetail> =
      s.modo === 'PERSONA'
        ? this.api.createPerson(this.companyId(), {
            ...comun,
            postulantePublicId: s.postulante as string,
            puestoEvaluacionPublicId: s.puestoObjetivo,
          })
        : this.api.createPosition(this.companyId(), {
            ...comun,
            puestoEvaluacionPublicId: s.puesto as string,
            perfilPublicId: s.perfil as string,
          });

    this.saving.set(true);
    this.saveError.set(null);
    request.subscribe({
      next: (plan) => {
        this.saving.set(false);
        const n = plan.barreras.length;
        this.toast.success(`Plan «${plan.nombre}» creado con ${n} ${n === 1 ? 'barrera' : 'barreras'}.`);
        this.router.navigate(['../planes', plan.publicId], { relativeTo: this.route });
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.saveError.set(backendErrorMessage(error, 'No pudimos crear el plan.'));
      },
    });
  }

  // --- apoyo ----------------------------------------------------------------------

  private loadPeopleOrPositions(): void {
    if (this.state().modo === 'PERSONA' && this.applicants() === null) {
      this.load(this.api.applicants(this.companyId()), this.applicants);
    }
    // El Modo A tambien ofrece un puesto objetivo opcional.
    if (this.positions() === null) {
      this.load(this.api.positions(this.companyId()), this.positions);
    }
    const puesto = this.state().puesto;
    if (this.state().modo === 'PUESTO' && puesto && this.profiles() === null) {
      this.load(this.api.compatibleProfiles(this.companyId(), puesto), this.profiles);
    }
  }

  private loadSpaces(): void {
    const s = this.state();
    if (!s.sede) {
      return;
    }
    const perfiles =
      s.modo === 'PERSONA' ? (this.selectedApplicant()?.perfiles.map((p) => p.publicId) ?? []) : [s.perfil as string];
    this.spaces.set(null);
    this.load(this.api.spaces(this.companyId(), s.sede, perfiles), this.spaces);
  }

  private load<T>(source: Observable<T>, target: { set(value: T): void }): void {
    this.optionError.set(null);
    source.subscribe({
      next: (data) => target.set(data),
      error: (error: unknown) => this.optionError.set(backendErrorMessage(error, 'No pudimos cargar las opciones.')),
    });
  }

  private suggestion(): string {
    const s = this.state();
    if (!s.modo) {
      return '';
    }
    return suggestedName(
      s.modo,
      this.selectedApplicant()?.nombre,
      this.selectedPosition()?.puesto,
      this.selectedProfile()?.nombre,
    ).slice(0, PLAN_NAME_MAX);
  }

  private patch(cambios: Partial<WizardState>): void {
    this.state.update((s) => ({ ...s, ...cambios }));
  }

  private companyId(): string {
    return this.company()?.publicId ?? '';
  }
}

function value(event: Event): string | null {
  const v = (event.target as HTMLSelectElement).value;
  return v ? v : null;
}
