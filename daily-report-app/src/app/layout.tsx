import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "業務日報管理",
    template: "%s | 業務日報管理",
  },
  description: "担当案件の活動内容を記録・管理する業務日報管理アプリ",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2563eb",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="min-h-full bg-white text-slate-900 antialiased">
        {children}
        {/* 登録成功・更新成功・エラーをトースト通知する */}
        <Toaster position="top-center" richColors closeButton expand toastOptions={{ duration: 4000 }} />
      </body>
    </html>
  );
}
