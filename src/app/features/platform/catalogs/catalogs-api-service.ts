import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models/api-response';
import {
  AdminAdjustmentReference,
  AdminAdjustmentReferenceRequest,
  AdminCatalogType,
  AdminCatalogTypeRequest,
  AdminCriterion,
  AdminCriterionRequest,
  InclusionParameters,
  InclusionParametersRequest,
} from '../../../core/models/catalog-admin';

/** Los dos catálogos de tipos comparten forma. */
export type CatalogTypeKind = 'space-types' | 'element-types';

/** Catálogos de FUNDADES. Solo ADMIN_PLATAFORMA (/api/admin/**). Nada se borra: se desactiva. */
@Injectable({
  providedIn: 'root',
})
export class CatalogsApiService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.base}/api/admin/catalogs`;

  criteria(): Observable<AdminCriterion[]> {
    return this.http
      .get<ApiResponse<AdminCriterion[]>>(`${this.apiUrl}/accessibility-criteria`)
      .pipe(map((response) => response.data));
  }

  createCriterion(payload: AdminCriterionRequest): Observable<AdminCriterion> {
    return this.http
      .post<ApiResponse<AdminCriterion>>(`${this.apiUrl}/accessibility-criteria`, payload)
      .pipe(map((response) => response.data));
  }

  updateCriterion(publicId: string, payload: AdminCriterionRequest): Observable<AdminCriterion> {
    return this.http
      .put<ApiResponse<AdminCriterion>>(
        `${this.apiUrl}/accessibility-criteria/${encodeURIComponent(publicId)}`,
        payload,
      )
      .pipe(map((response) => response.data));
  }

  setCriterionActive(publicId: string, activo: boolean): Observable<AdminCriterion> {
    return this.http
      .patch<ApiResponse<AdminCriterion>>(
        `${this.apiUrl}/accessibility-criteria/${encodeURIComponent(publicId)}/status`,
        { activo },
      )
      .pipe(map((response) => response.data));
  }

  types(kind: CatalogTypeKind): Observable<AdminCatalogType[]> {
    return this.http
      .get<ApiResponse<AdminCatalogType[]>>(`${this.apiUrl}/${kind}`)
      .pipe(map((response) => response.data));
  }

  createType(kind: CatalogTypeKind, payload: AdminCatalogTypeRequest): Observable<AdminCatalogType> {
    return this.http
      .post<ApiResponse<AdminCatalogType>>(`${this.apiUrl}/${kind}`, payload)
      .pipe(map((response) => response.data));
  }

  updateType(
    kind: CatalogTypeKind,
    publicId: string,
    payload: AdminCatalogTypeRequest,
  ): Observable<AdminCatalogType> {
    return this.http
      .put<ApiResponse<AdminCatalogType>>(`${this.apiUrl}/${kind}/${encodeURIComponent(publicId)}`, payload)
      .pipe(map((response) => response.data));
  }

  setTypeActive(kind: CatalogTypeKind, publicId: string, activo: boolean): Observable<AdminCatalogType> {
    return this.http
      .patch<ApiResponse<AdminCatalogType>>(
        `${this.apiUrl}/${kind}/${encodeURIComponent(publicId)}/status`,
        { activo },
      )
      .pipe(map((response) => response.data));
  }

  adjustmentReferences(): Observable<AdminAdjustmentReference[]> {
    return this.http
      .get<ApiResponse<AdminAdjustmentReference[]>>(`${this.apiUrl}/adjustment-references`)
      .pipe(map((response) => response.data));
  }

  createAdjustmentReference(payload: AdminAdjustmentReferenceRequest): Observable<AdminAdjustmentReference> {
    return this.http
      .post<ApiResponse<AdminAdjustmentReference>>(`${this.apiUrl}/adjustment-references`, payload)
      .pipe(map((response) => response.data));
  }

  updateAdjustmentReference(
    publicId: string,
    payload: AdminAdjustmentReferenceRequest,
  ): Observable<AdminAdjustmentReference> {
    return this.http
      .put<ApiResponse<AdminAdjustmentReference>>(
        `${this.apiUrl}/adjustment-references/${encodeURIComponent(publicId)}`,
        payload,
      )
      .pipe(map((response) => response.data));
  }

  setAdjustmentReferenceActive(publicId: string, activo: boolean): Observable<AdminAdjustmentReference> {
    return this.http
      .patch<ApiResponse<AdminAdjustmentReference>>(
        `${this.apiUrl}/adjustment-references/${encodeURIComponent(publicId)}/status`,
        { activo },
      )
      .pipe(map((response) => response.data));
  }

  inclusionParameters(): Observable<InclusionParameters> {
    return this.http
      .get<ApiResponse<InclusionParameters>>(`${this.apiUrl}/inclusion-parameters`)
      .pipe(map((response) => response.data));
  }

  updateInclusionParameters(payload: InclusionParametersRequest): Observable<InclusionParameters> {
    return this.http
      .put<ApiResponse<InclusionParameters>>(`${this.apiUrl}/inclusion-parameters`, payload)
      .pipe(map((response) => response.data));
  }
}
