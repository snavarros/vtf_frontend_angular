# Integración de Reportes en Frontend Angular

## ✅ IMPLEMENTACIÓN COMPLETADA

La integración de reportes se encuentra en:
**`src/app/features/reportes/`**

### Ventajas de la Implementación Actual:
- ✅ Sección dedicada en el dashboard
- ✅ Cards descriptivas para cada tipo de reporte
- ✅ Modal interactivo para configurar parámetros
- ✅ Soporte para PDF y Excel
- ✅ Control de permisos por usuario
- ✅ Descarga automática del archivo generado



## 📁 Estructura de Archivos

```
src/app/
├── core/
│   ├── models/
│   │   └── reporte.model.ts          ✅ CREADO
│   └── services/
│       └── reporte.service.ts        ✅ CREADO
│
└── features/
    ├── dashboard/
    │   └── dashboard.component.html  ✅ MODIFICADO (agregada card de reportes)
    └── reportes/                     ✅ NUEVO
        ├── reportes.component.ts
        └── reportes.component.html
```

## 📄 Archivos Implementados

### 1. Modelo: `src/app/core/models/reporte.model.ts`

```typescript
export interface SolicitudReporteEntidadesRegionalesRequest {
  periodo: string; // Formato: 'YYYY-MM' ej: '2025-01'
  programa_id?: string; // UUID opcional
  formato: 'Pdf' | 'Xlsx';
}

export interface SolicitudReporteResponse {
  job_id: string;
  mensaje: string;
  estado: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
}

export interface EstadoReporteJob {
  job_id: string;
  tipo: string;
  periodo: string;
  estado: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  formato?: string;
  archivo_path: string | null;
  archivo_url: string | null;
  error_mensaje: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export type EstadoReporte = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
export type FormatoReporte = 'Pdf' | 'Xlsx';
```

### 2. Servicio: `src/app/core/services/reporte.service.ts`

**Endpoints implementados:**

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/reportes/entidades-regionales` | Solicita generación de reporte |
| GET | `/api/reportes/jobs/{job_id}` | Consulta estado del job |
| GET | `/api/reportes/jobs/{job_id}/download` | Descarga el archivo generado |

**Funciones principales:**
- `solicitarReporteEntidadesRegionales()` - Crea job de reporte
- `consultarEstadoJob()` - Consulta estado del job
- `generarYEsperarReporte()` - Espera con polling hasta completar
- `descargarReporte()` - Descarga el archivo usando endpoint de descarga
- `obtenerPeriodoActual()` - Helper para obtener período actual (YYYY-MM)
- `formatearPeriodo()` - Helper para formatear período legible

### 3. Componente de Reportes: `src/app/features/reportes/reportes.component.ts`

**Características:**
- ✅ Card descriptiva del reporte de entidades regionales
- ✅ Modal interactivo para configurar parámetros
- ✅ Selector de formato (PDF o Excel)
- ✅ Campo opcional para programa_id
- ✅ Selector de período con preview
- ✅ Indicadores de progreso durante generación
- ✅ Control de permisos basado en usuario

**Parámetros del reporte:**
- **Período** (requerido): Mes y año en formato YYYY-MM
- **Programa ID** (opcional): UUID del programa específico
- **Formato** (requerido): PDF o Excel (XLSX)

### 4. Ruta configurada en `app.routes.ts`

```typescript
{
  path: 'reportes',
  loadComponent: () =>
    import('./features/reportes/reportes.component').then(m => m.ReportesComponent),
  canActivate: [authGuard]
}
```

### 5. Dashboard modificado

Se agregó una sección de "Reportes del Sistema" al final del dashboard con:
- Card destacada con gradiente indigo-purple
- Enlace directo a `/reportes`
- Información sobre formatos disponibles

## 🔄 Flujo Completo de Generación de Reportes

1. **Usuario accede** desde el dashboard a `/reportes`
2. **Selecciona** el reporte de "Entidades Regionales"
3. **Configura parámetros** en el modal:
   - Período (YYYY-MM)
   - Programa ID (opcional)
   - Formato (PDF o Excel)
4. **Click en "Generar PDF/Excel"**
5. **Frontend** hace POST a `/api/reportes/entidades-regionales`
6. **Backend** crea job en DB con estado PENDING y retorna 202 Accepted con job_id
7. **Backend** publica mensaje a Kafka para procesamiento asíncrono
8. **Frontend** inicia polling cada 1 segundo a `/api/reportes/jobs/{job_id}`
9. **Worker** consume mensaje de Kafka, genera archivo, y actualiza job a COMPLETED
10. **Frontend** detecta estado COMPLETED y automáticamente descarga desde `/api/reportes/jobs/{job_id}/download`

## 📊 Tipos de Reportes Disponibles

### 1. Reporte de Entidades Regionales ✅ DISPONIBLE

**Descripción**: Genera un reporte completo con todas las entidades regionales y sus establecimientos asociados. Incluye información detallada de convenios, funcionarios y datos operacionales del período seleccionado.

**Parámetros:**
- `periodo` (requerido): Formato YYYY-MM
- `programa_id` (opcional): UUID del programa
- `formato` (requerido): 'Pdf' o 'Xlsx'

**Permisos requeridos**: `entidad:leer` o `entidad:gestionar`

**Endpoint**: `POST /api/reportes/entidades-regionales`

### Futuros reportes (no implementados aún)

Los siguientes tipos de reportes pueden agregarse en el futuro siguiendo el mismo patrón:
- Reporte de Establecimiento
- Reporte de Convenio
- Reporte de Funcionario
- Reporte Regional
- Reporte Financiero

## 🎨 Diseño y UX

**Tecnologías:**
- Tailwind CSS para estilos
- Angular Signals para reactividad
- FormsModule para formularios

**Características de diseño:**
- Cards con hover effects
- Modal con overlay
- Indicadores de carga (spinners)
- Estados de botones (disabled mientras genera)
- Colores consistentes con el resto de la aplicación
- Responsive (mobile, tablet, desktop)

### Ejemplo de componente modificado: `detalle-entidad.component.ts` (OPCIONAL)

```typescript
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { EntidadService } from '../../../core/services/entidad.service';
import { ReporteService } from '../../../core/services/reporte.service';
import { Entidad } from '../../../core/models/entidad.model';

