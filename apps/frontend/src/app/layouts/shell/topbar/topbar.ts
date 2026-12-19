import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { LayoutService } from '../../../core/layout/layout.service';
import { PageTitleStrategy } from '../../../core/routing/page-title.strategy';
import { Icon } from '../../../shared/icon/icon';
import { ThemeToggle } from '../../../shared/theme-toggle/theme-toggle';

@Component({
  selector: 'app-topbar',
  imports: [MatButtonModule, Icon, ThemeToggle],
  templateUrl: './topbar.html',
  styleUrl: './topbar.scss',
})
export class Topbar {
  protected readonly layout = inject(LayoutService);
  protected readonly title = inject(PageTitleStrategy).pageTitle;
}
