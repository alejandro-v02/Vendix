import { describe, expect, it, vi } from 'vitest';
import { installPressFeedback, pressDepth } from './press-feedback';

describe('pressDepth', () => {
  it('encoge más los elementos pequeños y menos los grandes', () => {
    expect(pressDepth(40, 40)).toBeGreaterThan(pressDepth(400, 300));
    expect(pressDepth(10, 10)).toBe(0.08);
    expect(pressDepth(2000, 2000)).toBe(0.02);
  });
});

describe('installPressFeedback', () => {
  function setup(markup: string) {
    document.body.innerHTML = markup;
    const animate = vi.fn();
    Element.prototype.animate = animate as never;
    const remove = installPressFeedback(document);
    return { animate, remove };
  }

  it('anima botones y enlaces al hacer clic', () => {
    const { animate, remove } = setup('<button id="a"><span id="in">Ok</span></button>');
    document.getElementById('in')!.click();
    expect(animate).toHaveBeenCalledTimes(1);
    remove();
  });

  it('ignora lo deshabilitado, lo marcado y el menú lateral', () => {
    const { animate, remove } = setup(
      '<button id="d" disabled>x</button><button id="n" data-no-press>x</button>' +
        '<app-sidebar><a id="s" href="#x">x</a></app-sidebar><p id="p">texto</p>',
    );
    for (const id of ['d', 'n', 's', 'p']) document.getElementById(id)!.click();
    expect(animate).not.toHaveBeenCalled();
    remove();
  });

  it('deja de escuchar al quitarlo', () => {
    const { animate, remove } = setup('<button id="a">x</button>');
    remove();
    document.getElementById('a')!.click();
    expect(animate).not.toHaveBeenCalled();
  });
});
