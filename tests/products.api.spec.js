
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


// exercise 5 Pages of products

test("GET /products?page=2 returns page 2", async ({ request }) => {
  const res = await request.get("/products", {
    params: {
      page: 2,
    },
  });

  const body = await res.json();

  expect(res.status()).toBe(200);
  expect(body.current_page).toBe(2);
});



test("Page 1 and page 2 contain different products", async ({ request }) => {
  // page 1
  const page1Res = await request.get("/products", {
    params: {
      page: 1,
    },
  });

  const page1Body = await page1Res.json();

  // page 2
  const page2Res = await request.get("/products", {
    params: {
      page: 2,
    },
  });

  const page2Body = await page2Res.json();

 
  const page1Ids = page1Body.data.map(product => product.id);
  const page2Ids = page2Body.data.map(product => product.id);
  expect(page1Ids).not.toEqual(page2Ids);
});
