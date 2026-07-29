import * as React from "react";
import { cn } from "@/lib/utils";

export function Label({
  className,
  required,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label className={cn("block text-sm font-semibold text-slate-700", className)} {...props}>
      {children}
      {required ? (
        <span className="ml-1.5 rounded-md bg-rose-50 px-1.5 py-0.5 text-[11px] font-bold text-rose-600">
          必須
        </span>
      ) : (
        <span className="ml-1.5 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500">
          任意
        </span>
      )}
    </label>
  );
}

/** 入力欄の近くにエラーを日本語で表示する */
export function FieldError({ message, id }: { message?: string; id?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="flex items-start gap-1 text-sm font-medium text-rose-600">
      <span aria-hidden="true">⚠</span>
      <span>{message}</span>
    </p>
  );
}

export function FieldHint({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-slate-500">{children}</p>;
}

export function FormField({
  label,
  required,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  htmlFor?: string;
  error?: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor} required={required}>
        {label}
      </Label>
      {children}
      {hint ? <FieldHint>{hint}</FieldHint> : null}
      <FieldError message={error} id={htmlFor ? `${htmlFor}-error` : undefined} />
    </div>
  );
}

/** フォーム上部にまとめてエラーを表示する */
export function FormErrorSummary({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null;
  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
    >
      <p className="font-bold">入力内容をご確認ください</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5">
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </div>
  );
}
