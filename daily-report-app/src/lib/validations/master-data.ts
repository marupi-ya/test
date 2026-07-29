import { z } from "zod";
import { MAX_LENGTH } from "@/lib/constants";

export const OPTION_KINDS = ["contact", "project"] as const;
export type OptionKind = (typeof OPTION_KINDS)[number];

export const OPTION_KIND_LABELS: Record<OptionKind, string> = {
  contact: "氏名",
  project: "案件名",
};

export const nameOptionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "名称を入力してください")
    .max(MAX_LENGTH.name, `名称は${MAX_LENGTH.name}文字以内で入力してください`),
});
export type NameOptionInput = z.infer<typeof nameOptionSchema>;

export const nameOptionMutationSchema = z.object({
  kind: z.enum(OPTION_KINDS),
  name: z
    .string()
    .trim()
    .min(1, "名称を入力してください")
    .max(MAX_LENGTH.name, `名称は${MAX_LENGTH.name}文字以内で入力してください`),
});
