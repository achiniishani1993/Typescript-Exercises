// EASY · Menu API · Tasks E1, E2, E3
import { beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { z } from 'zod'
import { createApp } from '../src/app'
import { DishSchema } from '../src/menu'

let app: ReturnType<typeof createApp>
beforeEach(() => {
  app = createApp()
})

describe('E1 · Read the menu', () => {
  it('GET /api/menu returns 4 dishes matching DishSchema', async () => {
    const response = await request(app).get('/api/menu')

    expect(response.status).toBe(200)
    expect(response.body).toHaveLength(4)

    response.body.forEach((dish: unknown) => {
      expect(DishSchema.safeParse(dish).success).toBe(true)
    })
  })

  it('GET /api/menu/4 returns Cloudberry Parfait', async () => {
    const response = await request(app).get('/api/menu/4')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      id: 4,
      name: 'Cloudberry Parfait',
      price: 125,
      category: 'DESSERT',
      vegetarian: true,
    })
  })

  it.each(['99', 'abc', '0'])(
    'returns 404 for unknown or invalid id %s',
    async (id) => {
      const response = await request(app).get(`/api/menu/${id}`)

      expect(response.status).toBe(404)
      expect(response.body).toEqual({ error: 'Dish not found' })
    },
  )
})

describe('E2 · Add a dish', () => {
  it('creates a dish and returns 201', async () => {
    const response = await request(app)
      .post('/api/menu')
      .send({
        name: 'Chocolate Cake',
        price: 110,
        category: 'DESSERT',
      })

    expect(response.status).toBe(201)

    expect(response.body).toEqual({
      id: 5,
      name: 'Chocolate Cake',
      price: 110,
      category: 'DESSERT',
      vegetarian: false,
    })
  })

  it('adds the new dish to the menu', async () => {
    await request(app)
      .post('/api/menu')
      .send({
        name: 'Chocolate Cake',
        price: 110,
        category: 'DESSERT',
      })

    const response = await request(app).get('/api/menu')

    expect(response.status).toBe(200)
    expect(response.body).toHaveLength(5)
  })

  it('rejects a negative price', async () => {
    const response = await request(app)
      .post('/api/menu')
      .send({
        name: 'Pizza',
        price: -50,
        category: 'MAIN',
      })

    expect(response.status).toBe(400)
    expect(response.body.issues).toHaveProperty('price')
  })

  it('rejects a price sent as text', async () => {
    const response = await request(app)
      .post('/api/menu')
      .send({
        name: 'Pizza',
        price: '210',
        category: 'MAIN',
      })

    expect(response.status).toBe(400)
    expect(response.body.issues).toHaveProperty('price')
  })

  it('rejects a price with decimals', async () => {
    const response = await request(app)
      .post('/api/menu')
      .send({
        name: 'Pizza',
        price: 210.5,
        category: 'MAIN',
      })

    expect(response.status).toBe(400)
    expect(response.body.issues).toHaveProperty('price')
  })

  it('rejects an unknown category', async () => {
    const response = await request(app)
      .post('/api/menu')
      .send({
        name: 'Pizza',
        price: 210,
        category: 'SNACK',
      })

    expect(response.status).toBe(400)
    expect(response.body.issues).toHaveProperty('category')
  })

  it('rejects a name containing only spaces', async () => {
    const response = await request(app)
      .post('/api/menu')
      .send({
        name: '   ',
        price: 100,
        category: 'STARTER',
      })

    expect(response.status).toBe(400)
    expect(response.body.issues).toHaveProperty('name')
  })
})

describe('E3 · Filter the menu', () => {
  it('filters by category MAIN', async () => {
    const response = await request(app)
      .get('/api/menu')
      .query({ category: 'MAIN' })

    expect(response.status).toBe(200)
    expect(response.body).toHaveLength(2)

    expect(
      response.body.every((dish: any) => dish.category === 'MAIN'),
    ).toBe(true)
  })

  it('filters vegetarian dishes', async () => {
    const response = await request(app)
      .get('/api/menu')
      .query({ vegetarian: 'true' })

    expect(response.status).toBe(200)
    expect(response.body).toHaveLength(2)

    expect(
      response.body.every((dish: any) => dish.vegetarian === true),
    ).toBe(true)
  })

  it('combines category and vegetarian filters', async () => {
    const response = await request(app)
      .get('/api/menu')
      .query({
        category: 'MAIN',
        vegetarian: 'true',
      })

    expect(response.status).toBe(200)
    expect(response.body).toHaveLength(1)
    expect(response.body[0].name).toBe('Mushroom Risotto')
  })

  it('returns an empty array when no dishes match', async () => {
    const response = await request(app)
      .get('/api/menu')
      .query({
        category: 'STARTER',
        vegetarian: 'true',
      })

    expect(response.status).toBe(200)
    expect(response.body).toEqual([])
  })

  it.each([
    { category: 'SNACK' },
    { vegetarian: 'yes' },
  ])('returns 400 for invalid filters: %o', async (filters) => {
    const response = await request(app)
      .get('/api/menu')
      .query(filters)

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Validation failed')
  })
})

