/** Elementos que el usuario puede presionar. */
const PRESSABLE = [
  'button',
  'a[href]',
  'summary',
  'input[type="checkbox"]',
  'input[type="radio"]',
  '[role="button"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="option"]',
  '[role="switch"]',
].join(',');

/** Curva de resorte con rebasamiento: la misma del icono activo del menú. */
const SPRING = 'cubic-bezier(0.34, 1.5, 0.5, 1)';
const DURATION_MS = 480;

/** Cuánto se encoge al inicio: más en elementos pequeños, menos en los grandes. */
export function pressDepth(width: number, height: number): number {
  const smallest = Math.max(1, Math.min(width, height));
  return Math.min(0.08, Math.max(0.02, 10 / smallest));
}

function isDisabled(el: Element): boolean {
  return (
    (el as HTMLButtonElement).disabled === true ||
    el.getAttribute('aria-disabled') === 'true' ||
    el.hasAttribute('data-no-press')
  );
}

/**
 * Da a todo lo que se puede presionar el rebote de resorte del menú lateral.
 * Usa la propiedad `scale` con la Web Animations API: se suma a cualquier `transform`
 * o animación que el elemento ya tenga, sin reemplazarlos.
 * Devuelve la función que quita el escuchador.
 */
export function installPressFeedback(doc: Document): () => void {
  const reduced = doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');

  const onClick = (event: Event): void => {
    if (reduced?.matches) return;
    const origin = event.target;
    if (!(origin instanceof Element)) return;

    const el = origin.closest(PRESSABLE);
    // El menú lateral ya tiene su propia animación de resorte.
    if (!el || isDisabled(el) || el.closest('app-sidebar')) return;

    const { width, height } = el.getBoundingClientRect();
    const from = 1 - pressDepth(width, height);
    el.animate([{ scale: String(from) }, { scale: '1' }], {
      duration: DURATION_MS,
      easing: SPRING,
    });
  };

  doc.addEventListener('click', onClick);
  return () => doc.removeEventListener('click', onClick);
}
