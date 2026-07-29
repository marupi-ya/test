import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 8;

export const emailSchema = z
  .string()
  .min(1, "メールアドレスを入力してください")
  .max(255, "メールアドレスは255文字以内で入力してください")
  .email("メールアドレスの形式が正しくありません");

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `パスワードは${PASSWORD_MIN_LENGTH}文字以上で入力してください`)
  .max(72, "パスワードは72文字以内で入力してください");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "パスワードを入力してください").max(72),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    passwordConfirm: z.string().min(1, "確認用パスワードを入力してください"),
  })
  .refine((values) => values.password === values.passwordConfirm, {
    message: "パスワードが一致しません",
    path: ["passwordConfirm"],
  });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "現在のパスワードを入力してください"),
    password: passwordSchema,
    passwordConfirm: z.string().min(1, "確認用パスワードを入力してください"),
  })
  .refine((values) => values.password === values.passwordConfirm, {
    message: "パスワードが一致しません",
    path: ["passwordConfirm"],
  })
  .refine((values) => values.currentPassword !== values.password, {
    message: "現在のパスワードと異なるパスワードを設定してください",
    path: ["password"],
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const profileSchema = z.object({
  displayName: z
    .string()
    .min(1, "氏名を入力してください")
    .max(100, "氏名は100文字以内で入力してください"),
});
export type ProfileInput = z.infer<typeof profileSchema>;
