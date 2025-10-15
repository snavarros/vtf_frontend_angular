import { CommonModule } from "@angular/common";
import { Component, inject, OnInit, signal } from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { NavbarComponent } from "../../../core/components/navbar/navbar.component";
import { ConvenioService } from "../../../core/services/convenio.service";
import { AuthService } from "../../../core/services/auth.service";
import { Convenio } from "../../../core/models/convenio.model";



@Component({
    selector: 'app-detalle-convenio',
    standalone: true,
    imports: [CommonModule, RouterLink, NavbarComponent],
    templateUrl: './detalle-convenios.component.html'
})
export class DetalleConvenioComponent implements OnInit {
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly convenioService = inject(ConvenioService);
    private readonly authService = inject(AuthService);

    convenio = signal<Convenio | null>(null);
    loading = signal(true);
    error = signal('');
    id = '';

    puedeEditar = signal(false);

    

    ngOnInit(): void {
        this.id = this.route.snapshot.paramMap.get('id') || '0';
        this.verificarPermisos();
        this.cargarConvenio();    
    }

    private verificarPermisos(): void {
        this.puedeEditar.set(
            this.authService.hasAnyPermission(['convenio:editar', 'convenio:gestionar'])
        );
    }

    private cargarConvenio(): void {
        this.loading.set(true);
        this.error.set('');

        this.convenioService.getConvenio(this.id).subscribe({
            next: (data) => {
                this.convenio.set(data);
                this.loading.set(false);
            },
            error: (err) => {
                this.error.set('Error al cargar el convenio');
                this.loading.set(false);
                console.error('Error', err);
            }
        })
    }

    volver(): void {
        this.router.navigate(['/convenios']);
    }
}