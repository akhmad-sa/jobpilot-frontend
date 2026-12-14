import { test, expect } from "@playwright/test";

test("Blokir akses Dashboard tanpa login dan dengan token palsu", async ({ page, context }) => {
  // 1. Uji akses langsung tanpa cookie -> harus mental ke /login
  await page.goto("https://jobpilot.nys.localhost/");
  await expect(page).toHaveURL(/\/login/);

  // 2. Suntikkan cookie & localStorage token palsu secara otomatis
  await context.addCookies([
    {
      name: "jobpilot_session",
      value: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token_palsu_123",
      domain: "jobpilot.nys.localhost",
      path: "/",
    },
  ]);

  // 3. Coba paksa masuk ke Dashboard -> AuthGuard harus memblokir & mengembalikan ke /login
  await page.goto("https://jobpilot.nys.localhost/");
  await expect(page).toHaveURL(/\/login/);
});