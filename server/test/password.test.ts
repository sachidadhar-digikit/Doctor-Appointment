import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { Appointment, User } from '../src/models';
import { anonymous, app, createDoctor, slotAt, useDatabase } from './helpers';

const verifyIdToken = vi.hoisted(() => vi.fn());
vi.mock('google-auth-library', () => ({
  OAuth2Client: class {
    verifyIdToken = verifyIdToken;
  },
}));

useDatabase();

const account = { firstName: 'Ira', lastName: 'Sen', email: 'Ira@Example.com', password: 'correct horse 42' };

async function register(overrides: Record<string, unknown> = {}) {
  const agent = request.agent(app);
  const res = await agent.post('/api/v1/auth/register').send({ ...account, ...overrides });
  return { agent, res };
}

describe('email and password', () => {
  it('creates a patient, signs them in and never sends the password back', async () => {
    const { agent, res } = await register();
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: 'ira@example.com', role: 'patient', usesGoogle: false });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|correct horse/);
    expect((await agent.get('/api/v1/auth/me')).body.user.email).toBe('ira@example.com');

    const stored = await User.findOne({ email: 'ira@example.com' }).select('+passwordHash');
    expect(stored?.passwordHash).toMatch(/^scrypt\$/);
    expect(stored?.passwordHash).not.toContain(account.password);
  });

  it('logs in with the right password and gives one answer for every wrong one', async () => {
    await register();
    const ok = await anonymous().post('/api/v1/auth/login').send(account);
    expect(ok.status).toBe(200);

    const wrong = await anonymous()
      .post('/api/v1/auth/login')
      .send({ ...account, password: 'nope nope' });
    const nobody = await anonymous()
      .post('/api/v1/auth/login')
      .send({ email: 'ghost@example.com', password: 'nope nope' });
    expect(wrong.status).toBe(401);
    expect(nobody.status).toBe(401);
    expect(wrong.body.error.message).toBe(nobody.body.error.message);
  });

  it('refuses a short password, a taken address and extra fields', async () => {
    expect((await register({ password: 'short' })).res.status).toBe(400);
    expect((await register()).res.status).toBe(201);
    expect((await register({ email: 'ira@example.com' })).res.status).toBe(409);
    const { res } = await register({ email: 'boss@example.com', role: 'admin' });
    // boss@example.com is on the admin list, but an unverified address must not make an admin.
    expect(res.body.user.role).toBe('patient');
  });

  it('keeps a suspended account out', async () => {
    await register();
    await User.updateOne({ email: 'ira@example.com' }, { status: 'suspended' });
    expect((await anonymous().post('/api/v1/auth/login').send(account)).status).toBe(403);
  });

  it('can book a doctor like any patient', async () => {
    const { doctor } = await createDoctor();
    const { agent } = await register();
    const res = await agent
      .post('/api/v1/appointments')
      .send({ doctorId: doctor.id, start: slotAt().toISOString(), mode: 'clinic', reason: 'Check-up' });
    expect(res.status).toBe(201);
    expect(await Appointment.countDocuments()).toBe(1);
  });

  it('hands the account to whoever Google proves owns the address', async () => {
    // Someone registers an address that is not theirs and stays signed in.
    const { agent: squatter } = await register();
    await User.updateOne({ email: 'ira@example.com' }, { sessionsValidFrom: 0 });
    await new Promise((resolve) => setTimeout(resolve, 1100));

    verifyIdToken.mockResolvedValue({
      getPayload: () => ({ sub: 'g-1', email: 'ira@example.com', email_verified: true, name: 'Ira Sen' }),
    });
    const owner = await request(app).post('/api/v1/auth/google').send({ credential: 'a-google-token' });
    expect(owner.status).toBe(200);

    expect((await squatter.get('/api/v1/auth/me')).body.user).toBeNull();
    expect((await anonymous().post('/api/v1/auth/login').send(account)).status).toBe(401);
    const stored = await User.findOne({ email: 'ira@example.com' }).select('+passwordHash');
    expect(stored?.passwordHash).toBeUndefined();
  });
});
