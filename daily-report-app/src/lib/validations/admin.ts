import { z } from "zod";
import { emailSchema, passwordSchema } from "@/lib/validations/auth";

export const createUserSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, "氏名を入力してください")
      .max(100, "氏名は100文字以内で入力してください"),
    email: emailSchema,
    method: z.enum(["password", "invite"]),
    password: z.string().max(72).optional().or(z.literal("")),
    role: z.enum(["user", "admin"]),
  })
  .superRefine((values, ctx) => {
    if (values.method === "password") {
      const result = passwordSchema.safeParse(values.password ?? "");
      if (!result.success) {
        ctx.addIssue({
          code: "custom",
          path: ["password"],
          message: result.error.issues[0]?.message ?? "パスワードが正しくありません",
        });
      }
    }
  });
export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  userId: z.string().uuid(),
  displayName: z
    .string()
    .trim()
    .min(1, "氏名を入力してください")
    .max(100, "氏名は100文字以内で入力してください"),
  role: z.enum(["user", "admin"]),
});
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export const toggleUserActiveSchema = z.object({
  userId: z.string().uuid(),
  isActive: z.boolean(),
});

export const appSettingsSchema = z.object({
  adminCanEditRecords: z.boolean(),
  trashRetentionDays: z
    .number()
    .int("整数で入力してください")
    .min(1, "1日以上を指定してください")
    .max(365, "365日以内を指定してください"),
});
export type AppSettingsInput = z.infer<typeof appSettingsSchema>;
