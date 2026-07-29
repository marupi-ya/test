# test

このリポジトリには 2 つの独立したプロジェクトが含まれています。

| ディレクトリ | 内容 |
| --- | --- |
| `daily-report-app/` | **業務日報管理アプリ**（Next.js + TypeScript + Supabase）。担当者ごとの活動記録の登録・検索・管理、権限制御、ファイル出力に対応しています。詳しくは [daily-report-app/README.md](./daily-report-app/README.md) を参照してください。 |
| `index.html` / `juku.html` / `subjects.html` / `css/` / `js/` / `pages/` | 既存の受験生向け学習サイト（静的 HTML）。今回の追加では変更していません。 |

## 業務日報管理アプリのはじめかた

```bash
cd daily-report-app
npm install
cp .env.example .env.local   # Supabase の情報を設定
npm run dev
```

セットアップ手順（Supabase プロジェクトの作成、SQL マイグレーション、管理者アカウントの作成、
Vercel へのデプロイ）は [daily-report-app/README.md](./daily-report-app/README.md) に記載しています。
