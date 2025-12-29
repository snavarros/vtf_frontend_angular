import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatosLaboralesService } from '../../../core/services/datos-laborales.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { DatosLaborales } from '../../../core/models/datos-laborales.model';

@Component({
  selector: 'app-editar-datos-laborales',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './editar-datos-laborales.component.html',
  styleUrl: './editar-datos-laborales.component.css'
})
export class EditarDatosLaboralesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly datosLaboralesService = inject(DatosLaboralesService);

  formulario!: FormGroup;
  loading = signal(false);
  loadingData = signal(true);
  error = signal('');
  datosId = signal<string>('');
  datos = signal<DatosLaborales | null>(null);

  // Total de horas calculado
  totalHoras = signal(0);

  ngOnInit(): void {
    this.inicializarFormulario();

    // Obtener ID desde la ruta
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.datosId.set(id);
        this.cargarDatos(id);
      }
    });

    this.setupHorasCalculation();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      funcion_principal: ['', [Validators.required, Validators.maxLength(200)]],
      horas_directivas: [0, [Validators.required, Validators.min(0)]],
      horas_tecnico_pedagogicas: [0, [Validators.required, Validators.min(0)]],
      horas_aula: [0, [Validators.required, Validators.min(0)]],
      remuneracion_promedio_ultimos_12_meses: [0, [Validators.required, Validators.min(0)]],
      acreditacion_brp: ['', [Validators.required, Validators.maxLength(200)]]
    });
  }

  private setupHorasCalculation(): void {
    // Recalcular total de horas cuando cambie cualquier campo de horas
    this.formulario.get('horas_directivas')?.valueChanges.subscribe(() => this.calcularTotalHoras());
    this.formulario.get('horas_tecnico_pedagogicas')?.valueChanges.subscribe(() => this.calcularTotalHoras());
    this.formulario.get('horas_aula')?.valueChanges.subscribe(() => this.calcularTotalHoras());
  }

  private calcularTotalHoras(): void {
    const directivas = Number(this.formulario.get('horas_directivas')?.value || 0);
    const tecnicoPedagogicas = Number(this.formulario.get('horas_tecnico_pedagogicas')?.value || 0);
    const aula = Number(this.formulario.get('horas_aula')?.value || 0);

    const total = directivas + tecnicoPedagogicas + aula;
    this.totalHoras.set(total);
  }

  private cargarDatos(id: string): void {
    this.loadingData.set(true);
    this.error.set('');

    this.datosLaboralesService.getDatosLaboralesPorId(id).subscribe({
      next: (data) => {
        this.datos.set(data);
        this.formulario.patchValue({
          funcion_principal: data.funcion_principal,
          horas_directivas: data.horas_directivas,
          horas_tecnico_pedagogicas: data.horas_tecnico_pedagogicas,
          horas_aula: data.horas_aula,
          remuneracion_promedio_ultimos_12_meses: data.remuneracion_promedio_ultimos_12_meses,
          acreditacion_brp: data.acreditacion_brp
        });
        this.calcularTotalHoras();
        this.loadingData.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los datos laborales');
        this.loadingData.set(false);
        console.error('Error:', err);
      }
    });
  }

  onSubmit(): void {
    // Validar total de horas
    if (this.totalHoras() > 44) {
      this.error.set('El total de horas no puede superar las 44 horas semanales');
      return;
    }

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.error.set('Por favor, completa todos los campos requeridos correctamente');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    const formValue = this.formulario.value;

    const data = {
      funcion_principal: formValue.funcion_principal,
      horas_directivas: Number(formValue.horas_directivas),
      horas_tecnico_pedagogicas: Number(formValue.horas_tecnico_pedagogicas),
      horas_aula: Number(formValue.horas_aula),
      remuneracion_promedio_ultimos_12_meses: Number(formValue.remuneracion_promedio_ultimos_12_meses),
      acreditacion_brp: formValue.acreditacion_brp
    };

    this.datosLaboralesService.actualizarDatosLaborales(this.datosId(), data).subscribe({
      next: () => {
        this.router.navigate(['/datos-laborales/detalle', this.datosId()]);
      },
      error: (err) => {
        this.error.set('Error al actualizar los datos laborales. Por favor, intenta nuevamente.');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/datos-laborales/detalle', this.datosId()]);
  }

  getColorTotalHoras(): string {
    const total = this.totalHoras();
    if (total > 44) return 'text-red-600';
    if (total === 44) return 'text-green-600';
    if (total > 40) return 'text-yellow-600';
    return 'text-gray-900';
  }
}
