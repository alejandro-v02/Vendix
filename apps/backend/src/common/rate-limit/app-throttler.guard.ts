import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerLimitDetail } from '@nestjs/throttler';
import { Request, Response } from 'express';

/** Nombres de los límites; deben coincidir con los de `AppModule`. */
export const LIMITS = {
  general: 'general',
  login: 'login',
  loginIp: 'login-ip',
  register: 'register',
  forgot: 'forgot',
} as const;

/** Si la petición es un POST a esa ruta de autenticación (sin importar el prefijo). */
export function isAuthRoute(context: ExecutionContext, route: string): boolean {
  const request = context.switchToHttp().getRequest<Request>();
  return request.method === 'POST' && request.path.endsWith(`/auth/${route}`);
}

/**
 * El límite del inicio de sesión (y el de pedir un restablecimiento) cuenta por IP **y** correo: así quien se equivoca con su
 * cuenta no queda bloqueado en las demás, y nadie puede bloquear la cuenta de otra persona
 * desde su propia IP. Los demás límites cuentan solo por IP.
 */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  /**
   * Con varios límites la librería nombra el encabezado `Retry-After-<límite>`; aquí se entrega
   * el estándar `Retry-After` (segundos), que es el que entienden navegadores y clientes.
   */
  protected async throwThrottlingException(
    context: ExecutionContext,
    detail: ThrottlerLimitDetail,
  ): Promise<void> {
    const seconds = Math.max(
      1,
      detail.timeToBlockExpire || detail.timeToExpire,
    );
    context
      .switchToHttp()
      .getResponse<Response>()
      .setHeader('Retry-After', String(seconds));
    await super.throwThrottlingException(context, detail);
  }

  protected generateKey(
    context: ExecutionContext,
    tracker: string,
    throttlerName: string,
  ): string {
    if (throttlerName !== LIMITS.login && throttlerName !== LIMITS.forgot) {
      return super.generateKey(context, tracker, throttlerName);
    }
    const body = context.switchToHttp().getRequest<Request>().body as
      { email?: unknown } | undefined;
    const email =
      typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    return super.generateKey(context, `${tracker}|${email}`, throttlerName);
  }
}
