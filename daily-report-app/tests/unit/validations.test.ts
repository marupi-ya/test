import { describe, expect, it } from "vitest";
import {
  activityFormSchema,
  composeExpectedOrderDate,
  decomposeExpectedOrderDate,
  isValidDateString,
  toActivityPayload,
  type ActivityFormValues,
} from "@/lib/validations/activity";
import { loginSchema, resetPasswordSchema, changePasswordSchema } from "@/lib/validations/auth";
import { nameOptionSchema } from "@/lib/validations/master-data";
import { createUserSchema } from "@/lib/validations/admin";

const BASE: ActivityFormValues = {
  contactNameId: "11111111-1111-4111-8111-111111111111",
  projectNameId: "22222222-2222-4222-8222-222222222222",
  lastContact: "7月29日に担当者へ電話。",
  nextAction: "8月2日までに見積書を送付する。",
  nextActionDueDate: "2026-08-02",
  expectedOrderPrecision: "month",
  expectedOrderYear: "2026",
  expectedOrderMonth: "9",
  expectedOrderDay: "",
  status: "in_progress",
  memo: "",
  isDraft: false,
};

describe("活動記録のバリデーション", () => {
  it("必須項目が揃っていれば登録できる", () => {
    expect(activityFormSchema.safeParse(BASE).success).toBe(true);
  });

  it("正式登録では氏名・案件名・最終コンタクトが必須", () => {
    const result = activityFormSchema.safeParse({
      ...BASE,
      contactNameId: "",
      projectNameId: "",
      lastContact: "   ",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path[0]);
      expect(paths).toContain("contactNameId");
      expect(paths).toContain("projectNameId");
      expect(paths).toContain("lastContact");
    }
  });

  it("下書きなら必須項目が未入力でも保存できる", () => {
    const result = activityFormSchema.safeParse({
      ...BASE,
      contactNameId: "",
      projectNameId: "",
      lastContact: "",
      isDraft: true,
    });
    expect(result.success).toBe(true);
  });

  it("NEXTアクション期限は存在しない日付を拒否する", () => {
    const result = activityFormSchema.safeParse({ ...BASE, nextActionDueDate: "2026-02-30" });
    expect(result.success).toBe(false);
  });

  it("NEXTアクション期限は未入力でもよい", () => {
    expect(activityFormSchema.safeParse({ ...BASE, nextActionDueDate: "" }).success).toBe(true);
  });

  it("最終コンタクトの最大文字数を超えると拒否される", () => {
    const result = activityFormSchema.safeParse({ ...BASE, lastContact: "あ".repeat(2001) });
    expect(result.success).toBe(false);
  });

  it("受注予定時期は精度に応じて必須項目が変わる", () => {
    expect(
      activityFormSchema.safeParse({ ...BASE, expectedOrderPrecision: "month", expectedOrderMonth: "" })
        .success,
    ).toBe(false);
    expect(
      activityFormSchema.safeParse({
        ...BASE,
        expectedOrderPrecision: "unknown",
        expectedOrderYear: "",
        expectedOrderMonth: "",
      }).success,
    ).toBe(true);
  });
});

describe("受注予定時期の組み立て・分解", () => {
  it("精度ごとに日付を組み立てる", () => {
    expect(composeExpectedOrderDate({ ...BASE, expectedOrderPrecision: "year" })).toBe("2026-01-01");
    expect(composeExpectedOrderDate({ ...BASE, expectedOrderPrecision: "month" })).toBe("2026-09-01");
    expect(
      composeExpectedOrderDate({ ...BASE, expectedOrderPrecision: "day", expectedOrderDay: "15" }),
    ).toBe("2026-09-15");
    expect(composeExpectedOrderDate({ ...BASE, expectedOrderPrecision: "unknown" })).toBeNull();
  });

  it("保存済みの値をフォームへ戻せる", () => {
    expect(decomposeExpectedOrderDate("2026-09-15", "day")).toEqual({
      expectedOrderPrecision: "day",
      expectedOrderYear: "2026",
      expectedOrderMonth: "9",
      expectedOrderDay: "15",
    });
    expect(decomposeExpectedOrderDate(null, "unknown").expectedOrderPrecision).toBe("unknown");
  });

  it("送信用ペイロードへ変換できる", () => {
    const payload = toActivityPayload(BASE);
    expect(payload.expectedOrderDate).toBe("2026-09-01");
    expect(payload.expectedOrderDatePrecision).toBe("month");
    expect(payload.isDraft).toBe(false);
  });
});

describe("日付の妥当性", () => {
  it("存在する日付だけを受け付ける", () => {
    expect(isValidDateString("2026-07-29")).toBe(true);
    expect(isValidDateString("2026-02-29")).toBe(false);
    expect(isValidDateString("2026-13-01")).toBe(false);
    expect(isValidDateString("20260729")).toBe(false);
  });
});

describe("認証まわりのバリデーション", () => {
  it("メールアドレスの形式を検証する", () => {
    expect(loginSchema.safeParse({ email: "user@example.com", password: "password" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "invalid", password: "password" }).success).toBe(false);
  });

  it("パスワードは8文字以上", () => {
    expect(
      resetPasswordSchema.safeParse({ password: "short", passwordConfirm: "short" }).success,
    ).toBe(false);
    expect(
      resetPasswordSchema.safeParse({ password: "password123", passwordConfirm: "password123" }).success,
    ).toBe(true);
  });

  it("確認用パスワードの不一致を検出する", () => {
    const result = resetPasswordSchema.safeParse({
      password: "password123",
      passwordConfirm: "password124",
    });
    expect(result.success).toBe(false);
  });

  it("現在のパスワードと同じ値への変更を拒否する", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "password123",
      password: "password123",
      passwordConfirm: "password123",
    });
    expect(result.success).toBe(false);
  });
});

describe("プルダウン候補・担当者作成のバリデーション", () => {
  it("候補名は空白のみを拒否する", () => {
    expect(nameOptionSchema.safeParse({ name: "   " }).success).toBe(false);
    expect(nameOptionSchema.safeParse({ name: "山田太郎" }).success).toBe(true);
    expect(nameOptionSchema.safeParse({ name: "あ".repeat(101) }).success).toBe(false);
  });

  it("初期パスワード方式では8文字以上のパスワードが必要", () => {
    const base = { displayName: "山田太郎", email: "user@example.com", role: "user" as const };
    expect(createUserSchema.safeParse({ ...base, method: "password", password: "abc" }).success).toBe(
      false,
    );
    expect(
      createUserSchema.safeParse({ ...base, method: "password", password: "password123" }).success,
    ).toBe(true);
    expect(createUserSchema.safeParse({ ...base, method: "invite", password: "" }).success).toBe(true);
  });
});
