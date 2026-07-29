"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";

/** 予期しないエラーの画面。エラーメッセージに機密情報は表示しない。 */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-surface px-5 text-center">
      <h1 className="text-xl font-bold text-slate-900">エラーが発生しました</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        処理中に問題が発生しました。時間をおいて再度お試しください。解決しない場合は管理者へお問い合わせください。
      </p>
      <div className="mt-6 flex gap-2">
        <Button onClick={reset}>再読み込み</Button>
        <Button asChild variant="secondary">
          <a href="/dashboard">ホームへ戻る</a>
        </Button>
      </div>
    </main>
  );
}
