"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Save, FileText, Eraser, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { FormField, FormErrorSummary } from "@/components/ui/form-field";
import { Card, CardContent } from "@/components/ui/card";
import { activityFormSchema, toActivityPayload, type ActivityFormValues } from "@/lib/validations/activity";
import { PRECISION_OPTIONS, STATUS_OPTIONS, MAX_LENGTH } from "@/lib/constants";
import { saveActivityAction } from "@/lib/actions/activities";
import { createNameOptionAction } from "@/lib/actions/master-data";
import { toSafeMessage } from "@/lib/utils";

const EMPTY_VALUES: ActivityFormValues = {
  contactNameId: "",
  projectNameId: "",
  lastContact: "",
  nextAction: "",
  nextActionDueDate: "",
  expectedOrderPrecision: "unknown",
  expectedOrderYear: "",
  expectedOrderMonth: "",
  expectedOrderDay: "",
  status: "not_started",
  memo: "",
  isDraft: false,
};

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 9 }, (_, index) => CURRENT_YEAR - 2 + index);
const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);
const DAYS = Array.from({ length: 31 }, (_, index) => index + 1);

export function ActivityForm({
  mode,
  recordId,
  defaultValues,
  contactOptions: initialContactOptions,
  projectOptions: initialProjectOptions,
  cancelHref = "/activities",
  detailBasePath = "/activities",
}: {
  mode: "create" | "edit";
  recordId?: string;
  defaultValues?: Partial<ActivityFormValues>;
  contactOptions: ComboboxOption[];
  projectOptions: ComboboxOption[];
  cancelHref?: string;
  /** 保存後に遷移する詳細画面のベースパス */
  detailBasePath?: string;
}) {
  const router = useRouter();
  const [contactOptions, setContactOptions] = React.useState(initialContactOptions);
  const [projectOptions, setProjectOptions] = React.useState(initialProjectOptions);
  const [submitting, setSubmitting] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const initialValues: ActivityFormValues = { ...EMPTY_VALUES, ...defaultValues };

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    setError,
    formState: { errors },
  } = useForm<ActivityFormValues>({
    resolver: zodResolver(activityFormSchema),
    defaultValues: initialValues,
    mode: "onBlur",
  });

  const precision = useWatch({ control, name: "expectedOrderPrecision" });

  async function handleCreateOption(kind: "contact" | "project", name: string) {
    const result = await createNameOptionAction({ kind, name });
    if (result.status !== "success" || !result.option) {
      toast.error(result.message ?? "候補を追加できませんでした");
      return null;
    }
    const option = { value: result.option.id, label: result.option.name };
    if (kind === "contact") setContactOptions((current) => [...current, option]);
    else setProjectOptions((current) => [...current, option]);
    toast.success(`「${result.option.name}」を候補に追加しました`);
    return option.value;
  }

  const onSubmit = async (values: ActivityFormValues) => {
    if (submitting) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const payload = toActivityPayload(values);
      const result = await saveActivityAction({ ...payload, id: recordId });

      if (result.status === "success") {
        toast.success(result.message ?? "保存しました");
        if (result.id) router.push(`${detailBasePath}/${result.id}`);
        else router.push(detailBasePath);
        router.refresh();
        return;
      }

      setServerError(result.message ?? "保存できませんでした");
      for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
        setError(field as keyof ActivityFormValues, { type: "server", message });
      }
      toast.error(result.message ?? "保存できませんでした");
    } catch (error) {
      const message = toSafeMessage(error, "保存できませんでした。時間をおいて再度お試しください。");
      setServerError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const submitWith = (draft: boolean) => {
    setValue("isDraft", draft, { shouldValidate: false });
    void handleSubmit(onSubmit)();
  };

  const errorMessages = Object.values(errors)
    .map((error) => (error && "message" in error ? String(error.message ?? "") : ""))
    .filter(Boolean);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submitWith(false);
      }}
      className="space-y-5"
      noValidate
    >
      <FormErrorSummary messages={serverError ? [serverError, ...errorMessages] : errorMessages} />

      <Card>
        <CardContent className="space-y-6">
          <FormField label="氏名" required htmlFor="contactNameId" error={errors.contactNameId?.message}
            hint="案件に関係する顧客担当者名などを選択します。候補にない場合は入力欄で検索して新規追加できます。">
            <Controller
              control={control}
              name="contactNameId"
              render={({ field }) => (
                <Combobox
                  id="contactNameId"
                  options={contactOptions}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="氏名を選択してください"
                  searchPlaceholder="氏名を検索…"
                  emptyText="候補がありません"
                  invalid={Boolean(errors.contactNameId)}
                  onCreate={(name) => handleCreateOption("contact", name)}
                />
              )}
            />
          </FormField>

          <FormField label="案件名" required htmlFor="projectNameId" error={errors.projectNameId?.message}
            hint="候補にない場合は入力欄で検索して新規追加できます。">
            <Controller
              control={control}
              name="projectNameId"
              render={({ field }) => (
                <Combobox
                  id="projectNameId"
                  options={projectOptions}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="案件名を選択してください"
                  searchPlaceholder="案件名を検索…"
                  emptyText="候補がありません"
                  invalid={Boolean(errors.projectNameId)}
                  onCreate={(name) => handleCreateOption("project", name)}
                />
              )}
            />
          </FormField>

          <FormField
            label="最終コンタクト"
            required
            htmlFor="lastContact"
            error={errors.lastContact?.message}
            hint={`最後に行った対応内容を入力します。（例）7月29日に担当者へ電話。社内確認後、来週中に回答予定。（${MAX_LENGTH.text}文字以内）`}
          >
            <Textarea
              id="lastContact"
              rows={4}
              placeholder="例）7月29日に担当者へ電話。社内確認後、来週中に回答予定。"
              aria-invalid={Boolean(errors.lastContact)}
              {...register("lastContact")}
            />
          </FormField>

          <FormField
            label="NEXTアクション"
            htmlFor="nextAction"
            error={errors.nextAction?.message}
            hint="次に行う対応内容を入力します。（例）8月2日までに見積書を送付する。"
          >
            <Textarea
              id="nextAction"
              rows={3}
              placeholder="例）8月2日までに見積書を送付する。"
              aria-invalid={Boolean(errors.nextAction)}
              {...register("nextAction")}
            />
          </FormField>

          <FormField
            label="NEXTアクション期限"
            htmlFor="nextActionDueDate"
            error={errors.nextActionDueDate?.message}
            hint="期限が未定の場合は空欄のままで登録できます。"
          >
            <Input
              id="nextActionDueDate"
              type="date"
              className="max-w-[240px]"
              aria-invalid={Boolean(errors.nextActionDueDate)}
              {...register("nextActionDueDate")}
            />
          </FormField>

          <fieldset className="space-y-2">
            <legend className="block text-sm font-semibold text-slate-700">
              受注予定時期
              <span className="ml-1.5 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500">
                任意
              </span>
            </legend>
            <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
              <div>
                <label htmlFor="expectedOrderPrecision" className="sr-only">
                  受注予定時期の精度
                </label>
                <NativeSelect id="expectedOrderPrecision" {...register("expectedOrderPrecision")}>
                  {PRECISION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              {precision !== "unknown" ? (
                <div className="flex flex-wrap items-start gap-2">
                  <div>
                    <label htmlFor="expectedOrderYear" className="sr-only">
                      受注予定年
                    </label>
                    <NativeSelect
                      id="expectedOrderYear"
                      className="w-[120px]"
                      aria-invalid={Boolean(errors.expectedOrderYear)}
                      {...register("expectedOrderYear")}
                    >
                      <option value="">年</option>
                      {YEARS.map((year) => (
                        <option key={year} value={year}>
                          {year}年
                        </option>
                      ))}
                    </NativeSelect>
                  </div>
                  {precision !== "year" ? (
                    <div>
                      <label htmlFor="expectedOrderMonth" className="sr-only">
                        受注予定月
                      </label>
                      <NativeSelect
                        id="expectedOrderMonth"
                        className="w-[100px]"
                        aria-invalid={Boolean(errors.expectedOrderMonth)}
                        {...register("expectedOrderMonth")}
                      >
                        <option value="">月</option>
                        {MONTHS.map((month) => (
                          <option key={month} value={month}>
                            {month}月
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                  ) : null}
                  {precision === "day" ? (
                    <div>
                      <label htmlFor="expectedOrderDay" className="sr-only">
                        受注予定日
                      </label>
                      <NativeSelect
                        id="expectedOrderDay"
                        className="w-[100px]"
                        aria-invalid={Boolean(errors.expectedOrderDay)}
                        {...register("expectedOrderDay")}
                      >
                        <option value="">日</option>
                        {DAYS.map((day) => (
                          <option key={day} value={day}>
                            {day}日
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="self-center text-sm text-slate-500">
                  具体的な時期が決まっていない場合は「未定」のままで登録できます。
                </p>
              )}
            </div>
            {errors.expectedOrderYear?.message ||
            errors.expectedOrderMonth?.message ||
            errors.expectedOrderDay?.message ? (
              <p role="alert" className="text-sm font-medium text-rose-600">
                ⚠{" "}
                {errors.expectedOrderYear?.message ??
                  errors.expectedOrderMonth?.message ??
                  errors.expectedOrderDay?.message}
              </p>
            ) : null}
          </fieldset>

          <FormField label="対応状況" required htmlFor="status" error={errors.status?.message}>
            <NativeSelect id="status" className="max-w-[240px]" {...register("status")}>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </NativeSelect>
          </FormField>

          <FormField
            label="補足メモ"
            htmlFor="memo"
            error={errors.memo?.message}
            hint={`補足情報があれば入力してください。（${MAX_LENGTH.memo}文字以内）`}
          >
            <Textarea id="memo" rows={3} aria-invalid={Boolean(errors.memo)} {...register("memo")} />
          </FormField>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <Button type="submit" size="lg" loading={submitting} disabled={submitting}>
          <Save aria-hidden="true" />
          {mode === "create" ? "登録" : "更新"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          disabled={submitting}
          onClick={() => submitWith(true)}
        >
          <FileText aria-hidden="true" />
          下書き保存
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          disabled={submitting}
          onClick={() => {
            reset(mode === "create" ? EMPTY_VALUES : initialValues);
            setServerError(null);
            toast.info("入力内容をクリアしました");
          }}
        >
          <Eraser aria-hidden="true" />
          入力内容をクリア
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          disabled={submitting}
          onClick={() => router.push(cancelHref)}
          className="sm:ml-auto"
        >
          <X aria-hidden="true" />
          キャンセル
        </Button>
      </div>
    </form>
  );
}
