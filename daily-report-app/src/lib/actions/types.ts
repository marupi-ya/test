export type ActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  /** 入力欄ごとのエラー（該当欄の近くに表示する） */
  fieldErrors?: Record<string, string>;
};

export const IDLE_STATE: ActionState = { status: "idle" };

export function errorState(message: string, fieldErrors?: Record<string, string>): ActionState {
  return { status: "error", message, fieldErrors };
}

export function successState(message: string): ActionState {
  return { status: "success", message };
}

/** Zod のエラーを「項目名 -> メッセージ」に変換する */
export function toFieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}
