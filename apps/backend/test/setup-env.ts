// Las pruebas crean muchas cuentas desde la misma IP: se sube el límite de peticiones para que
// no estorbe. `rate-limit.e2e-spec.ts` lo baja a propósito para probar el bloqueo.
process.env.RATE_LIMIT_GENERAL = '100000';
process.env.RATE_LIMIT_LOGIN = '100000';
process.env.RATE_LIMIT_LOGIN_IP = '100000';
process.env.RATE_LIMIT_REGISTER = '100000';
process.env.RATE_LIMIT_FORGOT = '100000';
