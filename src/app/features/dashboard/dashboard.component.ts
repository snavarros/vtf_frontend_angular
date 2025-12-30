import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { EntidadService } from '../../core/services/entidad.service';
import { EstablecimientoService } from '../../core/services/establecimiento.service';
import { ConvenioService } from '../../core/services/convenio.service';
import { NavbarComponent } from '../../core/components/navbar/navbar.component';
import { FuncionarioService } from '../../core/services/funcionario.service';
import { ContratoService } from '../../core/services/contrato.service';
import { FormacionInicialService } from '../../core/services/formacion-inicial.service';
import { DatosLaboralesService } from '../../core/services/datos-laborales.service';
import { ReconocimientoOficialService } from '../../core/services/reconocimiento-oficial.service';
import { EstadoTransitorioEstablecimientoService } from '../../core/services/estado-transitorio-establecimiento.service';
import { EstablecimientoAutocomplete } from '../../core/models/establecimiento-autocomplete.model';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly entidadService = inject(EntidadService);
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly convenioService = inject(ConvenioService);
  private readonly funcionarioService = inject(FuncionarioService);
  private readonly contratoService = inject(ContratoService);
  private readonly formacionInicialService = inject(FormacionInicialService);
  private readonly datosLaboralesService = inject(DatosLaboralesService);
  private readonly reconocimientoOficialService = inject(ReconocimientoOficialService);
  private readonly estadoTransitorioService = inject(EstadoTransitorioEstablecimientoService);
  private readonly router = inject(Router);

  currentUser = this.authService.currentUser;
  loading = signal(true);

  // Totales
  totalEntidades = signal<number>(0);
  totalEntidadesRegionales = signal<number>(0);
  totalEstablecimientos = signal<number>(0);
  totalConvenios = signal<number>(0);
  totalFuncionarios = signal<number>(0);
  totalContratos = signal<number>(0);
  totalFormacionInicial = signal<number>(0);
  totalDatosLaborales = signal<number>(0);
  totalReconocimientos = signal<number>(0);
  totalEstadosTransitorios = signal<number>(0);

  // Autocomplete para búsqueda de establecimientos
  searchTerm = signal('');
  searchResults = signal<EstablecimientoAutocomplete[]>([]);
  showAutocomplete = signal(false);
  searchLoading = signal(false);
  private searchSubject = new Subject<string>();

  ngOnInit(): void {
    // Forzar la carga del perfil si no está disponible
    if (!this.currentUser()) {
      this.authService.loadUserProfile().subscribe({
        next: () => {
          this.loading.set(false);
          this.cargarDatos();
        },
        error: () => this.loading.set(false)
      });
    } else {
      this.loading.set(false);
      this.cargarDatos();
    }
    this.setupAutocomplete();
  }

  private cargarDatos(): void {
    const user = this.currentUser();
    if (!user) return;

    // Cargar establecimientos si tiene permisos (usar permisos en singular)
    if (this.authService.hasAnyPermission(['establecimiento:leer', 'establecimiento:gestionar'])) {
      this.establecimientoService.getEstablecimientos().subscribe({
        next: (establecimientos) => this.totalEstablecimientos.set(establecimientos.length),
        error: () => this.totalEstablecimientos.set(0)
      });
    }

    // Cargar entidades si tiene permisos (usar permisos en singular)
    if (this.authService.hasAnyPermission(['entidad:leer', 'entidad:gestionar'])) {
      this.entidadService.getEntidades().subscribe({
        next: (entidades) => this.totalEntidades.set(entidades.length),
        error: () => this.totalEntidades.set(0)
      });
    }

    // Cargar entidades_regionales si tiene permisos (usar permisos en singular)
    if (this.authService.hasAnyPermission(['entidad:leer', 'entidad:gestionar'])) {
      this.entidadService.getEntidadesRegionales().subscribe({
        next: (entidades) => this.totalEntidadesRegionales.set(entidades.length),
        error: () => this.totalEntidadesRegionales.set(0)
      });
    }

    // Cargar convenios si tiene permisos
    if (this.authService.hasAnyPermission(['convenio:leer', 'convenio:gestionar'])) {
      this.convenioService.getConvenios().subscribe({
        next: (convenios) => this.totalConvenios.set(convenios.length),
        error: () => this.totalConvenios.set(0)
      });
    }

    // Cargar funcionarios si tiene permisos
    if (this.authService.hasAnyPermission(['funcionario:leer', 'funcionario:gestionar'])) {
      this.funcionarioService.getFuncionarios().subscribe({
        next: (funcionarios) => this.totalFuncionarios.set(funcionarios.length),
        error: () => this.totalFuncionarios.set(0)
      });
    }

    // Cargar contratos si tiene permisos
    if (this.authService.hasAnyPermission(['contrato:leer', 'contrato:gestionar'])) {
      this.contratoService.getContratos().subscribe({
        next: (contratos) => this.totalContratos.set(contratos.length),
        error: () => this.totalContratos.set(0)
      });
    }

    // Cargar formación inicial si tiene permisos
    if (this.authService.hasAnyPermission(['formacion_inicial:leer', 'formacion_inicial:gestionar'])) {
      this.formacionInicialService.getFormacionInicial().subscribe({
        next: (formaciones) => this.totalFormacionInicial.set(formaciones.length),
        error: () => this.totalFormacionInicial.set(0)
      });
    }

    // Cargar datos laborales si tiene permisos
    if (this.authService.hasAnyPermission(['datos_laborales:leer', 'datos_laborales:gestionar'])) {
      this.datosLaboralesService.getDatosLaborales().subscribe({
        next: (datos) => this.totalDatosLaborales.set(datos.length),
        error: () => this.totalDatosLaborales.set(0)
      });
    }

    // Cargar reconocimientos oficiales si tiene permisos
    if (this.authService.hasAnyPermission(['reconocimiento_oficial:leer', 'reconocimiento_oficial:gestionar'])) {
      this.reconocimientoOficialService.getReconocimientos().subscribe({
        next: (reconocimientos) => this.totalReconocimientos.set(reconocimientos.length),
        error: () => this.totalReconocimientos.set(0)
      });
    }

    // Cargar estados transitorios si tiene permisos
    if (this.authService.hasAnyPermission(['estado_transitorio:leer', 'estado_transitorio:gestionar'])) {
      this.estadoTransitorioService.listarEstadosTransitorios().subscribe({
        next: (estados) => this.totalEstadosTransitorios.set(estados.length),
        error: () => this.totalEstadosTransitorios.set(0)
      });
    }
  }

  logout(): void {
    this.authService.logout();
  }

  private setupAutocomplete(): void {
    this.searchSubject.pipe(
      debounceTime(700),
      distinctUntilChanged(),
      switchMap(term => {
        if (term.trim().length < 2) {
          this.searchResults.set([]);
          this.showAutocomplete.set(false);
          return [];
        }
        this.searchLoading.set(true);
        return this.establecimientoService.buscarEstablecimientos(term, 10);
      })
    ).subscribe({
      next: (results) => {
        this.searchResults.set(results);
        this.showAutocomplete.set(true);
        this.searchLoading.set(false);
      },
      error: (err) => {
        console.error('Error en búsqueda:', err);
        this.searchLoading.set(false);
        this.searchResults.set([]);
        this.showAutocomplete.set(false);
      }
    });
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm.set(value);
    this.searchSubject.next(value);
  }

  selectEstablecimiento(establecimiento: EstablecimientoAutocomplete): void {
    this.router.navigate(['/establecimientos', establecimiento.codigo]);
    this.searchTerm.set('');
    this.showAutocomplete.set(false);
    this.searchResults.set([]);
  }

  clearSearch(): void {
    this.searchTerm.set('');
    this.searchResults.set([]);
    this.showAutocomplete.set(false);
  }

  onSearchBlur(): void {
    // Delay to allow click on autocomplete item
    setTimeout(() => {
      this.showAutocomplete.set(false);
    }, 200);
  }
}
