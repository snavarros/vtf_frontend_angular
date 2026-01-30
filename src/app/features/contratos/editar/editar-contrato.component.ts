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
import { EntidadRegional } from '../../../core/models/entidad.model';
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
  entidadesRegionales = signal<EntidadRegional[]>([]);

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
      entidad_regional_id: ['', [Validators.required]],
      fecha_inicio: ['', [Validators.required]],
      fecha_termino: [''],
      hora_inicio: ['', [Validators.required]],
      hora_termino: ['', [Validators.required]],
      remuneracion_contractual: ['', [Validators.required, Validators.min(0)]],
      tipo_contrato: ['', [Validators.required]],
      cargo: ['', [Validators.required]],
      jornada_horas: ['', [Validators.required, Validators.min(0), Validators.max(44)]],
      activo: [true, [Validators.required]]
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
      next: (response) => this.establecimientos.set(response.data),
      error: (err) => console.error('Error al cargar establecimientos:', err)
    });

    // Cargar entidades regionales
    this.entidadService.getEntidadesRegionales().subscribe({
      next: (response) => this.entidadesRegionales.set(response.data),
      error: (err) => console.error('Error al cargar entidades regionales:', err)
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
      funcionario_id: contrato.funcionario.id,
      establecimiento_codigo: contrato.establecimiento.codigo,
      entidad_regional_id: contrato.entidad_regional.id,
      fecha_inicio: contrato.fecha_inicio,
      fecha_termino: contrato.fecha_termino || '',
      hora_inicio: contrato.hora_inicio,
      hora_termino: contrato.hora_termino,
      remuneracion_contractual: contrato.remuneracion_contractual,
      tipo_contrato: contrato.tipo_contrato,
      cargo: contrato.cargo,
      jornada_horas: contrato.jornada_horas,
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
      entidad_regional_id: formValue.entidad_regional_id,
      fecha_inicio: formValue.fecha_inicio,
      fecha_termino: formValue.fecha_termino || undefined,
      hora_inicio: formValue.hora_inicio,
      hora_termino: formValue.hora_termino,
      remuneracion_contractual: Number(formValue.remuneracion_contractual),
      tipo_contrato: formValue.tipo_contrato as TipoContrato,
      cargo: formValue.cargo,
      jornada_horas: Number(formValue.jornada_horas),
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