@Component({
  selector: 'app-detalle-entidad',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './detalle-entidad.component.html'
})
export class DetalleEntidadComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private entidadService = inject(EntidadService);
  private reporteService = inject(ReporteService);

  entidad: Entidad | null = null;
  cargando = false;
  generandoReporte = false;
  periodoReporte = this.obtenerPeriodoActual(); // 'YYYY-MM'

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.cargarEntidad(id);
    }
  }

  cargarEntidad(id: string): void {
    this.cargando = true;
    this.entidadService.getEntidad(id).subscribe({
      next: (entidad) => {
        this.entidad = entidad;
        this.cargando = false;
      },
      error: (error) => {
        console.error('Error cargando entidad:', error);
        this.cargando = false;
      }
    });
  }

  /**
   * Genera y descarga el reporte PDF de la entidad
   */
  generarReportePDF(): void {
    if (!this.entidad) return;

    this.generandoReporte = true;

    this.reporteService.generarYEsperarReporte({
      entidad_id: this.entidad.id,
      periodo: this.periodoReporte
    }).subscribe({
      next: (pdfUrl) => {
        console.log('PDF listo:', pdfUrl);

        // Descargar PDF
        const nombreArchivo = `reporte_${this.entidad!.nombre}_${this.periodoReporte}.pdf`;
        this.reporteService.descargarPDF(pdfUrl, nombreArchivo);

        this.generandoReporte = false;

        // Opcional: Mostrar mensaje de éxito
        alert('¡Reporte generado exitosamente!');
      },
      error: (error) => {
        console.error('Error generando reporte:', error);
        this.generandoReporte = false;

        // Mostrar mensaje de error al usuario
        alert(`Error: ${error.message || 'No se pudo generar el reporte'}`);
      }
    });
  }

  /**
   * Obtiene el período actual en formato YYYY-MM
   */
  private obtenerPeriodoActual(): string {
    const fecha = new Date();
    const año = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    return `${año}-${mes}`;
  }
}
```

### 4. Template: Modificar `detalle-entidad.component.html`

Agregar este botón en la sección de acciones (por ejemplo, al lado del botón "Editar"):

```html
<!-- En la sección de acciones de la entidad -->
<div class="card-header d-flex justify-content-between align-items-center">
  <h5 class="mb-0">
    <i class="bi bi-building me-2"></i>
    Detalle de Entidad
  </h5>

  <div class="btn-group" role="group">
    <!-- Botón existente de editar -->
    <button class="btn btn-primary" routerLink="editar">
      <i class="bi bi-pencil me-1"></i>
      Editar
    </button>

    <!-- NUEVO: Botón de generar reporte -->
    <div class="btn-group" role="group">
      <button
        type="button"
        class="btn btn-success dropdown-toggle"
        data-bs-toggle="dropdown"
        [disabled]="generandoReporte || !entidad"
      >
        <i class="bi bi-file-pdf me-1"></i>
        {{ generandoReporte ? 'Generando...' : 'Descargar Reporte' }}
      </button>

      <ul class="dropdown-menu">
        <li class="px-3 py-2">
          <label class="form-label mb-1">Período:</label>
          <input
            type="month"
            class="form-control form-control-sm"
            [(ngModel)]="periodoReporte"
            [disabled]="generandoReporte"
          >
        </li>
        <li><hr class="dropdown-divider"></li>
        <li>
          <button
            class="dropdown-item"
            (click)="generarReportePDF()"
            [disabled]="generandoReporte"
          >
            <i class="bi bi-download me-2"></i>
            Generar Reporte PDF
          </button>
        </li>
      </ul>
    </div>
  </div>
