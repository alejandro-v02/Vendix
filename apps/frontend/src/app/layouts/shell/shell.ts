import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LayoutService } from '../../core/layout/layout.service';
import { Sidebar } from './sidebar/sidebar';
import { Topbar } from './topbar/topbar';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, Sidebar, Topbar],
  host: { '(document:keydown.escape)': 'layout.close()' },
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly layout = inject(LayoutService);

  // Un href="#contenido" real chocaría con el router; se mueve el foco a mano.
  protected skipToContent(event: Event, target: HTMLElement): void {
    event.preventDefault();
    target.focus();
  }
}
