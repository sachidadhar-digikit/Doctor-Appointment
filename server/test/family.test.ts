import { MAX_FAMILY_MEMBERS } from '@dbys/shared';
import { describe, expect, it } from 'vitest';
import { Notification } from '../src/models';
import { createDoctor, createUser, signedIn, slotAt, useDatabase } from './helpers';

useDatabase();

const child = { name: 'Aanya', relation: 'child', dateOfBirth: '2019-04-12' };

async function setup() {
  const { account, doctor } = await createDoctor();
  const patient = await createUser({ firstName: 'Priya', lastName: 'Shah' });
  const agent = await signedIn(patient);
  const added = await agent.post('/api/v1/me/family').send(child);
  return { account, doctor, agent, added, memberId: added.body.family[0].id as string };
}

const booking = (doctorId: string, extra = {}) => ({
  doctorId,
  start: slotAt().toISOString(),
  mode: 'clinic',
  reason: 'Fever since last night',
  ...extra,
});

describe('family members', () => {
  it('books for a relative, and the doctor sees who is coming', async () => {
    const { account, doctor, agent, added, memberId } = await setup();
    expect(added.status).toBe(201);

    const res = await agent
      .post('/api/v1/appointments')
      .send(booking(doctor.id, { familyMemberId: memberId }));
    expect(res.status).toBe(201);
    expect(res.body.appointment.forMember).toEqual({ name: 'Aanya', relation: 'child' });

    const doc = await signedIn(account);
    const seen = await doc.get(`/api/v1/appointments/${res.body.appointment.id}`);
    expect(seen.body.appointment).toMatchObject({
      forMember: { name: 'Aanya' },
      patient: { name: 'Priya Shah' },
    });
    expect((await Notification.findOne({ user: account._id }))?.body).toContain('for Aanya');

    // Removing the relative later must not rewrite the visit.
    await agent.delete(`/api/v1/me/family/${memberId}`);
    const after = await agent.get(`/api/v1/appointments/${res.body.appointment.id}`);
    expect(after.body.appointment.forMember.name).toBe('Aanya');
  });

  it('a visit for the account holder has no relative on it', async () => {
    const { doctor, agent } = await setup();
    const res = await agent.post('/api/v1/appointments').send(booking(doctor.id));
    expect(res.body.appointment.forMember).toBeNull();
  });

  it('cannot use or remove someone else’s relative', async () => {
    const { doctor, memberId } = await setup();
    const stranger = await signedIn(await createUser());
    const res = await stranger
      .post('/api/v1/appointments')
      .send(booking(doctor.id, { familyMemberId: memberId }));
    expect(res.status).toBe(404);
    expect((await stranger.delete(`/api/v1/me/family/${memberId}`)).status).toBe(404);
  });

  it('checks the details and caps the list', async () => {
    const { agent } = await setup();
    expect((await agent.post('/api/v1/me/family').send({ ...child, relation: 'pet' })).status).toBe(400);
    expect((await agent.post('/api/v1/me/family').send({ ...child, name: 'A' })).status).toBe(400);
    for (let i = 1; i < MAX_FAMILY_MEMBERS; i++) {
      expect((await agent.post('/api/v1/me/family').send(child)).status).toBe(201);
    }
    expect((await agent.post('/api/v1/me/family').send(child)).status).toBe(400);
    expect((await agent.get('/api/v1/me/family')).body.family).toHaveLength(MAX_FAMILY_MEMBERS);
  });
});
