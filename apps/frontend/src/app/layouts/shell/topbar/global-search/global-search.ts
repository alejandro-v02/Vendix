import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Access } from '../../../../core/access/access.service';
import { SearchFocus } from '../../../../core/search/search-focus';
import { DemoStore } from '../../../../core/data/demo-store';
import { MODULES, prepare, search, SearchResult } from '../../../../core/search/search-index';
import { Icon } from '../../../../shared/icon/icon';

/** Buscador general: encuentra cualquier cosa de los módulos y lleva hasta ella. */
@Component({
  selector: 'app-global-search',
  imports: [Icon],
  host: { '(document:keydown)': 'shortcut($event)', '(focusout)': 'onFocusOut($event)' },
  templateUrl: './global-search.html',
  styleUrls: ['../_panel.scss', './global-search.scss'],
})
export class GlobalSearch {
  private readonly router = inject(Router);
  private readonly focus = inject(SearchFocus);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

  protected readonly query = signal('');
  protected readonly open = signal(false);
  protected readonly cursor = signal(0);
  private readonly store = inject(DemoStore);
  private readonly access = inject(Access);
  /** Se rehace solo cuando cambian los datos: lo que vendes, compras o registras también se encuentra. */
  private readonly index = computed(() => prepare({
    inventory: this.store.products(), customers: this.store.customers(), purchases: this.store.purchases(),
    expenses: this.store.expenses(), team: this.store.team(), catalog: this.store.catalog(),
  }));
  /** Solo se ofrece lo que el rol puede abrir. */
  protected readonly results = computed(() => {
    const allowed = (r: SearchResult) => this.access.canOpen(r.path);
    return this.query().trim() ? search(this.query(), 24, this.index()).filter(allowed).slice(0, 8) : MODULES.filter(allowed).slice(0, 6);
  });

  protected type(value: string): void {
    this.query.set(value);
    this.cursor.set(0);
    this.open.set(true);
  }

  protected go(result: SearchResult): void {
    this.open.set(false);
    this.query.set('');
    this.input().nativeElement.value = '';
    this.input().nativeElement.blur();
    if (result.key) this.focus.show(result.path, result.key);
    void this.router.navigateByUrl(result.path);
  }

  protected onKey(event: KeyboardEvent): void {
    const count = this.results().length;
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && count) {
      event.preventDefault();
      this.open.set(true);
      this.cursor.update((i) => (i + (event.key === 'ArrowDown' ? 1 : count - 1)) % count);
    } else if (event.key === 'Enter') {
      const result = this.results()[this.cursor()];
      if (result && this.open()) this.go(result);
    } else if (event.key === 'Escape') {
      this.open.set(false);
      this.input().nativeElement.blur();
    }
  }

  protected shortcut(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.input().nativeElement.focus();
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) this.open.set(false);
  }
}
