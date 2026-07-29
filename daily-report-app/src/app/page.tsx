import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardList, ShieldCheck, FileSpreadsheet, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSessionContext } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";

const FEATURES = [
  {
    icon: ClipboardList,
    title: "活動記録をかんたんに登録",
    body: "氏名・案件名はプルダウンから選択。下書き保存にも対応しています。",
  },
  {
    icon: Search,
    title: "すばやく検索・絞り込み",
    body: "フリーワード、対応状況、期間、期限などから目的の記録を探せます。",
  },
  {
    icon: FileSpreadsheet,
    title: "Excel / CSV / JSON / TXT 出力",
    body: "条件を指定して、必要な記録だけをダウンロードできます。",
  },
  {
    icon: ShieldCheck,
    title: "担当者ごとにデータを分離",
    body: "Row Level Security により、他の担当者の記録は参照できません。",
  },
];

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if (isSupabaseConfigured()) {
    const context = await getSessionContext();
    if (context?.profile.is_active) {
      redirect(context.profile.role === "admin" ? "/admin" : "/dashboard");
    }
  }

  return (
    <main className="min-h-dvh bg-white">
      <div className="mx-auto flex max-w-5xl flex-col px-5 py-10 sm:px-8 sm:py-16">
        <header className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <span className="flex size-9 items-center justify-center rounded-xl bg-brand-600 text-white">
              日
            </span>
            業務日報管理
          </span>
          <Button asChild variant="secondary" size="sm">
            <Link href="/login">ログイン</Link>
          </Button>
        </header>

        <section className="mt-14 max-w-2xl sm:mt-20">
          <h1 className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
            担当案件の活動を、
            <br />
            シンプルに記録・管理する。
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-600">
            日々の活動内容、次のアクション、受注予定時期をひとつの画面で管理できます。
            記録はすべてデータベースに保存され、再ログイン後もいつでも確認できます。
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/login">担当者としてログイン</Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link href="/admin/login">管理者ログイン</Link>
            </Button>
          </div>
        </section>

        <section className="mt-16 grid gap-4 sm:grid-cols-2">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
            >
              <feature.icon className="size-6 text-brand-600" aria-hidden="true" />
              <h2 className="mt-3 text-base font-bold text-slate-900">{feature.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{feature.body}</p>
            </div>
          ))}
        </section>

        <footer className="mt-16 border-t border-line pt-6 text-sm text-slate-500">
          アカウントの発行は管理者へご依頼ください。
        </footer>
      </div>
    </main>
  );
}
