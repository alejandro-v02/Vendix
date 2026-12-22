import { Component, computed, input } from '@angular/core';

/** Íconos de trazo. Cada uno es el contenido del atributo `d` de un <path>. */
export const ICONS = {
  home: 'M3 12l9-8 9 8M5 10v10h14V10',
  box: 'M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8',
  cart: 'M3 4h2l2.4 11h10.2L20 7H6M9 20a1 1 0 100-2 1 1 0 000 2zM17 20a1 1 0 100-2 1 1 0 000 2z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  close: 'M6 6l12 12M18 6L6 18',
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13l3.5 7v6a2 2 0 01-2 2H4a2 2 0 01-2-2v-6z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  alert: 'M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z',
  info: 'M12 16v-4M12 8h.01M12 22a10 10 0 100-20 10 10 0 000 20z',
  money: 'M12 2v20M17 6.5C16 5 14.3 4.5 12 4.5c-3 0-5 1.3-5 3.5s2 3 5 3.5 5 1.4 5 3.7-2 3.8-5 3.8c-2.4 0-4.2-.7-5.2-2.3',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3zM9 8h6M9 12h6',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  wallet: 'M3 7a2 2 0 012-2h13v4M3 7v11a2 2 0 002 2h15V9H5a2 2 0 01-2-2zM16 14.5h.01',
  truck: 'M3 6h11v10H3zM14 9h4l3 4v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z',
  users: 'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8',
  store: 'M4 9l1-5h14l1 5M4 9v11h16V9M4 9h16M9 20v-6h6v6',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM9 12l2 2 4-4',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1',
  search: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
  bell: 'M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0',
  plus: 'M12 5v14M5 12h14',
  // Prendas y accesorios, para los productos.
  shirt: 'M8 3L3 6l2 4 3-1v11h8V9l3 1 2-4-5-3a4 4 0 01-8 0z',
  blouse: 'M8 3L4 5.5 5 10l3-1v11h8V9l3 1 1-4.5L16 3a4 4 0 01-8 0zM8 14h8',
  'shirt-collar': 'M8 3L3 6l2 4 3-1v11h8V9l3 1 2-4-5-3-4 4zM12 7v13',
  pants: 'M7 3h10l1.2 18h-4.4L12 9.5 10.2 21H5.8zM7 7h10',
  shorts: 'M7 4h10l1.6 11h-5.2L12 10.5 10.6 15H5.4zM7 7.5h10',
  cap: 'M3 17h18M4.5 17C4.5 11 8 8 12 8c3.5 0 6.5 2 7 6l1.5 3M9 8.3C8 10 7.7 13 8 17M13 8.1c1 2 1.2 5.500 1 8.900M12 8V6',
  sneaker: 'M2.5 17v-6.5l3.5-1 2.5 2.5 4.5 1 5 1.5c1.5.5 3.5 1 3.5 3V17zM2.5 17h19M9 11.5l1.5-1.5M11.5 12.5l1.5-1.5',
  shoe: 'M3 17v-4.5C3 11 3.8 10 5.5 10H8c.8 2.6 2.7 4 5.5 4.5 3.3.6 7.5.8 7.5 3.5v0zM3 17h18',
  boot: 'M7 3h6v9l5.5 2.5c1.7.8 2.5 1.8 2.5 3.5V20H6.5zM7 8h6',
  heel: 'M4 4l5 2c.3 3.500 2 6 5.500 7.500l5.500 2c1 .400 1.500 1 1.500 2h-5c-3 0-5-1-7-2.500L5 13zM6 14.500V21',
  sandal: 'M3 17c0-1.200 1-2.200 2.200-2.500l11-2.800c2.200-.6 4.300.600 4.800 2.800V17c0 1-.8 1.800-1.800 1.800H5c-1.200 0-2-.8-2-1.800zM10 14l2-4.500M13.500 13.200l2.500-4',
  socks: 'M8 3h7v9l5 4c1 1 .5 3-1 4l-2 1c-1 .5-2 0-3-1l-6-5c-.8-.7-1-1.5-1-2.5zM8 6.5h7',
  jacket: 'M7 4l5 4 5-4 4 3-1 12h-4v-7H8v7H4L3 7zM12 8v12',
  hoodie: 'M7 4c1 2 3 3 5 3s4-1 5-3l4 3-1 12h-4v-7H8v7H4L3 7zM9 9v3M15 9v3',
  dress: 'M9 3L8 9 5 21h14L16 9l-1-6M9 3c.5 2 1.5 3 3 3s2.5-1 3-3M8 9.5h8',
  swimsuit: 'M8 3l1 5c0 2.5-2 3.5-2 6l1 7h8l1-7c0-2.5-2-3.5-2-6l1-5M9 8h6',
  backpack: 'M8 6V5a4 4 0 018 0v1M6 9a3 3 0 013-3h6a3 3 0 013 3v10a2 2 0 01-2 2H8a2 2 0 01-2-2zM9 14h6v3H9z',
  handbag: 'M5 9h14l1 11H4zM9 9V7a3 3 0 016 0v2',
  briefcase: 'M3 8h18v12H3zM9 8V5a1 1 0 011-1h4a1 1 0 011 1v3M3 13h18M11 13v2h2v-2',
  suitcase: 'M6 7h12v13H6zM9 7V4h6v3M9 11v6M15 11v6',
  umbrella: 'M3 12a9 9 0 0118 0zM12 12v6a2 2 0 01-4 0',
  sunglasses: 'M2.5 9.5h19M4 9.5l.8 5A2.5 2.5 0 007.3 16.5h1.4a2.5 2.5 0 002.4-2l.4-2c.3-.6 1.7-.6 2 0l.4 2a2.5 2.5 0 002.4 2h1.4a2.5 2.5 0 002.5-2l.8-5',
  glasses: 'M7 17a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM17 17a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM10.5 13.5h3M3.5 12L2 9M20.5 12L22 9',
  glove: 'M8 21v-4l-3-4V8a1.2 1.2 0 012.4 0v3M7.4 11V5a1.2 1.2 0 012.4 0v5M9.8 10V4a1.2 1.2 0 012.4 0v6M12.2 10V5a1.2 1.2 0 012.4 0v8l1.5-1.5a1.3 1.3 0 011.9 1.7L15 18v3z',
  scarf: 'M4 6c3 3 13 3 16 0M7 9.5L6 20h4l1-9M14 11l1 9h4l-1.5-10',
  sunhat: 'M3 15c3 1.5 15 1.5 18 0-1-1.5-3-2-4-2.5 0-3-2-5-5-5s-5 2-5 5c-1 .5-3 1-4 2.5zM7.5 13c3 1 6 1 9 0',
  tophat: 'M7 14V6a1 1 0 011-1h8a1 1 0 011 1v8M4 17c0-2 3-3 8-3s8 1 8 3-3 3-8 3-8-1-8-3zM7 11h10',
  watch: 'M8 6l1-3h6l1 3M8 18l1 3h6l1-3M7 6h10a2 2 0 012 2v8a2 2 0 01-2 2H7a2 2 0 01-2-2V8a2 2 0 012-2zM12 9.5V12l2 1.5',
  belt: 'M2 10h20v4H2zM15 8.5v7h3v-7z',
  necklace: 'M5 4c0 8 3 13 7 13s7-5 7-13M12 17v2M12 19.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3z',
  ring: 'M12 9a6 6 0 100 12 6 6 0 000-12zM9 6l1.5-3h3L15 6l-3 3z',
} as const;

export type IconName = keyof typeof ICONS;

@Component({
  selector: 'app-icon',
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" [attr.stroke-width]="stroke()" stroke-linecap="round" stroke-linejoin="round"
      aria-hidden="true">
      <path [attr.d]="path()" />
    </svg>
  `,
  styles: ':host { display: inline-flex; line-height: 0; }',
})
export class Icon {
  readonly name = input.required<IconName>();
  /** En píxeles, o con unidad (por ejemplo '1em' para que siga el tamaño del texto). */
  readonly size = input<number | string>(20);
  /** Grosor del trazo; baja a ~1.5 cuando el icono es grande. */
  readonly stroke = input(1.9);
  protected readonly path = computed(() => ICONS[this.name()]);
}
