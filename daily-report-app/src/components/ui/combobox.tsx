"use client";

import * as React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Command } from "cmdk";
import { Check, ChevronsUpDown, Plus, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { inputClassName } from "@/components/ui/input";

export type ComboboxOption = { value: string; label: string };

/**
 * 検索できるプルダウン。
 * 候補にない値は「新規追加」から登録できる。
 */
export function Combobox({
  options,
  value,
  onChange,
  placeholder = "選択してください",
  searchPlaceholder = "検索…",
  emptyText = "候補が見つかりません",
  onCreate,
  createLabel = "新規追加",
  disabled = false,
  id,
  invalid = false,
  describedBy,
}: {
  options: ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  onCreate?: (name: string) => Promise<string | null>;
  createLabel?: string;
  disabled?: boolean;
  id?: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const listId = React.useId();
  const [creating, setCreating] = React.useState(false);

  const selected = options.find((option) => option.value === value);
  const trimmedQuery = query.trim();
  const canCreate =
    Boolean(onCreate) &&
    trimmedQuery.length > 0 &&
    !options.some((option) => option.label.trim().toLowerCase() === trimmedQuery.toLowerCase());

  async function handleCreate() {
    if (!onCreate || !trimmedQuery || creating) return;
    setCreating(true);
    try {
      const createdId = await onCreate(trimmedQuery);
      if (createdId) {
        onChange(createdId);
        setOpen(false);
        setQuery("");
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          disabled={disabled}
          className={cn(inputClassName, "items-center justify-between text-left font-normal")}
        >
          <span className={cn("truncate", !selected && "text-slate-400")}>
            {selected ? selected.label : placeholder}
          </span>
          <ChevronsUpDown className="ml-2 size-4 shrink-0 text-slate-400" aria-hidden="true" />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          id={listId}
          className="z-50 w-[var(--radix-popover-trigger-width)] min-w-[240px] overflow-hidden rounded-xl border border-line bg-white shadow-lg data-[state=open]:animate-in data-[state=open]:fade-in-0"
        >
          <Command shouldFilter className="w-full">
            <div className="border-b border-line px-3">
              <Command.Input
                value={query}
                onValueChange={setQuery}
                placeholder={searchPlaceholder}
                className="h-11 w-full bg-transparent text-[15px] outline-none placeholder:text-slate-400"
              />
            </div>
            <Command.List className="max-h-64 overflow-y-auto p-1.5">
              <Command.Empty className="px-3 py-6 text-center text-sm text-slate-500">
                {emptyText}
              </Command.Empty>
              {options.map((option) => (
                <Command.Item
                  key={option.value}
                  value={option.label}
                  onSelect={() => {
                    onChange(option.value);
                    setOpen(false);
                    setQuery("");
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-700 data-[selected=true]:bg-brand-50 data-[selected=true]:text-brand-800"
                >
                  <Check
                    className={cn("size-4", option.value === value ? "opacity-100" : "opacity-0")}
                    aria-hidden="true"
                  />
                  <span className="truncate">{option.label}</span>
                </Command.Item>
              ))}
            </Command.List>
            {canCreate ? (
              <div className="border-t border-line p-1.5">
                <button
                  type="button"
                  onClick={handleCreate}
                  disabled={creating}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 disabled:opacity-60"
                >
                  {creating ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Plus className="size-4" aria-hidden="true" />
                  )}
                  <span className="truncate">
                    「{trimmedQuery}」を{createLabel}
                  </span>
                </button>
              </div>
            ) : null}
          </Command>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
