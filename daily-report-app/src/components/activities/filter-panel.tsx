"use client";

import * as React from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { SORT_OPTIONS, STATUS_OPTIONS } from "@/lib/constants";
import type { ActivityFilters } from "@/lib/activities/filters";

type SelectOption = { value: string; label: string };

/**
 * 検索・絞り込みパネル。
 * `method="get"` のフォームなので、JavaScript が動かない環境でも検索できる。
 */
export function ActivityFilterPanel({
  action,
  filters,
  contactOptions,
  projectOptions,
  userOptions,
  hasFilters,
  variant = "user",
}: {
  action: string;
  filters: ActivityFilters;
  contactOptions?: SelectOption[];
  projectOptions?: SelectOption[];
  userOptions?: SelectOption[];
  hasFilters: boolean;
  variant?: "user" | "admin";
}) {
  const [open, setOpen] = React.useState(hasFilters);

  return (
    <Card className="mb-5">
      <form method="get" action={action} className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="q" className="sr-only">
              フリーワード検索
            </label>
            <Input
              id="q"
              name="q"
              defaultValue={filters.q}
              placeholder="氏名・案件名・最終コンタクト・NEXTアクション・メモを検索"
              className="pl-10"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" className="flex-1 sm:flex-none">
              検索
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen((current) => !current)}
              aria-expanded={open}
              aria-controls="detail-filters"
            >
              <SlidersHorizontal aria-hidden="true" />
              詳細条件
            </Button>
          </div>
        </div>

        <div id="detail-filters" hidden={!open} className="mt-4 space-y-4 border-t border-line pt-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {variant === "admin" && userOptions ? (
              <>
                <Field label="担当者" htmlFor="userId">
                  <NativeSelect id="userId" name="userId" defaultValue={filters.userIds[0] ?? ""}>
                    <option value="">すべての担当者</option>
                    {userOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field label="担当者メールアドレス" htmlFor="userEmail">
                  <Input
                    id="userEmail"
                    name="userEmail"
                    defaultValue={filters.userEmail}
                    placeholder="部分一致で検索"
                  />
                </Field>
                <Field label="氏名" htmlFor="contactName">
                  <Input
                    id="contactName"
                    name="contactName"
                    defaultValue={filters.contactName}
                    placeholder="部分一致で検索"
                  />
                </Field>
                <Field label="案件名" htmlFor="projectName">
                  <Input
                    id="projectName"
                    name="projectName"
                    defaultValue={filters.projectName}
                    placeholder="部分一致で検索"
                  />
                </Field>
              </>
            ) : (
              <>
                <Field label="氏名" htmlFor="contactId">
                  <NativeSelect id="contactId" name="contactId" defaultValue={filters.contactId}>
                    <option value="">すべて</option>
                    {(contactOptions ?? []).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field label="案件名" htmlFor="projectId">
                  <NativeSelect id="projectId" name="projectId" defaultValue={filters.projectId}>
                    <option value="">すべて</option>
                    {(projectOptions ?? []).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              </>
            )}

            <Field label="下書き / 登録済み" htmlFor="draft">
              <NativeSelect id="draft" name="draft" defaultValue={filters.draft}>
                <option value="all">すべて</option>
                <option value="submitted">登録済みのみ</option>
                <option value="draft">下書きのみ</option>
              </NativeSelect>
            </Field>

            {variant === "admin" ? (
              <Field label="削除済みデータ" htmlFor="deleted">
                <NativeSelect id="deleted" name="deleted" defaultValue={filters.deleted}>
                  <option value="active">通常の記録を表示</option>
                  <option value="deleted">削除済みの記録を表示</option>
                </NativeSelect>
              </Field>
            ) : null}

            <Field label="並び替え" htmlFor="sort">
              <NativeSelect id="sort" name="sort" defaultValue={filters.sort}>
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-slate-700">対応状況</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {STATUS_OPTIONS.map((option) => (
                <label key={option.value} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="status"
                    value={option.value}
                    defaultChecked={filters.statuses.includes(option.value)}
                    className="size-4 rounded border-slate-300 text-brand-600 focus-visible:outline-brand-600"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <DateRange label="登録日" from="createdFrom" to="createdTo" filters={filters} />
            <DateRange label="更新日" from="updatedFrom" to="updatedTo" filters={filters} />
            <DateRange label="NEXTアクション期限" from="dueFrom" to="dueTo" filters={filters} />
            <DateRange label="受注予定時期" from="expectedFrom" to="expectedTo" filters={filters} />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="submit">この条件で検索</Button>
            <Button asChild variant="ghost">
              <Link href={action}>
                <X aria-hidden="true" />
                条件をクリア
              </Link>
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-slate-700">
        {label}
      </label>
      {children}
    </div>
  );
}

function DateRange({
  label,
  from,
  to,
  filters,
}: {
  label: string;
  from: keyof ActivityFilters;
  to: keyof ActivityFilters;
  filters: ActivityFilters;
}) {
  return (
    <div className="space-y-1.5">
      <span className="block text-sm font-semibold text-slate-700">{label}</span>
      <div className="flex items-center gap-2">
        <label htmlFor={String(from)} className="sr-only">{`${label}（開始）`}</label>
        <Input id={String(from)} name={String(from)} type="date" defaultValue={String(filters[from] ?? "")} />
        <span className="text-slate-400">〜</span>
        <label htmlFor={String(to)} className="sr-only">{`${label}（終了）`}</label>
        <Input id={String(to)} name={String(to)} type="date" defaultValue={String(filters[to] ?? "")} />
      </div>
    </div>
  );
}
