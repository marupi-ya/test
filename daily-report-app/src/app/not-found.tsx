import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-surface px-5 text-center">
      <p className="text-sm font-bold text-brand-600">404</p>
      <h1 className="mt-2 text-xl font-bold text-slate-900">ページが見つかりません</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        お探しのページは削除されたか、アクセスする権限がありません。
      </p>
      <div className="mt-6 flex gap-2">
        <Button asChild>
          <Link href="/dashboard">ホームへ戻る</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/activities">活動確認へ</Link>
        </Button>
      </div>
    </main>
  );
}
