import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeToggle } from '../../shared/theme-toggle/theme-toggle';

/** Pantalla de acceso (solo diseño: la autenticación llega en la Fase 2). */
@Component({
  selector: 'app-login',
  imports: [RouterLink, ThemeToggle],
  template: `
    <app-theme-toggle class="theme" />
    <main>
      <form class="vx-glass" (submit)="$event.preventDefault()">
        <h1>Vendix</h1>
        <p>Entra a tu negocio</p>
        <label>Correo<input type="email" autocomplete="email" placeholder="tucorreo@ejemplo.com" /></label>
        <label>Contraseña<input type="password" autocomplete="current-password" placeholder="••••••••" /></label>
        <button type="submit" routerLink="/inicio">Iniciar sesión</button>
        <small>Demostración: todavía no valida datos.</small>
      </form>
    </main>
  `,
  styles: `
    .theme { position: fixed; top: 16px; right: 16px; }
    main { display: grid; place-items: center; min-height: 100vh; padding: 16px; box-sizing: border-box; }
    form { display: flex; flex-direction: column; gap: 14px; width: min(380px, 100%); box-sizing: border-box; padding: 34px 30px; animation: vx-in 0.6s cubic-bezier(0.22, 0.8, 0.2, 1) backwards; }
    h1 { margin: 0; text-align: center; background: linear-gradient(90deg, var(--vx-primary), var(--vx-good)); -webkit-background-clip: text; background-clip: text; color: transparent; font-size: 34px; }
    p { margin: 0 0 8px; color: var(--vx-muted); text-align: center; }
    label { display: flex; flex-direction: column; gap: 6px; color: var(--vx-muted); font-size: 13px; font-weight: 600; }
    input { min-height: 46px; padding: 0 14px; border: 1px solid var(--vx-border); border-radius: 12px; background: var(--vx-hover); color: var(--vx-text); font: inherit; transition: border-color 0.3s ease; }
    input:focus { border-color: var(--vx-primary); outline: none; }
    button { min-height: 48px; margin-top: 6px; border: 0; border-radius: 12px; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; font: 700 15px Inter, system-ui, sans-serif; cursor: pointer; transition: transform 0.3s ease; }
    button:hover { transform: translateY(-2px); }
    small { color: var(--vx-muted); text-align: center; }
    @keyframes vx-in { from { opacity: 0; transform: translate3d(0, 18px, 0) scale(0.97); } }
    @media (prefers-reduced-motion: reduce) { form { animation: none; } button { transition: none; } }
  `,
})
export class Login {}
