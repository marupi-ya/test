import { expect, test } from "@playwright/test";

/** 未ログイン状態では保護ページを開けないことを確認する */
const USER_PAGES = [
  "/dashboard",
  "/activities",
  "/activities/new",
  "/activities/00000000-0000-4000-8000-000000000000",
  "/activities/00000000-0000-4000-8000-000000000000/edit",
  "/master-data",
  "/export",
  "/settings",
];

const ADMIN_PAGES = [
  "/admin",
  "/admin/activities",
  "/admin/users",
  "/admin/export",
  "/admin/audit-logs",
  "/admin/settings",
];

test.describe("未ログイン時のアクセス制限", () => {
  for (const path of USER_PAGES) {
    test(`${path} はログイン画面へ転送される`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
      await expect(page.getByRole("heading", { name: /ログイン/ })).toBeVisible();
    });
  }

  for (const path of ADMIN_PAGES) {
    test(`${path} は管理者ログイン画面へ転送される`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login/);
    });
  }

  test("API を直接呼び出しても認証なしでは出力できない", async ({ request }) => {
    const response = await request.get("/api/export?format=csv", { maxRedirects: 0 });
    expect(response.ok()).toBe(false);
    expect([301, 302, 303, 307, 308, 401, 403]).toContain(response.status());
  });

  test("管理者用 API は一般アクセスを拒否する", async ({ request }) => {
    const response = await request.get("/api/admin/export?format=csv", { maxRedirects: 0 });
    expect(response.ok()).toBe(false);
    expect([301, 302, 303, 307, 308, 401, 403]).toContain(response.status());
  });
});

test.describe("ログイン画面", () => {
  test("担当者ログイン画面が表示される", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByLabel("メールアドレス", { exact: true })).toBeVisible();
    await expect(page.getByLabel("パスワード", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "パスワードをお忘れの方" })).toBeVisible();
  });

  test("パスワードの表示・非表示を切り替えられる", async ({ page }) => {
    await page.goto("/login");
    const password = page.getByLabel("パスワード", { exact: true });
    await password.fill("secret123");
    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "パスワードを表示する" }).click();
    await expect(password).toHaveAttribute("type", "text");
  });

  test("管理者ログイン画面は担当者用と分かれている", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.getByText("管理者", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "管理者としてログイン" })).toBeVisible();
  });

  test("パスワード再設定画面が表示される", async ({ page }) => {
    await page.goto("/forgot-password");
    await expect(page.getByRole("heading", { name: "パスワード再設定" })).toBeVisible();
  });
});
