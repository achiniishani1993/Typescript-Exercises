
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { ShiftSchema } from '../src/shifts';

import { createApp } from '../src/app'

const admin = {
  'x-role': 'ADMIN',
  'x-user-id': '1',
};

const staff = (id: number) => ({
  'x-role': 'STAFF',
  'x-user-id': String(id),
});

const newShift = {
  date: '2027-01-05',
  start: '12:00',
  end: '20:00',
  position: 'WAITER',
};

describe('Staff shifts API', () => {
  let app: ReturnType<typeof createApp>;


  beforeEach(() => {
    app = createApp();
  });

  

  describe('Authentication', () => {
    it.each([
      [{}, 'missing headers'],
      [{ 'x-role': 'CHEF', 'x-user-id': '1' }, 'invalid role'],
      [{ 'x-role': 'ADMIN' }, 'missing user ID'],
      [{ 'x-role': 'ADMIN', 'x-user-id': 'abc' }, 'invalid user ID'],
    ])('returns 401 for %s', async (headers) => {
      const response = await request(app)
        .get('/api/shifts')
        .set(headers);

      expect(response.status).toBe(401);
    });

    it('checks authentication before looking up a shift', async () => {
      const response = await request(app).get('/api/shifts/99');

      expect(response.status).toBe(401);
    });
  });

  describe('Role permissions', () => {
    it.each([
      {
        method: 'post',
        url: '/api/shifts',
        body: newShift,
        role: admin,
        expectedStatus: 201,
      },
      {
        method: 'post',
        url: '/api/shifts',
        body: newShift,
        role: staff(4),
        expectedStatus: 403,
      },
      {
        method: 'post',
        url: '/api/shifts/1/claim',
        role: admin,
        expectedStatus: 403,
      },
      {
        method: 'post',
        url: '/api/shifts/1/claim',
        role: staff(4),
        expectedStatus: 200,
      },
      {
        method: 'post',
        url: '/api/shifts/2/complete',
        role: admin,
        expectedStatus: 200,
      },
      {
        method: 'post',
        url: '/api/shifts/2/complete',
        role: staff(4),
        expectedStatus: 403,
      },
      {
        method: 'delete',
        url: '/api/shifts/1',
        role: admin,
        expectedStatus: 204,
      },
      {
        method: 'delete',
        url: '/api/shifts/1',
        role: staff(4),
        expectedStatus: 403,
      },
    ])(
      '$method $url returns $expectedStatus',
      async ({ method, url, body, role, expectedStatus }) => {
        let response;

        if (method === 'post') {
          response = await request(app)
            .post(url)
            .set(role)
            .send(body ?? {});
        } else {
          response = await request(app)
            .delete(url)
            .set(role);
        }

        expect(response.status).toBe(expectedStatus);
      },
    );
  });

 

  describe('Shift lifecycle', () => {
    it('allows an admin to create, a staff member to claim, and an admin to complete a shift', async () => {
      const created = await request(app)
        .post('/api/shifts')
        .set(admin)
        .send(newShift);

      expect(created.status).toBe(201);
      expect(ShiftSchema.safeParse(created.body).success).toBe(true);
      expect(created.body.status).toBe('OPEN');
      expect(created.body.assignedTo).toBeNull();

      const shiftId = created.body.id;

      const claimed = await request(app)
        .post(`/api/shifts/${shiftId}/claim`)
        .set(staff(4));

      expect(claimed.status).toBe(200);
      expect(claimed.body.status).toBe('ASSIGNED');
      expect(claimed.body.assignedTo).toBe(4);
      expect(ShiftSchema.safeParse(claimed.body).success).toBe(true);

      const completed = await request(app)
        .post(`/api/shifts/${shiftId}/complete`)
        .set(admin);

      expect(completed.status).toBe(200);
      expect(completed.body.status).toBe('COMPLETED');
      expect(completed.body.assignedTo).toBe(4);
      expect(ShiftSchema.safeParse(completed.body).success).toBe(true);
    });

    it('does not allow two staff members to claim the same shift', async () => {
      const firstClaim = await request(app)
        .post('/api/shifts/1/claim')
        .set(staff(4));

      expect(firstClaim.status).toBe(200);
      expect(firstClaim.body.assignedTo).toBe(4);

      const secondClaim = await request(app)
        .post('/api/shifts/1/claim')
        .set(staff(5));

      expect(secondClaim.status).toBe(409);
    });

    it('does not allow a staff member to claim two shifts on the same day', async () => {
      // Shift 2 is already assigned to staff member 2 on 2026-12-24.
      const sameDay = await request(app)
        .post('/api/shifts/1/claim')
        .set(staff(2));

      expect(sameDay.status).toBe(409);

      // Shift 4 is on the following day.
      const differentDay = await request(app)
        .post('/api/shifts/4/claim')
        .set(staff(2));

      expect(differentDay.status).toBe(200);
      expect(differentDay.body.assignedTo).toBe(2);
    });

    it('rejects completing an OPEN shift', async () => {
      const response = await request(app)
        .post('/api/shifts/1/complete')
        .set(admin);

      expect(response.status).toBe(409);
    });

    it('rejects completing an already COMPLETED shift', async () => {
      const response = await request(app)
        .post('/api/shifts/5/complete')
        .set(admin);

      expect(response.status).toBe(409);
    });

    it('rejects claiming a COMPLETED shift', async () => {
      const response = await request(app)
        .post('/api/shifts/5/claim')
        .set(staff(4));

      expect(response.status).toBe(409);
    });

    it('rejects deleting an ASSIGNED shift', async () => {
      const response = await request(app)
        .delete('/api/shifts/2')
        .set(admin);

      expect(response.status).toBe(409);
    });

    it('allows an admin to delete an OPEN shift', async () => {
      const deleted = await request(app)
        .delete('/api/shifts/1')
        .set(admin);

      expect(deleted.status).toBe(204);

      const getDeleted = await request(app)
        .get('/api/shifts/1')
        .set(admin);

      expect(getDeleted.status).toBe(404);
    });

    it('rejects a shift where the end time equals the start time', async () => {
      const response = await request(app)
        .post('/api/shifts')
        .set(admin)
        .send({
          ...newShift,
          start: '12:00',
          end: '12:00',
        });

      expect(response.status).toBe(400);
    });
  });
});
