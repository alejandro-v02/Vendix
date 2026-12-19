import { TestBed } from '@angular/core/testing';
import { LayoutService } from './layout.service';

describe('LayoutService', () => {
  it('empieza cerrado, alterna y cierra', () => {
    const layout = TestBed.inject(LayoutService);
    expect(layout.sidebarOpen()).toBe(false);

    layout.toggle();
    expect(layout.sidebarOpen()).toBe(true);

    layout.close();
    expect(layout.sidebarOpen()).toBe(false);
  });
});
