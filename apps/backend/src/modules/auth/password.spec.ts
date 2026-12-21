import { hashPassword, verifyPassword } from './password';

describe('contraseñas', () => {
  it('acepta la correcta y rechaza otra', async () => {
    const stored = await hashPassword('Clave-segura-1');

    expect(stored).not.toContain('Clave-segura-1');
    await expect(verifyPassword('Clave-segura-1', stored)).resolves.toBe(true);
    await expect(verifyPassword('clave-segura-1', stored)).resolves.toBe(false);
  });

  it('usa una sal distinta cada vez', async () => {
    expect(await hashPassword('igual')).not.toBe(await hashPassword('igual'));
  });

  it('rechaza un valor guardado que no reconoce', async () => {
    await expect(verifyPassword('x', 'texto-plano')).resolves.toBe(false);
  });
});
