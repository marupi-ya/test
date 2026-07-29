import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 一覧表示用に文字列を一定文字数で切り詰める */
export function truncate(value: string | null | undefined, max = 40): string {
  if (!value) return "";
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= max) return normalized;
  return `${normalized.slice(0, max)}…`;
}

/** 予期しない例外から画面表示用の安全なメッセージを作る（機密情報を含めない） */
export function toSafeMessage(error: unknown, fallback = "処理に失敗しました。時間をおいて再度お試しください。"): string {
  if (typeof error === "string" && error.length > 0 && error.length < 200) return error;
  if (error instanceof Error && error.message && error.message.length < 200) {
    return error.message;
  }
  return fallback;
}
