import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { ContratoService } from '../../../core/services/contrato.service';
import { FuncionarioService } from '../../../core/services/funcionario.service';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { EntidadService } from '../../../core/services/entidad.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Funcionario } from '../../../core/models/funcionario.model';
import { Establecimiento } from '../../../core/models/establecimiento.model';
import { Entidad } from '../../../core/models/entidad.model';
import { TipoContrato, Contrato } from '../../../core/models/contrato.model';

@Component({
  selector: 'app-editar-contrato',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, NavbarComponent],
  templateUrl: './editar-contrato.component.html'
})
export class EditarContratoComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly contratoService = inject(ContratoService);
  private readonly funcionarioService = inject(FuncionarioService);
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly entidadService = inject(EntidadService);

  formulario!: FormGroup;
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  contratoId = '';

  funcionarios = signal<Funcionario[]>([]);
  establecimientos = signal<Establecimiento[]>([]);
  entidades = signal<Entidad[]>([]);

  tiposContrato: TipoContrato[] = ['Indefinido', 'Plazo Fijo', 'Honorarios', 'Reemplazo'];

  ngOnInit(): void {
    this.contratoId = this.route.snapshot.paramMap.get('id') || '';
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
    // Cargar funcionarios
    this.funcionarioService.getFuncionarios().subscribe({
      next: (data) => this.funcionarios.set(data),
      error: (err) => console.error('Error al cargar funcionarios:', err)
    });

    // Cargar establecimientos
    this.establecimientoService.getEstablecimientos().subscribe({
      next: (data) => this.establecimientos.set(data),
      error: (err) => console.error('Error al cargar establecimientos:', err)
    });

    // Cargar entidades
    this.entidadService.getEntidades().subscribe({
      next: (data) => this.entidades.set(data),
      error: (err) => console.error('Error al cargar entidades:', err)
    });

    // Cargar contrato
    this.contratoService.getContrato(this.contratoId).subscribe({
      next: (contrato) => {
        this.cargarFormulario(contrato);
      },
      error: (err) => {
        this.error.set('Error al cargar el contrato');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  private cargarFormulario(contrato: Contrato): void {
    this.formulario.patchValue({
      funcionario_id: contrato.funcionario_id,
      establecimiento_codigo: contrato.establecimiento_codigo,
      entidad_id: contrato.entidad_id,
      fecha_inicio: contrato.fecha_inicio,
      fecha_termino: contrato.fecha_termino || '',
      sueldo_bruto: contrato.sueldo_bruto,
      tipo_contrato: contrato.tipo_contrato,
      cargo: contrato.cargo,
      horas_semanales: contrato.horas_semanales,
      activo: contrato.activo
    });

    this.loading.set(false);
  }

  onSubmit(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.error.set('Por favor, completa todos los campos requeridos correctamente');
      return;
    }

    this.saving.set(true);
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

    this.contratoService.actualizarContrato(this.contratoId, data).subscribe({
      next: () => {
        this.router.navigate(['/contratos']);
      },
      error: (err) => {
        this.error.set('Error al actualizar el contrato. Por favor, intenta nuevamente.');
        this.saving.set(false);
        console.error('Error:', err);
      }
    });
  }
}
