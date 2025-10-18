import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ContratoService } from '../../../core/services/contrato.service';
import { FuncionarioService } from '../../../core/services/funcionario.service';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { EntidadService } from '../../../core/services/entidad.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Funcionario } from '../../../core/models/funcionario.model';
import { Establecimiento } from '../../../core/models/establecimiento.model';
import { Entidad } from '../../../core/models/entidad.model';
import { TipoContrato } from '../../../core/models/contrato.model';

@Component({
  selector: 'app-crear-contrato',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './crear-contrato.component.html'
})
export class CrearContratoComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly contratoService = inject(ContratoService);
  private readonly funcionarioService = inject(FuncionarioService);
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly entidadService = inject(EntidadService);

  formulario!: FormGroup;
  loading = signal(false);
  error = signal('');

  funcionarios = signal<Funcionario[]>([]);
  establecimientos = signal<Establecimiento[]>([]);
  entidades = signal<Entidad[]>([]);

  tiposContrato: TipoContrato[] = ['Indefinido', 'Plazo Fijo', 'Honorarios', 'Reemplazo'];

  ngOnInit(): void {
    this.inicializarFormulario();
    this.cargarDatos();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      funcionario_id: ['', [Validators.required]],
      establecimiento_codigo: ['', [Validators.required]],
      entidad_id: ['', [Validators.required]],
      fecha_inicio: ['', [Validators.required]],
      fecha_termino: [''],
      sueldo_bruto: ['', [Validators.required, Validators.min(0)]],
      tipo_contrato: ['', [Validators.required]],
      cargo: ['', [Validators.required, Validators.maxLength(100)]],
      horas_semanales: ['', [Validators.required, Validators.min(1), Validators.max(168)]],
      activo: [true]
    });
  }

  private cargarDatos(): void {
    this.funcionarioService.getFuncionarios().subscribe({
      next: (data) => this.funcionarios.set(data),
      error: (err) => console.error('Error al cargar funcionarios:', err)
    });

    this.establecimientoService.getEstablecimientos().subscribe({
      next: (data) => this.establecimientos.set(data),
      error: (err) => console.error('Error al cargar establecimientos:', err)
    });

    this.entidadService.getEntidades().subscribe({
      next: (data) => this.entidades.set(data),
      error: (err) => console.error('Error al cargar entidades:', err)
    });
  }

  onSubmit(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.error.set('Por favor, completa todos los campos requeridos correctamente');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    const formValue = this.formulario.getRawValue();

    const data = {
      funcionario_id: formValue.funcionario_id,
      establecimiento_codigo: formValue.establecimiento_codigo,
      entidad_id: Number(formValue.entidad_id),
      fecha_inicio: formValue.fecha_inicio,
      fecha_termino: formValue.fecha_termino || undefined,
      sueldo_bruto: Number(formValue.sueldo_bruto),
      tipo_contrato: formValue.tipo_contrato as TipoContrato,
      cargo: formValue.cargo,
      horas_semanales: Number(formValue.horas_semanales),
      activo: formValue.activo
    };

    this.contratoService.crearContrato(data).subscribe({
      next: () => {
        this.router.navigate(['/contratos']);
      },
      error: (err) => {
        this.error.set('Error al crear el contrato. Por favor, intenta nuevamente.');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/contratos']);
  }
}
