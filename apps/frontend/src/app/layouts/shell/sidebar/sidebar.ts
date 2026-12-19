import { Component, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NAV_ITEMS } from '../../../core/navigation/nav-items';
import { Icon } from '../../../shared/icon/icon';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, Icon],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar {
  protected readonly items = NAV_ITEMS;

  /** Se emite al elegir un destino, para que el panel móvil se cierre. */
  readonly navigated = output<void>();
}
