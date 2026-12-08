import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth-guard';
import { companyContextGuard } from './core/guards/company-context-guard';
import { CompanyScopeService } from './core/services/company-scope-service';
import { guestGuard } from './core/guards/guest-guard';
import {
  passwordChangePendingGuard,
  passwordChangeRequiredGuard,
} from './core/guards/password-change-guard';
import { ChangePassword } from './features/auth/change-password/change-password';
import { Auth } from './features/auth/auth';
import { PeoplePage } from './features/platform/people-page/people-page';
import { CatalogsPage } from './features/platform/catalogs/catalogs-page/catalogs-page';
import { ProfilePage } from './features/account/profile-page/profile-page';
import { PasswordReset } from './features/auth/password-reset/password-reset';
import { CompaniesPage } from './features/companies/companies-page/companies-page';
import { CompanyAdminShell } from './features/companies/company-admin/company-admin-shell';
import { CompanyCreate } from './features/companies/company-create/company-create';
import { CompanyProfile } from './features/companies/company-profile/company-profile';
import { CompanyUsersPage } from './features/companies/company-users/company-users-page';
import { MemberDetail } from './features/companies/company-users/member-detail/member-detail';
import { PositionDetail } from './features/organization/position-detail/position-detail';
import { PositionsPage } from './features/organization/positions-page/positions-page';
import { SiteDetail } from './features/sites/site-detail/site-detail';
import { SitesPage } from './features/sites/sites-page/sites-page';
import { Home } from './features/home/home';
import { ApplicantDetail } from './features/compatibility/applicant-detail/applicant-detail';
import { ApplicantCrosses } from './features/compatibility/applicant-crosses/applicant-crosses';
import { MethodologyReferencePage } from './features/compatibility/methodology-reference/methodology-reference';
import { ModuleOverview } from './features/compatibility/module-overview/module-overview';
import { ProfileCrosses } from './features/compatibility/profile-crosses/profile-crosses';
import { ApplicantEvaluation } from './features/compatibility/applicant-evaluation/applicant-evaluation';
import { ApplicantsPage } from './features/compatibility/applicants-page/applicants-page';
import { CompatibilityShell } from './features/compatibility/compatibility-shell/compatibility-shell';
import { CompatibilityReport } from './features/compatibility/compatibility-report/compatibility-report';
import { ModulePositionsPage } from './features/compatibility/positions-page/module-positions-page';
import { PositionCrosses } from './features/compatibility/position-crosses/position-crosses';
import { PositionEvaluation } from './features/compatibility/position-evaluation/position-evaluation';
import { MainLayout } from './layout/main-layout/main-layout';

