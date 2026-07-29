import { expect, test } from "@playwright/test";

/**
 * 実データを使った操作の E2E テスト。
 * 実行には Supabase の設定と、テスト用アカウントの環境変数が必要です。
 *
 *   E2E_USER_EMAIL / E2E_USER_PASSWORD          … 一般担当者
 *   E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD        … 管理者（任意）
 *   E2E_INACTIVE_EMAIL / E2E_INACTIVE_PASSWORD  … 利用停止アカウント（任意）
 */
const userEmail = process.env.E2E_USER_EMAIL;
const userPassword = process.env.E2E_USER_PASSWORD;
const adminEmail = process.env.E2E_ADMIN_EMAIL;
const adminPassword = process.env.E2E_ADMIN_PASSWORD;
const inactiveEmail = process.env.E2E_INACTIVE_EMAIL;
const inactivePassword = process.env.E2E_INACTIVE_PASSWORD;

const stamp = Date.now();
const projectName = `E2E案件-${stamp}`;
const contactName = `E2E顧客-${stamp}`;

test.describe(userEmail && userPassword ? "担当者の操作" : "担当者の操作（環境変数未設定のためスキップ）", () => {
  test.skip(!userEmail || !userPassword, "E2E_USER_EMAIL / E2E_USER_PASSWORD が未設定です");

  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("メールアドレス", { exact: true }).fill(userEmail!);
    await page.getByLabel("パスワード", { exact: true }).fill(userPassword!);
    await page.getByRole("button", { name: "ログイン" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test("活動記録を登録・編集・検索・削除できる", async ({ page }) => {
    // 登録
    await page.goto("/activities/new");
    await page.getByRole("combobox", { name: /氏名/ }).first().click();
    await page.getByPlaceholder("氏名を検索…").fill(contactName);
    await page.getByRole("button", { name: new RegExp(`${contactName}.*新規追加`) }).click();

    await page.getByRole("combobox", { name: /案件名/ }).first().click();
    await page.getByPlaceholder("案件名を検索…").fill(projectName);
    await page.getByRole("button", { name: new RegExp(`${projectName}.*新規追加`) }).click();

    await page.getByLabel("最終コンタクト").fill("E2Eテストで登録した最終コンタクトです。");
    await page.getByLabel("NEXTアクション").fill("E2Eテストで登録したNEXTアクションです。");
    await page.getByLabel("NEXTアクション期限").fill("2026-12-01");
    await page.getByRole("button", { name: "登録", exact: true }).click();

    await expect(page.getByText("活動記録を登録しました")).toBeVisible();
    await expect(page.getByText(projectName).first()).toBeVisible();

    // 編集
    await page.getByRole("link", { name: "編集" }).first().click();
    await page.getByLabel("補足メモ").fill("E2Eテストで追記したメモ");
    await page.getByRole("button", { name: "更新" }).click();
    await expect(page.getByText("活動記録を更新しました")).toBeVisible();
    await expect(page.getByText("E2Eテストで追記したメモ")).toBeVisible();

    // 検索
    await page.goto("/activities");
    await page.getByLabel("フリーワード検索").fill(projectName);
    await page.getByRole("button", { name: "検索", exact: true }).click();
    await expect(page.getByText(projectName).first()).toBeVisible();

    // 削除（確認ダイアログ）
    await page.getByRole("link", { name: "詳細" }).first().click();
    await page.getByRole("button", { name: "削除" }).click();
    await expect(page.getByText("この活動記録を削除しますか？この操作は取り消せません。")).toBeVisible();
    await page.getByRole("button", { name: "削除する" }).click();
    await expect(page.getByText("活動記録を削除しました")).toBeVisible();
  });

  test("入力チェックが働く", async ({ page }) => {
    await page.goto("/activities/new");
    await page.getByRole("button", { name: "登録", exact: true }).click();
    await expect(page.getByText("氏名を選択してください")).toBeVisible();
    await expect(page.getByText("案件名を選択してください")).toBeVisible();
    await expect(page.getByText("最終コンタクトを入力してください")).toBeVisible();
  });

  test("4形式でファイル出力できる", async ({ page }) => {
    await page.goto("/export");
    await expect(page.getByText(/対象となる活動記録：\d+件/)).toBeVisible();

    for (const label of [
      "Excel形式（.xlsx）",
      "CSV形式（.csv）",
      "JSON形式（.json）",
      "テキスト形式（.txt）",
    ]) {
      const downloadPromise = page.waitForEvent("download");
      await page.getByRole("link", { name: new RegExp(label) }).click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(/^activity_records_.+\.(xlsx|csv|json|txt)$/);
    }
  });

  test("プルダウン候補を管理できる", async ({ page }) => {
    await page.goto("/master-data");
    await page.getByLabel("氏名候補を追加").fill(`候補-${stamp}`);
    await page.getByRole("button", { name: "追加" }).first().click();
    await expect(page.getByText(`候補-${stamp}`)).toBeVisible();
  });
});

test.describe("管理者の操作", () => {
  test.skip(!adminEmail || !adminPassword, "E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD が未設定です");

  test("管理者は全担当者の活動記録を確認できる", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("メールアドレス", { exact: true }).fill(adminEmail!);
    await page.getByLabel("パスワード", { exact: true }).fill(adminPassword!);
    await page.getByRole("button", { name: "管理者としてログイン" }).click();
    await expect(page).toHaveURL(/\/admin$/);

    await page.goto("/admin/activities");
    await expect(page.getByRole("heading", { name: "全活動記録" })).toBeVisible();
    await expect(page.getByLabel("担当者", { exact: true })).toBeVisible();
  });

  test("担当者アカウントは管理者ログインを通過できない", async ({ page }) => {
    test.skip(!userEmail || !userPassword, "E2E_USER_EMAIL が未設定です");
    await page.goto("/admin/login");
    await page.getByLabel("メールアドレス", { exact: true }).fill(userEmail!);
    await page.getByLabel("パスワード", { exact: true }).fill(userPassword!);
    await page.getByRole("button", { name: "管理者としてログイン" }).click();
    await expect(page.getByText("管理者アカウントではありません。")).toBeVisible();
  });
});

test.describe("利用停止アカウント", () => {
  test.skip(!inactiveEmail || !inactivePassword, "E2E_INACTIVE_EMAIL が未設定です");

  test("利用停止アカウントはログインできない", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("メールアドレス", { exact: true }).fill(inactiveEmail!);
    await page.getByLabel("パスワード", { exact: true }).fill(inactivePassword!);
    await page.getByRole("button", { name: "ログイン" }).click();
    await expect(page.getByText("このアカウントは利用停止中です。")).toBeVisible();
  });
});
