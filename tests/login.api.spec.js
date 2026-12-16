
import { test, expect } from "@playwright/test";

const email = "customer@practicesoftwaretesting.com";
const password = "welcome01";

test("POST /users/login returns an access token", async ({ request }) => {
  const res = await request.post("/users/login", {
    data: {
      email: email,
      password: password,
    },
  });

  const body = await res.json();

  expect(res.status()).toBe(200);
  expect(body.access_token).toBeTruthy();
});


// wrong password

test("Login with wrong password", async ({ request }) => {
  const res = await request.post("/users/login", {
    data: {
      email: email,
      password: "wrongpassword123",
    },
  });

  console.log("Wrong password status:", res.status());
});



test("GET /users/me returns customer email with access token", async ({ request }) => {

  const loginRes = await request.post("/users/login", {
    data: {
      email: email,
      password: password,
    },
  });

  const loginBody = await loginRes.json();


  const token = loginBody.access_token;

 
  const res = await request.get("/users/me", {
    headers: {
      Authorization: "Bearer " + token,
    },
  });

  const body = await res.json();


  expect(res.status()).toBe(200);
  expect(body.email).toBe(email);
});


// without logging
test("GET /users/me without token is rejected", async ({ request }) => {
  const res = await request.get("/users/me");

  console.log("Missing token status:", res.status());

  expect(res.status()).toBe(401);
});