export const routes: Routes = [
  {
    path: 'login',
    component: Auth,
    canActivate: [guestGuard],
  },
  {
    path: 'recuperar-contrasena',
    component: PasswordReset,
    canActivate: [guestGuard],
  },
  {
    // Fuera del layout: con la contrasena temporal no se navega por la app.sd
    path: 'change-password',
    component: ChangePassword,
    canActivate: [authGuard, passwordChangePendingGuard],
  },
  {
    path: '',
    component: MainLayout,
    canActivate: [authGuard, passwordChangeRequiredGuard],
    children: [
      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full',
      },
      {
        path: 'home',
        component: Home,
        data: { breadcrumb: 'Inicio', companyContextDisplay: 'multi' },
      },
      {
        path: 'companies',
        component: CompaniesPage,
        canActivate: [authGuard],
        data: { breadcrumb: 'Empresas', companyContextDisplay: 'hidden' },
      },
      {
        // Plana a proposito: un hijo de ruta vacia heredaria el breadcrumb del padre.
        path: 'companies/new',
        component: CompanyCreate,
        canActivate: [authGuard],
        data: {
          breadcrumb: 'Nueva empresa',
          roles: ['ADMIN_PLATAFORMA'],
          companyContextDisplay: 'hidden',
        },
      },
      {
        // Directorio de empresas y ficha de cada una. Administrar una empresa
        // no cambia la empresa de trabajo del usuario.
        path: 'plataforma/empresas',
        canActivate: [authGuard],
        data: {
          breadcrumb: 'Empresas',
          roles: ['ADMIN_PLATAFORMA'],
          companyContextDisplay: 'hidden',
        },
        children: [
          {
            path: '',
            component: CompaniesPage,
            data: { breadcrumb: '' },
          },
          {
            path: ':companyPublicId',
            component: CompanyAdminShell,
            // Instancia propia: aqui el alcance es la empresa de la ruta.
            providers: [CompanyScopeService],
            data: { breadcrumb: 'Ficha' },
            children: [
              { path: '', component: CompanyProfile, data: { breadcrumb: '' } },
              {
                path: 'usuarios',
                data: { breadcrumb: 'Usuarios' },
                children: [
                  { path: '', component: CompanyUsersPage, data: { breadcrumb: '' } },
                  {
                    path: ':membershipPublicId',
                    component: MemberDetail,
                    data: { breadcrumb: 'Detalle del usuario' },
                  },
                ],
              },
              {
                path: 'puestos',
                data: { breadcrumb: 'Puestos' },
                children: [
                  { path: '', component: PositionsPage, data: { breadcrumb: '' } },
                  {
                    path: ':positionPublicId',
                    component: PositionDetail,
                    data: { breadcrumb: 'Detalle del puesto' },
                  },
                ],
              },
              {
                path: 'sedes',
                data: { breadcrumb: 'Sedes' },
                children: [
                  { path: '', component: SitesPage, data: { breadcrumb: '' } },
                  {
                    path: ':sitePublicId',
                    component: SiteDetail,
                    data: { breadcrumb: 'Detalle de la sede' },
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        path: 'plataforma/catalogos',
        component: CatalogsPage,
        canActivate: [authGuard],
        data: {
          breadcrumb: 'Catálogos',
          roles: ['ADMIN_PLATAFORMA'],
        },
      },
      {
        path: 'plataforma/personas',
        component: PeoplePage,
        canActivate: [authGuard],
        data: {
          breadcrumb: 'Personas',
          roles: ['ADMIN_PLATAFORMA'],
        },
      },
      {
        path: 'profile',
        component: ProfilePage,
        canActivate: [authGuard],
        data: { breadcrumb: 'Mi perfil', companyContextDisplay: 'hidden' },
      },
      {
        // Gestion de la empresa seleccionada.
        path: 'empresa',
        data: { breadcrumb: 'Gestión', companyContextDisplay: 'workspace' },
        canActivateChild: [companyContextGuard],
        // El alcance de esta rama es la empresa seleccionada.
        providers: [CompanyScopeService],
        children: [
          {
            path: '',
            component: CompanyProfile,
            data: {
              breadcrumb: 'Mi empresa',
              privileges: ['ADMIN_GENERAL'],
            },
          },
          {
            // Sin componente: los hijos heredan breadcrumb y privilegios.
            path: 'usuarios',
            data: {
              breadcrumb: 'Usuarios',
              privileges: ['ADMIN_GENERAL'],
            },
            children: [
              {
                path: '',
                component: CompanyUsersPage,
                // Vacio para no repetir la miga heredada del padre.
                data: { breadcrumb: '' },
              },
              {
                path: ':membershipPublicId',
                component: MemberDetail,
                data: { breadcrumb: 'Detalle del usuario' },
              },
            ],
          },
          {
            // Sin componente: los hijos heredan breadcrumb y privilegios.
            path: 'puestos',
            data: {
              breadcrumb: 'Catálogo de puestos',
              privileges: ['ADMIN_GENERAL'],
            },
            children: [
              {
                path: '',
                component: PositionsPage,
                // Vacio para no repetir la miga heredada del padre.
                data: { breadcrumb: '' },
              },
              {
                path: ':positionPublicId',
                component: PositionDetail,
                data: { breadcrumb: 'Detalle del puesto' },
              },
            ],
          },
          {
            // Sin componente: los hijos heredan breadcrumb y privilegios.
            path: 'sedes',
            data: {
              breadcrumb: 'Sedes',
              privileges: ['ADMIN_GENERAL'],
            },
            children: [
              {
                path: '',
                component: SitesPage,
                // Vacio para no repetir la miga heredada del padre.
                data: { breadcrumb: '' },
              },
              {
                path: ':sitePublicId',
                component: SiteDetail,
                data: { breadcrumb: 'Detalle de la sede' },
              },
            ],
          },
        ],
      },
      {
        path: 'modulos',
        data: { breadcrumb: 'Módulos', companyContextDisplay: 'workspace' },
        canActivateChild: [companyContextGuard],
        children: [
          {
            path: 'compatibilidad',
            component: CompatibilityShell,
            data: { breadcrumb: 'Compatibilidad laboral', privileges: ['CRUCE_PERFILES'] },
            children: [
              { path: '', redirectTo: 'resumen', pathMatch: 'full' },
              { path: 'resumen', component: ModuleOverview, data: { breadcrumb: 'Resumen' } },
              {
                path: 'perfiles',
                data: { breadcrumb: 'Perfiles' },
                children: [
                  { path: '', component: ProfileCrosses, data: { breadcrumb: '' } },
                  {
                    path: ':profilePublicId',
                    component: ProfileCrosses,
                    data: { breadcrumb: 'Perfil' },
                  },
                ],
              },
              {
                path: 'metodologia',
                component: MethodologyReferencePage,
                data: { breadcrumb: 'Metodología' },
              },
              {
                // Informe en formato estándar (Hito 4): imprimible o guardable como PDF.
                path: 'cruces/:crossPublicId/informe',
                component: CompatibilityReport,
                data: { breadcrumb: 'Informe' },
              },
              {
                path: 'postulantes',
                data: { breadcrumb: 'Postulantes' },
                children: [
                  { path: '', component: ApplicantsPage, data: { breadcrumb: '' } },
                  // La ruta más específica va primero: ':applicantPublicId' consumiría
                  // el primer segmento y dejaría 'evaluacion' sin resolver.
                  {
                    path: ':applicantPublicId/evaluacion',
                    component: ApplicantEvaluation,
                    data: { breadcrumb: 'Evaluación' },
                  },
                  {
                    path: ':applicantPublicId/resultados',
                    component: ApplicantCrosses,
                    data: { breadcrumb: 'Resultados' },
                  },
                  {
                    path: ':applicantPublicId',
                    component: ApplicantDetail,
                    data: { breadcrumb: 'Postulante' },
                  },
                ],
              },
              {
                path: 'puestos',
                data: { breadcrumb: 'Puestos' },
                children: [
                  { path: '', component: ModulePositionsPage, data: { breadcrumb: '' } },
                  // Las rutas específicas van antes de la genérica del puesto.
                  {
                    path: ':positionPublicId/evaluacion',
                    component: PositionEvaluation,
                    data: { breadcrumb: 'Evaluación' },
                  },
                  {
                    path: ':positionPublicId/resultados',
                    component: PositionCrosses,
                    data: { breadcrumb: 'Resultados' },
                  },
                ],
              },
            ],
          },
          {
            // Modulo 2 (Hito 5). Carga diferida; las rutas hijas tienen varios tramos.
            path: 'accesibilidad',
            data: { breadcrumb: 'Accesibilidad', privileges: ['PLANES_ACCESIBILIDAD'] },
            children: [
              {
                path: '',
                loadComponent: () =>
                  import('./features/accessibility/accessibility-home/accessibility-home').then(
                    (m) => m.AccessibilityHome,
                  ),
                data: { breadcrumb: '' },
              },
              {
                path: 'resumen',
                loadComponent: () =>
                  import('./features/accessibility/accessibility-summary/accessibility-summary').then(
                    (m) => m.AccessibilitySummaryPage,
                  ),
                data: { breadcrumb: 'Resumen' },
              },
              {
                path: 'sedes/:sitePublicId/espacios/nuevo',
                loadComponent: () =>
                  import('./features/accessibility/space-wizard/space-wizard').then((m) => m.SpaceWizard),
                data: { breadcrumb: 'Nuevo espacio' },
              },
              {
                path: 'sedes/:sitePublicId/espacios/:spacePublicId/evaluacion/:evaluationPublicId/hallazgos',
                loadComponent: () =>
                  import('./features/accessibility/space-findings/space-findings').then((m) => m.SpaceFindingsPage),
                data: { breadcrumb: 'Hallazgos' },
              },
              {
                path: 'sedes/:sitePublicId/espacios/:spacePublicId/evaluacion/:evaluationPublicId',
                loadComponent: () =>
                  import('./features/accessibility/space-checklist/space-checklist').then((m) => m.SpaceChecklistPage),
                data: { breadcrumb: 'Evaluación' },
              },
              {
                path: 'sedes/:sitePublicId/espacios/:spacePublicId/elementos',
                loadComponent: () =>
                  import('./features/accessibility/space-elements/space-elements').then((m) => m.SpaceElementsPage),
                data: { breadcrumb: 'Elementos' },
              },
              {
                path: 'sedes/:sitePublicId/espacios/:spacePublicId',
                loadComponent: () =>
                  import('./features/accessibility/space-detail/space-detail').then((m) => m.SpaceDetailPage),
                data: { breadcrumb: 'Espacio' },
              },
            ],
          },
          {
            // Modulo 3 (Hito 6). Carga diferida para no engordar el bundle inicial.
            path: 'inclusion',
            loadComponent: () =>
              import('./features/inclusion/inclusion-shell/inclusion-shell').then((m) => m.InclusionShell),
            data: { breadcrumb: 'Inclusión', privileges: ['AJUSTES_RAZONABLES'] },
            children: [
              { path: '', redirectTo: 'personas', pathMatch: 'full' },
              {
                path: 'personas',
                loadComponent: () => import('./features/inclusion/plans-page/plans-page').then((m) => m.PlansPage),
                data: { breadcrumb: 'Planes por persona', modo: 'PERSONA' },
              },
              {
                path: 'puestos',
                loadComponent: () => import('./features/inclusion/plans-page/plans-page').then((m) => m.PlansPage),
                data: { breadcrumb: 'Planes por puesto', modo: 'PUESTO' },
              },
              {
                path: 'nuevo',
                loadComponent: () => import('./features/inclusion/plan-wizard/plan-wizard').then((m) => m.PlanWizard),
                data: { breadcrumb: 'Nuevo plan' },
              },
              {
                // Informe imprimible (S5): la ruta mas especifica va primero.
                path: 'planes/:planPublicId/informe',
                loadComponent: () =>
                  import('./features/inclusion/plan-report/plan-report').then((m) => m.PlanReport),
                data: { breadcrumb: 'Informe' },
              },
              {
                path: 'planes/:planPublicId',
                loadComponent: () =>
                  import('./features/inclusion/plan-detail/plan-detail').then((m) => m.PlanDetailPage),
                data: { breadcrumb: 'Plan' },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
