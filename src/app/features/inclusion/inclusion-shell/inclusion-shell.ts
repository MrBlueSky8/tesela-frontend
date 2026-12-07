import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { CompanyContextService } from '../../../core/services/company-context-service';

/**
 * Modulo 3: cabecera con la empresa de trabajo y pestanias hacia los planes
 * por persona, por puesto y el asistente de creacion (S2, Hito 6).
 */
@Component({
  selector: 'app-inclusion-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './inclusion-shell.html',
  styleUrl: './inclusion-shell.scss',
})
export class InclusionShell {
  private readonly companyContext = inject(CompanyContextService);

  readonly company = this.companyContext.company;
}
