import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  ApplicantOption,
  CompatibleProfileOption,
  CreatePersonPlanRequest,
  CreatePositionPlanRequest,
  EvaluatorOption,
  PlanDetail,
  PlanMode,
  PlanStatus,
  PlanSummary,
  PositionOption,
  SiteOption,
  SpaceOption,
} from '../../core/models/adjustment-plan';
import { ApiResponse } from '../../core/models/api-response';

/** Planes de ajustes del Modulo 3 y opciones del asistente. */
@Injectable({
  providedIn: 'root',
})
export class InclusionApiService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.base}/api/companies`;

  list(companyPublicId: string, filters: { modo?: PlanMode; estado?: PlanStatus | null }): Observable<PlanSummary[]> {
    let params = new HttpParams();
    if (filters.modo) {
      params = params.set('modo', filters.modo);
    }
    if (filters.estado) {
      params = params.set('estado', filters.estado);
    }
    return this.http
      .get<ApiResponse<PlanSummary[]>>(this.plansUrl(companyPublicId), { params })
      .pipe(map((response) => response.data));
  }

  get(companyPublicId: string, planPublicId: string): Observable<PlanDetail> {
    return this.http
      .get<ApiResponse<PlanDetail>>(`${this.plansUrl(companyPublicId)}/${planPublicId}`)
      .pipe(map((response) => response.data));
  }

  createPerson(companyPublicId: string, payload: CreatePersonPlanRequest): Observable<PlanDetail> {
    return this.http
      .post<ApiResponse<PlanDetail>>(`${this.plansUrl(companyPublicId)}/person`, payload)
      .pipe(map((response) => response.data));
  }

  createPosition(companyPublicId: string, payload: CreatePositionPlanRequest): Observable<PlanDetail> {
    return this.http
      .post<ApiResponse<PlanDetail>>(`${this.plansUrl(companyPublicId)}/position`, payload)
      .pipe(map((response) => response.data));
  }

  applicants(companyPublicId: string): Observable<ApplicantOption[]> {
    return this.option<ApplicantOption[]>(companyPublicId, 'applicants');
  }

  positions(companyPublicId: string): Observable<PositionOption[]> {
    return this.option<PositionOption[]>(companyPublicId, 'positions');
  }

  compatibleProfiles(companyPublicId: string, evaluationPublicId: string): Observable<CompatibleProfileOption[]> {
    return this.option<CompatibleProfileOption[]>(companyPublicId, `positions/${evaluationPublicId}/profiles`);
  }

  sites(companyPublicId: string): Observable<SiteOption[]> {
    return this.option<SiteOption[]>(companyPublicId, 'sites');
  }

  evaluators(companyPublicId: string, sitePublicId: string): Observable<EvaluatorOption[]> {
    return this.option<EvaluatorOption[]>(companyPublicId, `sites/${sitePublicId}/evaluators`);
  }

  spaces(companyPublicId: string, sitePublicId: string, profilePublicIds: string[]): Observable<SpaceOption[]> {
    let params = new HttpParams();
    for (const id of profilePublicIds) {
      params = params.append('perfilIds', id);
    }
    return this.http
      .get<ApiResponse<SpaceOption[]>>(`${this.plansUrl(companyPublicId)}/options/sites/${sitePublicId}/spaces`, {
        params,
      })
      .pipe(map((response) => response.data));
  }

  private option<T>(companyPublicId: string, path: string): Observable<T> {
    return this.http
      .get<ApiResponse<T>>(`${this.plansUrl(companyPublicId)}/options/${path}`)
      .pipe(map((response) => response.data));
  }

  private plansUrl(companyPublicId: string): string {
    return `${this.apiUrl}/${companyPublicId}/plans`;
  }
}
