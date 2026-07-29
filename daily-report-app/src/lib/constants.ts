/** 対応状況 */
export const ACTIVITY_STATUSES = [
  "not_started",
  "in_progress",
  "waiting_customer",
  "internal_review",
  "completed",
  "on_hold",
  "lost",
] as const;

export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number];

export const STATUS_LABELS: Record<ActivityStatus, string> = {
  not_started: "未対応",
  in_progress: "対応中",
  waiting_customer: "先方回答待ち",
  internal_review: "社内確認中",
  completed: "完了",
  on_hold: "保留",
  lost: "失注",
};

/**
 * バッジの配色。
 * 色だけに依存しないよう、ラベル文字と記号（先頭マーク）を必ず併記する。
 */
export const STATUS_BADGE_CLASSES: Record<ActivityStatus, string> = {
  not_started: "bg-slate-100 text-slate-700 border-slate-300",
  in_progress: "bg-blue-50 text-blue-700 border-blue-300",
  waiting_customer: "bg-amber-50 text-amber-800 border-amber-300",
  internal_review: "bg-violet-50 text-violet-700 border-violet-300",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-300",
  on_hold: "bg-orange-50 text-orange-800 border-orange-300",
  lost: "bg-rose-50 text-rose-700 border-rose-300",
};

export const STATUS_OPTIONS = ACTIVITY_STATUSES.map((value) => ({
  value,
  label: STATUS_LABELS[value],
}));

export function statusLabel(value: string | null | undefined): string {
  if (!value) return "";
  return STATUS_LABELS[value as ActivityStatus] ?? value;
}

/** 受注予定時期の精度 */
export const DATE_PRECISIONS = ["year", "month", "day", "unknown"] as const;
export type DatePrecision = (typeof DATE_PRECISIONS)[number];

export const PRECISION_LABELS: Record<DatePrecision, string> = {
  year: "年のみ",
  month: "年・月",
  day: "年・月・日",
  unknown: "未定",
};

export const PRECISION_OPTIONS = DATE_PRECISIONS.map((value) => ({
  value,
  label: PRECISION_LABELS[value],
}));

/** 操作履歴の種別 */
export const AUDIT_ACTIONS = {
  login: "ログイン",
  logout: "ログアウト",
  password_change: "パスワード変更",
  password_reset_request: "パスワード再設定申請",
  activity_create: "活動記録の登録",
  activity_update: "活動記録の編集",
  activity_delete: "活動記録の削除",
  activity_restore: "活動記録の復元",
  export: "データ出力",
  option_create: "プルダウン候補の追加",
  option_update: "プルダウン候補の編集",
  option_reorder: "プルダウン候補の並び替え",
  user_create: "担当者アカウントの作成",
  user_update: "担当者情報の編集",
  user_deactivate: "担当者アカウントの利用停止",
  user_activate: "担当者アカウントの再有効化",
  settings_update: "システム設定の変更",
} as const;

export type AuditAction = keyof typeof AUDIT_ACTIONS;

export function auditActionLabel(action: string): string {
  return (AUDIT_ACTIONS as Record<string, string>)[action] ?? action;
}

export const HISTORY_ACTION_LABELS: Record<string, string> = {
  create: "登録",
  update: "編集",
  delete: "削除",
  restore: "復元",
};

/** 一覧の並び替え */
export const SORT_OPTIONS = [
  { value: "created_desc", label: "登録日が新しい順" },
  { value: "created_asc", label: "登録日が古い順" },
  { value: "updated_desc", label: "更新日が新しい順" },
  { value: "due_asc", label: "NEXTアクション期限が近い順" },
  { value: "expected_asc", label: "受注予定時期が近い順" },
  { value: "project_asc", label: "案件名順" },
] as const;

export type SortKey = (typeof SORT_OPTIONS)[number]["value"];

export const PAGE_SIZE = 20;

/** 入力文字数の上限 */
export const MAX_LENGTH = {
  name: 100,
  text: 2000,
  memo: 4000,
} as const;

/** システム設定キー */
export const SETTING_KEYS = {
  adminCanEditRecords: "admin_can_edit_records",
  trashRetentionDays: "trash_retention_days",
} as const;
