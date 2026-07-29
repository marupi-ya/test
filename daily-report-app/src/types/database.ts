import type { ActivityStatus, DatePrecision } from "@/lib/constants";

export type UserRole = "user" | "admin";

export type Profile = {
  id: string;
  email: string;
  display_name: string;
  role: UserRole;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
};

export type NameOption = {
  id: string;
  user_id: string;
  name: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ActivityRecord = {
  id: string;
  user_id: string;
  contact_name_id: string | null;
  project_name_id: string | null;
  contact_name_text: string;
  project_name_text: string;
  last_contact: string;
  next_action: string | null;
  next_action_due_date: string | null;
  expected_order_date: string | null;
  expected_order_date_precision: DatePrecision;
  status: ActivityStatus;
  memo: string | null;
  is_draft: boolean;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

/** 管理者画面で使う、担当者情報付きの活動記録 */
export type ActivityRecordWithOwner = ActivityRecord & {
  owner?: { id: string; display_name: string; email: string } | null;
};

export type ActivityRecordHistory = {
  id: string;
  activity_record_id: string;
  changed_by: string | null;
  action_type: "create" | "update" | "delete" | "restore";
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  created_at: string;
  changed_by_profile?: { display_name: string; email: string } | null;
};

export type AuditLog = {
  id: string;
  user_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  actor?: { display_name: string; email: string } | null;
};

export type AppSetting = {
  key: string;
  value: unknown;
  updated_at: string;
  updated_by: string | null;
};
