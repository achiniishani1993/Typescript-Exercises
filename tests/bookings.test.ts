
import { beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app'
import { BookingSchema } from '../src/bookings'

let app: ReturnType<typeof createApp>

beforeEach(() => {
  app = createApp()
})

const booking = {
  guestName: 'Test Guest',
  partySize: 4,
  date: '2026-12-24',
  time: '19:00',
  tableId: 3,
}


describe('M1 · POST /api/bookings', () => {
  it('creates a CONFIRMED booking', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .send(booking)

    expect(response.status).toBe(201)
    expect(response.body.id).toBe(4)
    expect(response.body.status).toBe('CONFIRMED')

    expect(BookingSchema.safeParse(response.body).success).toBe(true)
  })

  it.each([
    [0, 400],
    [1, 201],
    [8, 201],
    [9, 400],
  ])(
    'partySize %i gives %i',
    async (partySize, expected) => {
      const response = await request(app)
        .post('/api/bookings')
        .send({ ...booking, partySize })

      expect(response.status).toBe(expected)
    },
  )

  it.each([
    [0, 400],
    [1, 201],
    [5, 201],
    [6, 400],
  ])(
    'tableId %i gives %i',
    async (tableId, expected) => {
      const response = await request(app)
        .post('/api/bookings')
        .send({ ...booking, tableId })

      expect(response.status).toBe(expected)
    },
  )

  it.each([
    ['2026-13-40', '19:00'],
    ['24/12/2026', '19:00'],
    ['2026-12-24', '18:00'],
  ])(
    'rejects invalid date or time',
    async (date, time) => {
      const response = await request(app)
        .post('/api/bookings')
        .send({ ...booking, date, time })

      expect(response.status).toBe(400)
    },
  )

  it('filters bookings by date', async () => {
    const response = await request(app)
      .get('/api/bookings')
      .query({ date: '2026-12-24' })

    expect(response.status).toBe(200)
    expect(response.body).toHaveLength(2)

    expect(
      response.body.every(
        (b: any) => b.date === '2026-12-24',
      ),
    ).toBe(true)
  })
})

describe('M2 · Double bookings and cancelling', () => {
  it('rejects a double booking with 409', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .send({
        guestName: 'Another Guest',
        partySize: 2,
        date: '2026-12-24',
        time: '19:00',
        tableId: 2,
      })

    expect(response.status).toBe(409)
    expect(response.body.error).toBe(
      'That table is already booked at that time',
    )
  })

  it('allows the same table at a different time', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .send({
        ...booking,
        time: '21:00',
        tableId: 2,
      })

    expect(response.status).toBe(201)
  })

  it('allows booking a cancelled booking slot', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .send({
        ...booking,
        date: '2026-12-31',
        time: '21:00',
        tableId: 5,
      })

    expect(response.status).toBe(201)
  })

  it('cancels a booking and allows the slot to be booked again', async () => {
    const cancelResponse = await request(app)
      .post('/api/bookings/1/cancel')

    expect(cancelResponse.status).toBe(200)
    expect(cancelResponse.body.status).toBe('CANCELLED')

    const newBooking = await request(app)
      .post('/api/bookings')
      .send({
        ...booking,
        time: '19:00',
        tableId: 2,
      })

    expect(newBooking.status).toBe(201)
  })

  it('rejects cancelling an already cancelled booking', async () => {
    const response = await request(app)
      .post('/api/bookings/3/cancel')

    expect(response.status).toBe(409)
    expect(response.body.error).toBe('Booking is already cancelled')
  })

  it('returns 404 when cancelling an unknown booking', async () => {
    const response = await request(app)
      .post('/api/bookings/99/cancel')

    expect(response.status).toBe(404)
  })
})

describe('M3 · PATCH /api/bookings/:id', () => {
  it('changes only partySize and keeps every other field', async () => {
    const response = await request(app)
      .patch('/api/bookings/1')
      .send({ partySize: 6 })

    expect(response.status).toBe(200)

    expect(response.body).toEqual({
      id: 1,
      guestName: 'Andersson',
      partySize: 6,
      date: '2026-12-24',
      time: '19:00',
      tableId: 2,
      status: 'CONFIRMED',
    })
  })

  it('saves the change so GET shows the updated booking', async () => {
    await request(app)
      .patch('/api/bookings/1')
      .send({ partySize: 7 })

    const response = await request(app)
      .get('/api/bookings/1')

    expect(response.status).toBe(200)
    expect(response.body.partySize).toBe(7)
  })

  it('rejects moving into a slot that is already taken', async () => {
    const response = await request(app)
      .patch('/api/bookings/1')
      .send({
        time: '17:00',
        tableId: 1,
      })

    expect(response.status).toBe(409)
  })

  it('does not change anything after a failed update', async () => {
    const before = await request(app).get('/api/bookings/1')

    await request(app)
      .patch('/api/bookings/1')
      .send({
        time: '17:00',
        tableId: 1,
      })
      .expect(409)

    const after = await request(app).get('/api/bookings/1')

    expect(after.body).toEqual(before.body)
  })

  it('does not conflict with itself when changing partySize', async () => {
    const response = await request(app)
      .patch('/api/bookings/1')
      .send({ partySize: 5 })

    expect(response.status).toBe(200)
    expect(response.body.partySize).toBe(5)
  })

  it('rejects an empty body', async () => {
    const response = await request(app)
      .patch('/api/bookings/1')
      .send({})

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Nothing to update')
  })

  it('rejects an invalid partySize', async () => {
    const response = await request(app)
      .patch('/api/bookings/1')
      .send({ partySize: 20 })

    expect(response.status).toBe(400)
    expect(response.body.issues).toHaveProperty('partySize')
  })

  it('ignores guestName when updating', async () => {
    const response = await request(app)
      .patch('/api/bookings/1')
      .send({ guestName: 'New Name' })

    // Unknown fields are stripped by Zod.
    // Nothing remains to update.
    expect(response.status).toBe(400)

    const getResponse = await request(app)
      .get('/api/bookings/1')

    expect(getResponse.body.guestName).toBe('Andersson')
  })

  it('rejects changing a cancelled booking', async () => {
    const response = await request(app)
      .patch('/api/bookings/3')
      .send({ partySize: 4 })

    expect(response.status).toBe(409)
    expect(response.body.error).toBe(
      'A cancelled booking cannot be changed',
    )
  })

  it('returns 404 for an unknown booking', async () => {
    const response = await request(app)
      .patch('/api/bookings/99')
      .send({ partySize: 4 })

    expect(response.status).toBe(404)
  })
})
