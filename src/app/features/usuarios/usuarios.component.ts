import { Component } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NavbarComponent } from '../../core/components/navbar/navbar.component';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './usuarios.component.html'
})
export class UsuariosComponent {
  private readonly location = Location;

  volver(): void {
    window.history.back();
  }
}
