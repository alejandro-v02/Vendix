import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { installPressFeedback } from './core/motion/press-feedback';
import { ToastHost } from './core/notifications/toast-host';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastHost],
  templateUrl: './app.html',
})
export class App {
  constructor() {
    const remove = installPressFeedback(inject(DOCUMENT));
    inject(DestroyRef).onDestroy(remove);
  }
}
