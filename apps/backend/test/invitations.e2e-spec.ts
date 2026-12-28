import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { MailService } from './../src/modules/mail/mail.service';

interface Sent {
  to: string;
  subject: string;
  text: string;
}
interface Invitation {
  id: string;
  email: string;
  role: string;
}

describe('Invitaciones por correo (e2e)', () => {
  let app: INestApplication<App>;
  const stamp = Date.now();
  const password = 'Clave-segura-1';
  const owner = `inv-dueno-${stamp}@ejemplo.com`;
  const manager = `inv-gerente-${stamp}@ejemplo.com`;
  const guest = `inv-invitada-${stamp}@ejemplo.com`;
  const stranger = `inv-otra-${stamp}@ejemplo.com`;
  const sent: Sent[] = [];
  const tokens: Record<string, string> = {};
  let businessId: string;

  const api = () => request(app.getHttpServer());
  const db = () => app.get(DataSource);
  const as = (name: string) => ({
    Authorization: `Bearer ${tokens[name]}`,
    'X-Business-Id': businessId,
  });
  const invitationMails = () =>
    sent.filter((m) => m.subject.includes('te invitó'));
  const tokenFrom = (m: Sent) =>
    decodeURIComponent(/token=([^\s&]+)/.exec(m.text)![1]);

  async function signUp(email: string, name: string) {
    await api()
      .post('/api/auth/register')
      .send({ email, password, fullName: `Persona ${name}` })
      .expect(201);
    const res = await api().post('/api/auth/login').send({ email, password });
    tokens[name] = (res.body as { accessToken: string }).accessToken;
  }
  const invite = (as_: string, email: string, role = 'MANAGER') =>
    api()
      .post('/api/businesses/current/members')
      .set(as(as_))
      .send({ email, role });

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    jest.spyOn(app.get(MailService), 'send').mockImplementation((to, mail) => {
      sent.push({ to, subject: mail.subject, text: mail.text });
      return Promise.resolve(true);
    });
    await signUp(owner, 'owner');
    await signUp(manager, 'manager');
    await signUp(stranger, 'stranger');
    const created = await api()
      .post('/api/businesses')
      .set('Authorization', `Bearer ${tokens.owner}`)
      .send({ name: `Invitaciones ${stamp}` })
      .expect(201);
    businessId = (created.body as { id: string }).id;
    await invite('owner', manager).expect(201);
  }, 60_000);

  afterAll(async () => {
    await db().query('DELETE FROM businesses WHERE id = $1', [businessId]);
    await db().query('DELETE FROM users WHERE email LIKE $1', [
      `inv-%-${stamp}@ejemplo.com`,
    ]);
    await app.close();
  });

  it('invitar a un correo sin cuenta manda el correo y queda pendiente', async () => {
    const res = await invite('owner', guest, 'EMPLOYEE').expect(202);
    expect(res.body).toMatchObject({
      invitation: true,
      email: guest,
      role: 'EMPLOYEE',
    });
    expect(invitationMails()).toHaveLength(1);
    expect(invitationMails()[0].to).toBe(guest);
    expect(invitationMails()[0].text).toContain('/invitacion?token=');
    const list = await api()
      .get('/api/businesses/current/members/invitations')
      .set(as('owner'))
      .expect(200);
    expect((list.body as Invitation[]).map((i) => i.email)).toEqual([guest]);
  });

  it('en la base solo queda la huella del token', async () => {
    const token = tokenFrom(invitationMails()[0]);
    const rows: { token_hash: string }[] = await db().query(
      'SELECT token_hash FROM business_invitations',
    );
    expect(rows.some((r) => r.token_hash === token)).toBe(false);
  });

  it('invitar otra vez al mismo correo reemplaza la invitación y anula el enlace anterior', async () => {
    await invite('owner', guest, 'MANAGER').expect(202);
    expect(invitationMails()).toHaveLength(2);
    const list = (
      await api()
        .get('/api/businesses/current/members/invitations')
        .set(as('owner'))
        .expect(200)
    ).body as Invitation[];
    expect(list).toHaveLength(1);
    expect(list[0].role).toBe('MANAGER');
    await api()
      .get('/api/invitations/preview')
      .query({ token: tokenFrom(invitationMails()[0]) })
      .expect(400);
  });

  it('un gerente no gestiona invitaciones', async () => {
    await invite('manager', `inv-x-${stamp}@ejemplo.com`, 'EMPLOYEE').expect(
      403,
    );
    await api()
      .get('/api/businesses/current/members/invitations')
      .set(as('manager'))
      .expect(403);
  });

  it('el rol de la invitación respeta las reglas de roles', async () => {
    await invite('owner', `inv-y-${stamp}@ejemplo.com`, 'OWNER').expect(400);
  });

  it('la vista previa es pública y dice negocio, rol y quién invitó', async () => {
    const res = await api()
      .get('/api/invitations/preview')
      .query({ token: tokenFrom(invitationMails()[1]) })
      .expect(200);
    expect(res.body).toEqual({
      email: guest,
      role: 'MANAGER',
      businessName: `Invitaciones ${stamp}`,
      inviterName: 'Persona owner',
    });
    await api()
      .get('/api/invitations/preview')
      .query({ token: 'x'.repeat(43) })
      .expect(400);
    await api().get('/api/invitations/preview').expect(400);
  });

  it('aceptar exige sesión y la cuenta del correo invitado', async () => {
    const token = tokenFrom(invitationMails()[1]);
    await api().post('/api/invitations/accept').send({ token }).expect(401);
    const res = await api()
      .post('/api/invitations/accept')
      .set('Authorization', `Bearer ${tokens.stranger}`)
      .send({ token })
      .expect(403);
    expect((res.body as { message: string }).message).toContain(guest);
  });

  it('quien se registra con el correo invitado acepta y entra al negocio con su rol', async () => {
    await signUp(guest, 'guest');
    const token = tokenFrom(invitationMails()[1]);
    const res = await api()
      .post('/api/invitations/accept')
      .set('Authorization', `Bearer ${tokens.guest}`)
      .send({ token })
      .expect(200);
    expect(res.body).toEqual({ businessId });

    const current = await api()
      .get('/api/businesses/current')
      .set(as('guest'))
      .expect(200);
    expect(current.body).toMatchObject({ role: 'MANAGER' });
    // el correo queda confirmado porque abrió el enlace desde su buzón
    const me = await api()
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokens.guest}`)
      .expect(200);
    expect(me.body).toMatchObject({ emailVerified: true });
    // la invitación ya no está pendiente ni se puede usar otra vez
    const list = await api()
      .get('/api/businesses/current/members/invitations')
      .set(as('owner'))
      .expect(200);
    expect(list.body).toEqual([]);
    await api()
      .post('/api/invitations/accept')
      .set('Authorization', `Bearer ${tokens.guest}`)
      .send({ token })
      .expect(400);
  });

  it('cancelar una invitación la deja sin efecto', async () => {
    const email = `inv-cancel-${stamp}@ejemplo.com`;
    await invite('owner', email, 'EMPLOYEE').expect(202);
    const mail = invitationMails().at(-1)!;
    const list = (
      await api()
        .get('/api/businesses/current/members/invitations')
        .set(as('owner'))
        .expect(200)
    ).body as Invitation[];
    await api()
      .delete(`/api/businesses/current/members/invitations/${list[0].id}`)
      .set(as('manager'))
      .expect(403);
    await api()
      .delete(`/api/businesses/current/members/invitations/${list[0].id}`)
      .set(as('owner'))
      .expect(204);
    await api()
      .get('/api/invitations/preview')
      .query({ token: tokenFrom(mail) })
      .expect(400);
    await api()
      .delete(`/api/businesses/current/members/invitations/${list[0].id}`)
      .set(as('owner'))
      .expect(404);
  });

  it('una invitación vencida no se puede aceptar', async () => {
    const email = `inv-vence-${stamp}@ejemplo.com`;
    await invite('owner', email, 'EMPLOYEE').expect(202);
    const mail = invitationMails().at(-1)!;
    await db().query(
      `UPDATE business_invitations SET expires_at = now() - interval '1 minute' WHERE email = $1`,
      [email],
    );
    await api()
      .get('/api/invitations/preview')
      .query({ token: tokenFrom(mail) })
      .expect(400);
    const list = await api()
      .get('/api/businesses/current/members/invitations')
      .set(as('owner'))
      .expect(200);
    expect((list.body as Invitation[]).some((i) => i.email === email)).toBe(
      false,
    );
  });
});
