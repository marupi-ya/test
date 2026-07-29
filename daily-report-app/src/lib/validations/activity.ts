import { z } from "zod";
import { ACTIVITY_STATUSES, DATE_PRECISIONS, MAX_LENGTH } from "@/lib/constants";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** YYYY-MM-DD の妥当性（存在しない日付を弾く） */
export function isValidDateString(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1900 || year > 2999) return false;
  if (month < 1 || month > 12) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const optionalDateSchema = z
  .string()
  .trim()
  .max(10)
  .refine((value) => value === "" || isValidDateString(value), {
    message: "日付の形式が正しくありません（例: 2026-07-29）",
  });

export const activityFormSchema = z
  .object({
    contactNameId: z.string().trim().max(64),
    projectNameId: z.string().trim().max(64),
    lastContact: z
      .string()
      .max(MAX_LENGTH.text, `最終コンタクトは${MAX_LENGTH.text}文字以内で入力してください`),
    nextAction: z
      .string()
      .max(MAX_LENGTH.text, `NEXTアクションは${MAX_LENGTH.text}文字以内で入力してください`),
    nextActionDueDate: optionalDateSchema,
    expectedOrderPrecision: z.enum(DATE_PRECISIONS),
    expectedOrderYear: z.string().trim().max(4),
    expectedOrderMonth: z.string().trim().max(2),
    expectedOrderDay: z.string().trim().max(2),
    status: z.enum(ACTIVITY_STATUSES),
    memo: z.string().max(MAX_LENGTH.memo, `補足メモは${MAX_LENGTH.memo}文字以内で入力してください`),
    isDraft: z.boolean(),
  })
  .superRefine((values, ctx) => {
    // 正式登録時は必須項目を required にする（下書きは途中保存を許可）
    if (!values.isDraft) {
      if (!values.contactNameId) {
        ctx.addIssue({ code: "custom", path: ["contactNameId"], message: "氏名を選択してください" });
      }
      if (!values.projectNameId) {
        ctx.addIssue({ code: "custom", path: ["projectNameId"], message: "案件名を選択してください" });
      }
      if (!values.lastContact.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["lastContact"],
          message: "最終コンタクトを入力してください",
        });
      }
    }

    const { expectedOrderPrecision: precision } = values;
    if (precision !== "unknown") {
      const year = Number(values.expectedOrderYear);
      if (!values.expectedOrderYear || Number.isNaN(year) || year < 1900 || year > 2999) {
        ctx.addIssue({
          code: "custom",
          path: ["expectedOrderYear"],
          message: "年を選択してください",
        });
        return;
      }
      if (precision === "month" || precision === "day") {
        const month = Number(values.expectedOrderMonth);
        if (!values.expectedOrderMonth || Number.isNaN(month) || month < 1 || month > 12) {
          ctx.addIssue({
            code: "custom",
            path: ["expectedOrderMonth"],
            message: "月を選択してください",
          });
          return;
        }
      }
      if (precision === "day") {
        const composed = composeExpectedOrderDate(values);
        if (!composed || !isValidDateString(composed)) {
          ctx.addIssue({
            code: "custom",
            path: ["expectedOrderDay"],
            message: "日を正しく選択してください",
          });
        }
      }
    }
  });

export type ActivityFormValues = z.infer<typeof activityFormSchema>;

type ExpectedOrderParts = Pick<
  ActivityFormValues,
  "expectedOrderPrecision" | "expectedOrderYear" | "expectedOrderMonth" | "expectedOrderDay"
>;

/** 精度に合わせて受注予定時期の日付値を組み立てる（年のみなら 1/1、年月なら 1 日） */
export function composeExpectedOrderDate(values: ExpectedOrderParts): string | null {
  const { expectedOrderPrecision: precision } = values;
  if (precision === "unknown") return null;
  const year = values.expectedOrderYear.padStart(4, "0");
  if (!values.expectedOrderYear) return null;
  if (precision === "year") return `${year}-01-01`;
  const month = (values.expectedOrderMonth || "1").padStart(2, "0");
  if (precision === "month") return `${year}-${month}-01`;
  const day = (values.expectedOrderDay || "1").padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** DB に保存されている日付と精度からフォームの値へ分解する */
export function decomposeExpectedOrderDate(
  date: string | null | undefined,
  precision: string | null | undefined,
): ExpectedOrderParts {
  const resolved = (DATE_PRECISIONS as readonly string[]).includes(precision ?? "")
    ? (precision as ActivityFormValues["expectedOrderPrecision"])
    : "unknown";
  if (resolved === "unknown" || !date) {
    return {
      expectedOrderPrecision: "unknown",
      expectedOrderYear: "",
      expectedOrderMonth: "",
      expectedOrderDay: "",
    };
  }
  const [year, month, day] = date.split("-");
  return {
    expectedOrderPrecision: resolved,
    expectedOrderYear: year ?? "",
    expectedOrderMonth: resolved === "year" ? "" : String(Number(month)),
    expectedOrderDay: resolved === "day" ? String(Number(day)) : "",
  };
}

/** サーバー側で受け取る活動記録のペイロード */
export const activityPayloadSchema = z.object({
  contactNameId: z.string().uuid().nullable(),
  projectNameId: z.string().uuid().nullable(),
  lastContact: z.string().max(MAX_LENGTH.text),
  nextAction: z.string().max(MAX_LENGTH.text),
  nextActionDueDate: z
    .string()
    .refine((value) => isValidDateString(value), "日付の形式が正しくありません")
    .nullable(),
  expectedOrderDate: z
    .string()
    .refine((value) => isValidDateString(value), "日付の形式が正しくありません")
    .nullable(),
  expectedOrderDatePrecision: z.enum(DATE_PRECISIONS),
  status: z.enum(ACTIVITY_STATUSES),
  memo: z.string().max(MAX_LENGTH.memo),
  isDraft: z.boolean(),
});

export type ActivityPayload = z.infer<typeof activityPayloadSchema>;

/** フォームの値をサーバー送信用のペイロードに変換する */
export function toActivityPayload(values: ActivityFormValues): ActivityPayload {
  const expectedOrderDate = composeExpectedOrderDate(values);
  return {
    contactNameId: values.contactNameId || null,
    projectNameId: values.projectNameId || null,
    lastContact: values.lastContact.trim(),
    nextAction: values.nextAction.trim(),
    nextActionDueDate: values.nextActionDueDate ? values.nextActionDueDate : null,
    expectedOrderDate,
    expectedOrderDatePrecision: values.expectedOrderPrecision,
    status: values.status,
    memo: values.memo.trim(),
    isDraft: values.isDraft,
  };
}