</div>

<!-- Spinner de carga (opcional) -->
<div *ngIf="generandoReporte" class="alert alert-info mt-3" role="alert">
  <div class="d-flex align-items-center">
    <div class="spinner-border spinner-border-sm me-2" role="status">
      <span class="visually-hidden">Generando...</span>
    </div>
    <div>
      Generando reporte PDF... Esto puede tomar unos segundos.
    </div>
  </div>
</div>
```

### Alternativa Minimalista (Botón Simple):

```html
<!-- Botón simple sin dropdown -->
<button
  class="btn btn-success"
  (click)="generarReportePDF()"
  [disabled]="generandoReporte || !entidad"
>
  <i class="bi bi-file-pdf me-1"></i>
  <span *ngIf="!generandoReporte">Descargar Reporte PDF</span>
  <span *ngIf="generandoReporte">
    <span class="spinner-border spinner-border-sm me-1"></span>
    Generando...
  </span>
</button>
```

## 🎨 Estilos Opcionales

En `detalle-entidad.component.scss` (si usas estilos componente):

```scss
.btn-generar-reporte {
  &:disabled {
    cursor: not-wait;
  }
}

.reporte-periodo-input {
  min-width: 150px;
}
```

## 📱 Alternativa: Modal para Seleccionar Opciones

Si quieres un modal más elaborado:

```typescript
// En el componente
abrirModalReporte(): void {
  // Usar un modal de Bootstrap o Angular Material
  // Permitir seleccionar:
  // - Período (mes/año)
  // - Tipo de reporte (si hay múltiples)
  // - Filtros adicionales
}
```


## ⏰ Gestión de Archivos

### Auto-eliminación (Recomendado)

Los PDFs se eliminan automáticamente después de 7 días mediante un worker de limpieza que corre diariamente.

**Configuración sugerida**:
- **Retención**: 7 días
- **Almacenamiento**: MinIO (local) o Azure Blob Storage (producción)
- **Cleanup**: Cron job diario en el worker

### Notificación al Usuario

Opcional: Agregar mensaje en la UI:
```html
<small class="text-muted">
  <i class="bi bi-info-circle me-1"></i>
  El reporte estará disponible por 7 días
</small>
```

## 🧪 Testing

```typescript
// reporte.service.spec.ts
import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ReporteService } from './reporte.service';

describe('ReporteService', () => {
  let service: ReporteService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(ReporteService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
```

## 📝 Notas de Implementación

1. **Timeout**: El polling tiene un timeout de 60 segundos por defecto (60 intentos × 1 segundo)

2. **UX**: Se muestra spinner y mensaje de progreso mientras se genera el reporte

3. **Error Handling**: Los errores se capturan y muestran al usuario con mensajes descriptivos

4. **Descarga**: El archivo se descarga automáticamente usando el endpoint `/jobs/{job_id}/download`

5. **Formatos**: Soporta tanto PDF como Excel, el usuario elige el formato deseado

6. **Permisos**: Solo usuarios con permisos `entidad:leer` o `entidad:gestionar` pueden generar reportes

## 🚀 Próximos Pasos Sugeridos

1. **Backend**:
   - Implementar más tipos de reportes (establecimientos, convenios, etc.)
   - Agregar autenticación para endpoint de descarga
   - Implementar worker de limpieza de archivos antiguos

2. **Frontend**:
   - Agregar historial de reportes generados
   - Implementar búsqueda/autocomplete para programa_id
   - Agregar preview del PDF antes de descargar
   - Agregar tests unitarios para componentes y servicios
   - Implementar filtros avanzados

3. **UX**:
   - Notificaciones toast en lugar de alerts
   - Barra de progreso más detallada
   - Opción de enviar reporte por email

## 📚 Referencias

- **Código Backend**: `/home/snavarro/dev/rust/vtf_workspace/vtf_backend/src/reportes/`
- **Código Frontend**: `/home/snavarro/dev/angular/vtf-angular/src/app/features/reportes/`
- **Rutas**: `/home/snavarro/dev/angular/vtf-angular/src/app/app.routes.ts`
