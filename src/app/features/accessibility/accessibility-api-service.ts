import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  AccessibilityCriterionItem,
  AccessibilitySite,
  CatalogTypeItem,
  ChecklistView,
  CreateSpaceRequest,
  EvaluationSummary,
  EvaluatorOption,
  EvidenceItem,
  FindingsView,
  RecordStatus,
  ResultUpdate,
  SiteAreaItem,
  SiteSummary,
  SpaceDetail,
  SpaceElementRequest,
  SpaceEvaluationMode,
  SpaceSummary,
  UpdateResultRequest,
} from '../../core/models/accessibility';
import { ApiResponse } from '../../core/models/api-response';

/** Estructura fisica del Modulo 2: sedes, areas, espacios y elementos (S1, Hito 5). */
@Injectable({
  providedIn: 'root',
})
export class AccessibilityApiService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.base}/api/companies`;
  private readonly catalogUrl = `${environment.base}/api/catalogs`;

  sites(companyPublicId: string): Observable<AccessibilitySite[]> {
    return this.get<AccessibilitySite[]>(`${this.base(companyPublicId)}/sites`);
  }

  // --- areas -----------------------------------------------------------------

  areas(companyPublicId: string, sitePublicId: string): Observable<SiteAreaItem[]> {
    return this.get<SiteAreaItem[]>(`${this.siteUrl(companyPublicId, sitePublicId)}/areas`);
  }

  createArea(companyPublicId: string, sitePublicId: string, nombre: string): Observable<SiteAreaItem> {
    return this.http
      .post<ApiResponse<SiteAreaItem>>(`${this.siteUrl(companyPublicId, sitePublicId)}/areas`, { nombre })
      .pipe(map((response) => response.data));
  }

  renameArea(companyPublicId: string, sitePublicId: string, areaPublicId: string, nombre: string): Observable<SiteAreaItem> {
    return this.http
      .patch<ApiResponse<SiteAreaItem>>(this.areaUrl(companyPublicId, sitePublicId, areaPublicId), { nombre })
      .pipe(map((response) => response.data));
  }

  deleteArea(companyPublicId: string, sitePublicId: string, areaPublicId: string): Observable<void> {
    return this.http
      .delete<ApiResponse<void>>(this.areaUrl(companyPublicId, sitePublicId, areaPublicId))
      .pipe(map(() => undefined));
  }

  // --- espacios --------------------------------------------------------------

  spaces(companyPublicId: string, sitePublicId: string, includeInactive: boolean): Observable<SpaceSummary[]> {
    const params = new HttpParams().set('incluirInactivos', includeInactive);
    return this.http
      .get<ApiResponse<SpaceSummary[]>>(`${this.siteUrl(companyPublicId, sitePublicId)}/spaces`, { params })
      .pipe(map((response) => response.data));
  }

  space(companyPublicId: string, sitePublicId: string, spacePublicId: string): Observable<SpaceDetail> {
    return this.get<SpaceDetail>(this.spaceUrl(companyPublicId, sitePublicId, spacePublicId));
  }

  createSpace(companyPublicId: string, sitePublicId: string, payload: CreateSpaceRequest): Observable<SpaceDetail> {
    return this.http
      .post<ApiResponse<SpaceDetail>>(`${this.siteUrl(companyPublicId, sitePublicId)}/spaces`, payload)
      .pipe(map((response) => response.data));
  }

  renameSpace(companyPublicId: string, sitePublicId: string, spacePublicId: string, nombre: string): Observable<SpaceDetail> {
    return this.http
      .patch<ApiResponse<SpaceDetail>>(this.spaceUrl(companyPublicId, sitePublicId, spacePublicId), { nombre })
      .pipe(map((response) => response.data));
  }

  moveSpace(
    companyPublicId: string,
    sitePublicId: string,
    spacePublicId: string,
    areaPublicId: string | null,
  ): Observable<SpaceDetail> {
    return this.http
      .put<ApiResponse<SpaceDetail>>(`${this.spaceUrl(companyPublicId, sitePublicId, spacePublicId)}/area`, {
        areaPublicId,
      })
      .pipe(map((response) => response.data));
  }

  changeSpaceStatus(
    companyPublicId: string,
    sitePublicId: string,
    spacePublicId: string,
    estado: RecordStatus,
  ): Observable<SpaceDetail> {
    return this.http
      .patch<ApiResponse<SpaceDetail>>(`${this.spaceUrl(companyPublicId, sitePublicId, spacePublicId)}/status`, {
        estado,
      })
      .pipe(map((response) => response.data));
  }

  replaceElements(
    companyPublicId: string,
    sitePublicId: string,
    spacePublicId: string,
    elementos: SpaceElementRequest[],
  ): Observable<SpaceDetail> {
    return this.http
      .put<ApiResponse<SpaceDetail>>(`${this.spaceUrl(companyPublicId, sitePublicId, spacePublicId)}/elements`, {
        elementos,
      })
      .pipe(map((response) => response.data));
  }

  // --- evidencias (S5) -----------------------------------------------------

  uploadEvidence(
    companyPublicId: string,
    sitePublicId: string,
    spacePublicId: string,
    evaluationPublicId: string,
    resultPublicId: string,
    file: Blob,
    fileName: string,
    descripcion: string | null,
  ): Observable<EvidenceItem> {
    const form = new FormData();
    form.append('file', file, fileName);
    if (descripcion) {
      form.append('descripcion', descripcion);
    }
    return this.http
      .post<ApiResponse<EvidenceItem>>(this.evidencesUrl(companyPublicId, sitePublicId, spacePublicId, evaluationPublicId, resultPublicId), form)
      .pipe(map((response) => response.data));
  }

  deleteEvidence(
    companyPublicId: string,
    sitePublicId: string,
    spacePublicId: string,
    evaluationPublicId: string,
    resultPublicId: string,
    evidencePublicId: string,
  ): Observable<void> {
    const url = `${this.evidencesUrl(companyPublicId, sitePublicId, spacePublicId, evaluationPublicId, resultPublicId)}/${encodeURIComponent(evidencePublicId)}`;
    return this.http.delete<ApiResponse<void>>(url).pipe(map(() => undefined));
  }

  /** Contenido de una foto: lo entrega el backend solo a quien tiene acceso a la sede. */
  evidenceContent(companyPublicId: string, sitePublicId: string, spacePublicId: string, evidencePublicId: string): Observable<Blob> {
    return this.http.get(
      `${this.spaceUrl(companyPublicId, sitePublicId, spacePublicId)}/evidences/${encodeURIComponent(evidencePublicId)}/content`,
      { responseType: 'blob' },
    );
  }

  private evidencesUrl(companyPublicId: string, sitePublicId: string, spacePublicId: string, evaluationPublicId: string, resultPublicId: string): string {
    return `${this.evaluationUrl(companyPublicId, sitePublicId, spacePublicId, evaluationPublicId)}/results/${encodeURIComponent(resultPublicId)}/evidences`;
  }

  // --- resumen (S4) --------------------------------------------------------

  summary(companyPublicId: string, sitePublicId: string, profilePublicId: string | null): Observable<SiteSummary> {
    let params = new HttpParams();
    if (profilePublicId) {
      params = params.set('perfil', profilePublicId);
    }
    return this.http
      .get<ApiResponse<SiteSummary>>(`${this.siteUrl(companyPublicId, sitePublicId)}/summary`, { params })
      .pipe(map((response) => response.data));
  }

  // --- evaluaciones (S2) ----------------------------------------------------

  evaluators(companyPublicId: string, sitePublicId: string): Observable<EvaluatorOption[]> {
    return this.get<EvaluatorOption[]>(`${this.siteUrl(companyPublicId, sitePublicId)}/evaluators`);
  }

  evaluations(companyPublicId: string, sitePublicId: string, spacePublicId: string): Observable<EvaluationSummary[]> {
    return this.get<EvaluationSummary[]>(`${this.spaceUrl(companyPublicId, sitePublicId, spacePublicId)}/evaluations`);
  }

  startEvaluation(
    companyPublicId: string,
    sitePublicId: string,
    spacePublicId: string,
    payload: { modo: SpaceEvaluationMode | null; sedeEvaluadorPublicId: string | null },
  ): Observable<ChecklistView> {
    return this.http
      .post<ApiResponse<ChecklistView>>(`${this.spaceUrl(companyPublicId, sitePublicId, spacePublicId)}/evaluations`, payload)
      .pipe(map((response) => response.data));
  }

  evaluation(companyPublicId: string, sitePublicId: string, spacePublicId: string, evaluationPublicId: string): Observable<ChecklistView> {
    return this.get<ChecklistView>(this.evaluationUrl(companyPublicId, sitePublicId, spacePublicId, evaluationPublicId));
  }

  answer(
    companyPublicId: string,
    sitePublicId: string,
    spacePublicId: string,
    evaluationPublicId: string,
    resultPublicId: string,
    payload: UpdateResultRequest,
  ): Observable<ResultUpdate> {
    const url = `${this.evaluationUrl(companyPublicId, sitePublicId, spacePublicId, evaluationPublicId)}/results/${encodeURIComponent(resultPublicId)}`;
    return this.http.put<ApiResponse<ResultUpdate>>(url, payload).pipe(map((response) => response.data));
  }

  changeMode(
    companyPublicId: string,
    sitePublicId: string,
    spacePublicId: string,
    evaluationPublicId: string,
    modo: SpaceEvaluationMode,
  ): Observable<ChecklistView> {
    return this.http
      .patch<ApiResponse<ChecklistView>>(this.evaluationUrl(companyPublicId, sitePublicId, spacePublicId, evaluationPublicId), { modo })
      .pipe(map((response) => response.data));
  }

  findings(companyPublicId: string, sitePublicId: string, spacePublicId: string, evaluationPublicId: string): Observable<FindingsView> {
    return this.get<FindingsView>(`${this.evaluationUrl(companyPublicId, sitePublicId, spacePublicId, evaluationPublicId)}/findings`);
  }

  publish(companyPublicId: string, sitePublicId: string, spacePublicId: string, evaluationPublicId: string): Observable<EvaluationSummary> {
    return this.http
      .post<ApiResponse<EvaluationSummary>>(
        `${this.evaluationUrl(companyPublicId, sitePublicId, spacePublicId, evaluationPublicId)}/publish`,
        {},
      )
      .pipe(map((response) => response.data));
  }

  discard(companyPublicId: string, sitePublicId: string, spacePublicId: string, evaluationPublicId: string): Observable<void> {
    return this.http
      .delete<ApiResponse<void>>(this.evaluationUrl(companyPublicId, sitePublicId, spacePublicId, evaluationPublicId))
      .pipe(map(() => undefined));
  }

  // --- catalogos -------------------------------------------------------------

  spaceTypes(): Observable<CatalogTypeItem[]> {
    return this.get<CatalogTypeItem[]>(`${this.catalogUrl}/space-types`);
  }

  elementTypes(): Observable<CatalogTypeItem[]> {
    return this.get<CatalogTypeItem[]>(`${this.catalogUrl}/element-types`);
  }

  criteria(): Observable<AccessibilityCriterionItem[]> {
    return this.get<AccessibilityCriterionItem[]>(`${this.catalogUrl}/accessibility-criteria`);
  }

  private get<T>(url: string): Observable<T> {
    return this.http.get<ApiResponse<T>>(url).pipe(map((response) => response.data));
  }

  private base(companyPublicId: string): string {
    return `${this.apiUrl}/${encodeURIComponent(companyPublicId)}/accessibility`;
  }

  private siteUrl(companyPublicId: string, sitePublicId: string): string {
    return `${this.base(companyPublicId)}/sites/${encodeURIComponent(sitePublicId)}`;
  }

  private areaUrl(companyPublicId: string, sitePublicId: string, areaPublicId: string): string {
    return `${this.siteUrl(companyPublicId, sitePublicId)}/areas/${encodeURIComponent(areaPublicId)}`;
  }

  private spaceUrl(companyPublicId: string, sitePublicId: string, spacePublicId: string): string {
    return `${this.siteUrl(companyPublicId, sitePublicId)}/spaces/${encodeURIComponent(spacePublicId)}`;
  }

  private evaluationUrl(companyPublicId: string, sitePublicId: string, spacePublicId: string, evaluationPublicId: string): string {
    return `${this.spaceUrl(companyPublicId, sitePublicId, spacePublicId)}/evaluations/${encodeURIComponent(evaluationPublicId)}`;
  }
}
