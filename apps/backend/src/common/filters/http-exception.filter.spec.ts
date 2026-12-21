import { ArgumentsHost, BadRequestException, Logger } from '@nestjs/common';
import { AllExceptionsFilter } from './http-exception.filter';

function run(exception: unknown) {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => ({ path: '/api/prueba' }),
    }),
  } as unknown as ArgumentsHost;

  new AllExceptionsFilter().catch(exception, host);
  return { status, body: (json.mock.calls[0] as [Record<string, unknown>])[0] };
}

describe('AllExceptionsFilter', () => {
  it('conserva el código y los mensajes de validación', () => {
    const { status, body } = run(new BadRequestException(['email inválido']));
    expect(status).toHaveBeenCalledWith(400);
    expect(body).toMatchObject({
      statusCode: 400,
      message: ['email inválido'],
      path: '/api/prueba',
    });
  });

  it('no expone detalles de un error inesperado', () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { status, body } = run(new Error('clave de la base: secreta'));
    expect(status).toHaveBeenCalledWith(500);
    expect(body.message).toBe('Error interno del servidor');
    expect(JSON.stringify(body)).not.toContain('secreta');
  });
});
