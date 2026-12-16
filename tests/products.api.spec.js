
import { test, expect } from "@playwright/test";

test("GET /products returns status 200", async ({ request }) => {
  const res = await request.get("/products");

  expect(res.status()).toBe(200);
});


test("GET /products returns JSON", async ({ request }) => {
  const res = await request.get("/products");

  expect(res.headers()["content-type"]).toContain("application/json");
});


test("GET /products returns a non-empty array", async ({ request }) => {
  const res = await request.get("/products");
  const body = await res.json();

  expect(Array.isArray(body.data)).toBe(true);
  expect(body.data.length).toBeGreaterThan(0);
});


test("First product has a name and a price", async ({ request }) => {
  const res = await request.get("/products");
  const body = await res.json();

  const firstProduct = body.data[0];

  expect(firstProduct.name).toBeTruthy();
  expect(firstProduct.price).toBeDefined();
});


// exercise 3

test("GET /products/{id} returns the same product name", async ({ request }) => {
  // all products
  const listRes = await request.get("/products");
  const listBody = await listRes.json();

  // first product
  const firstProduct = listBody.data[0];

  // product using its ID
  const productRes = await request.get(`/products/${firstProduct.id}`);
  const productBody = await productRes.json();


  expect(productRes.status()).toBe(200);
  expect(productBody.name).toBe(firstProduct.name);
});


// does-not-exist

test("Check status for a product that does not exist", async ({ request }) => {
  const res = await request.get("/products/does-not-exist");

  console.log("Status code:", res.status());

  expect(res.status()).toBe(404);
});
