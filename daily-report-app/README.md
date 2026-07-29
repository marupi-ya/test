# 業務日報管理アプリ

各担当者が、自分の担当案件に関する活動内容を記録・管理する業務日報管理アプリです。
担当者ごとにアカウントを発行し、メールアドレスとパスワードでログインします。
活動記録はデータベースに保存され、再ログイン後もいつでも確認できます。

一般担当者は**自分が登録したデータだけ**を閲覧・編集でき、管理者は全担当者の記録を確認・出力できます。
データの分離は画面表示だけでなく、サーバー側の検証と Supabase の Row Level Security（RLS）の
二重で保証しています。

---

## 目次

1. [主な機能](#主な機能)
2. [使用技術](#使用技術)
3. [必要な環境](#必要な環境)
4. [インストール方法](#インストール方法)
5. [Supabase プロジェクトの作成](#supabase-プロジェクトの作成)
6. [環境変数の設定](#環境変数の設定)
7. [SQL マイグレーションの実行](#sql-マイグレーションの実行)
8. [管理者アカウントの作成](#管理者アカウントの作成)
9. [一般担当者の作成](#一般担当者の作成)
10. [開発サーバーの起動](#開発サーバーの起動)
11. [テストの実行](#テストの実行)
12. [Vercel へのデプロイ](#vercel-へのデプロイ)
13. [データ出力機能](#データ出力機能)
14. [セキュリティ上の注意事項](#セキュリティ上の注意事項)
15. [ディレクトリ構成](#ディレクトリ構成)
16. [データベース構成](#データベース構成)
17. [技術選定で変更した点](#技術選定で変更した点)
18. [今後追加できる機能](#今後追加できる機能)

---

## 主な機能

### 一般担当者

| 機能 | 画面 |
| --- | --- |
| メールアドレス／パスワードによるログイン | `/login` |
| ホーム（件数サマリー・期限アラート・最近の更新） | `/dashboard` |
| 活動記録の登録（下書き保存対応） | `/activities/new` |
| 活動記録の一覧・検索・絞り込み・並び替え | `/activities` |
| 活動記録の詳細・変更履歴 | `/activities/[id]` |
| 活動記録の編集 | `/activities/[id]/edit` |
| 活動記録の削除（確認ダイアログ＋論理削除） | 詳細画面 |
| 氏名候補・案件名候補の管理（追加／名称変更／並び替え／利用停止／再有効化） | `/master-data` |
| 自分の記録のファイル出力（Excel／CSV／JSON／TXT） | `/export` |
| プロフィール確認・パスワード変更・自分の操作履歴 | `/settings` |

### 管理者

| 機能 | 画面 |
| --- | --- |
| 管理者専用ログイン | `/admin/login` |
| 管理者ホーム（担当者数・全件数・期限超過・担当者別集計） | `/admin` |
| 全活動記録の確認・検索（担当者／メールアドレス／氏名／案件名／状況／期間／フリーワード） | `/admin/activities` |
| 担当者管理（作成・編集・利用停止・再有効化・最終ログイン確認） | `/admin/users` |
| 全担当者・担当者指定・期間指定でのファイル出力 | `/admin/export` |
| 操作履歴の確認 | `/admin/audit-logs` |
| システム設定（管理者の編集可否・削除データ保持日数） | `/admin/settings` |

### 共通

- パスワード再設定（`/forgot-password` → メール → `/reset-password`）
- ログイン状態の保持、セッション切れの検知、利用停止アカウントのログイン拒否
- パソコンではサイドメニュー、スマートフォンではハンバーガーメニュー
- 登録・更新・エラーのトースト通知、ローディング表示、二重送信防止

---

## 使用技術

| 分類 | 採用技術 |
| --- | --- |
| フレームワーク | Next.js 16（App Router / Server Actions / Proxy） |
| 言語 | TypeScript 5 |
| スタイル | Tailwind CSS v4 |
| UI | shadcn/ui スタイルの自作コンポーネント（Radix UI ベース）、lucide-react、sonner |
| 認証 | Supabase Authentication（メール＋パスワード） |
| データベース | Supabase PostgreSQL（Row Level Security 有効） |
| フォーム | React Hook Form |
| バリデーション | Zod（クライアント／サーバーの両方で検証） |
| Excel 出力 | ExcelJS |
| テスト | Vitest（単体・結合）、Playwright（E2E） |
| デプロイ | Vercel |

---

## 必要な環境

- Node.js 20 以上（推奨 22 以上）
- npm 10 以上
- Supabase アカウント（無料プランで動作します）

---

## インストール方法

```bash
git clone <このリポジトリの URL>
cd daily-report-app
npm install
```

---

## Supabase プロジェクトの作成

1. [Supabase](https://supabase.com/) にログインし、「New project」でプロジェクトを作成します。
2. リージョンは `Northeast Asia (Tokyo)` を推奨します。
3. データベースのパスワードは安全な場所に保管してください。
4. プロジェクト作成後、**Project Settings > API** から次の値を控えます。
   - `Project URL`
   - `anon public` キー
   - `service_role` キー（**秘密情報**）
5. **Authentication > Providers > Email** を開き、`Email` を有効にします。
   - 管理者が担当者アカウントを発行する運用のため、**「Allow new users to sign up」は無効**にすることを推奨します。
   - 初期パスワードを管理者が設定する運用にする場合は「Confirm email」を無効にしても構いません。
6. **Authentication > URL Configuration** で以下を設定します。
   - `Site URL`: `http://localhost:3000`（本番は Vercel の URL）
   - `Redirect URLs`: `http://localhost:3000/auth/callback` と `https://<本番ドメイン>/auth/callback`

---

## 環境変数の設定

`.env.example` をコピーして `.env.local` を作成します。

```bash
cp .env.example .env.local
```

| 変数名 | 説明 | 公開範囲 |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase の Project URL | ブラウザに公開される |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon（公開）キー | ブラウザに公開される |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role キー | **サーバー専用・絶対に公開しない** |
| `NEXT_PUBLIC_APP_URL` | アプリの公開 URL（メールのリンク生成に使用） | ブラウザに公開される |

> **Service Role Key はクライアント側で絶対に使用しないでください。**
> 本アプリでは `src/lib/supabase/admin.ts` のみで使用し、このファイルは `server-only` により
> クライアントバンドルへの混入を防いでいます。用途は「管理者による担当者アカウント作成」だけです。

---

## SQL マイグレーションの実行

`supabase/migrations/` の SQL を **番号順に** 実行します。

### 方法 A: Supabase ダッシュボード（最も簡単）

1. Supabase の **SQL Editor** を開きます。
2. 次のファイルの内容を順に貼り付けて実行します。
   1. `supabase/migrations/0001_initial_schema.sql` … テーブル・インデックス・制約
   2. `supabase/migrations/0002_functions_and_triggers.sql` … 関数・トリガー・集計ビュー
   3. `supabase/migrations/0003_rls_policies.sql` … RLS ポリシー
   4. `supabase/migrations/0004_admin_helpers.sql` … 管理者用ヘルパー関数
3. **Database > Tables** で 7 つのテーブルが作成され、RLS が「Enabled」になっていることを確認します。

### 方法 B: Supabase CLI

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

---

## 管理者アカウントの作成

管理者権限はクライアントからは付与できません（DB トリガーで防止しています）。
次のいずれかの方法で付与します。

### 手順 1: アカウントを作成する

Supabase ダッシュボードの **Authentication > Users > Add user** から、
メールアドレスとパスワードを指定してユーザーを作成します（`Auto Confirm User` を有効に）。
作成と同時に `profiles` に一般担当者として登録されます。

### 手順 2: 管理者へ昇格する

Supabase の **SQL Editor** で次を実行します。

```sql
select public.promote_to_admin('admin@example.com');
```

> この関数は service_role キーまたは SQL Editor / psql からのみ実行できます。
> 通常のログインユーザーが実行しても拒否されます。

以下でも同じことができます。

```sql
update public.profiles set role = 'admin', is_active = true
 where lower(email) = lower('admin@example.com');
```

管理者アカウントができたら、以降は `/admin/login` からログインし、
**担当者管理**画面で他の管理者・担当者を作成できます。

---

## 一般担当者の作成

### 管理者画面から作成する（推奨）

1. `/admin/login` から管理者でログインします。
2. **担当者管理 > 担当者を追加** を開きます。
3. 氏名・メールアドレスを入力し、次のいずれかを選びます。
   - **初期パスワードを設定する**: その場でログインできるアカウントを作成します。
   - **招待メールを送信する**: 担当者自身がパスワードを設定します。
4. 権限（一般担当者／管理者）を選んで作成します。

> この機能は `SUPABASE_SERVICE_ROLE_KEY` が設定されている場合のみ利用できます。

### Supabase ダッシュボードから作成する

**Authentication > Users > Add user** で作成すると、トリガーにより自動的に
`profiles` へ一般担当者として登録されます。

---

## 開発サーバーの起動

```bash
npm run dev
```

http://localhost:3000 を開きます。

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバーを起動 |
| `npm run build` | 本番ビルド |
| `npm run start` | 本番ビルドの起動 |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript の型チェック |

---

## テストの実行

### 単体テスト（Vitest）

Supabase の設定なしで実行できます。

```bash
npm run test
```

- 入力バリデーション（必須項目・文字数・日付の妥当性・パスワード最低文字数など）
- 日本時間（Asia/Tokyo）での日付・日時変換
- 検索条件の解析とクエリ組み立て
- Excel／CSV／JSON／TXT 出力（BOM、エスケープ、見出しの太字、オートフィルター、列幅）

### 結合テスト（RLS / データ分離）

実際の Supabase プロジェクトに対して、データ分離を検証します。
`.env.local` に 3 つの Supabase 環境変数が設定されている場合のみ実行され、
未設定の場合は自動的にスキップされます。

```bash
npm run test:integration
```

検証内容:

- 未ログインでは活動記録を取得できない
- 一般担当者は自分の記録だけを閲覧・編集できる
- 他人の記録・プルダウン候補は取得できない
- 他人名義での登録ができない
- 一般担当者は自分を管理者に昇格できない
- 管理者は全担当者の記録を閲覧できる
- 初期設定では管理者も他人の記録を編集できない（設定を有効にすると編集できる）
- 利用停止ユーザーはデータを登録できない
- 変更履歴が自動生成される

> テスト用のアカウントとデータは実行のたびに自動作成・自動削除されます。
> **本番プロジェクトでは実行しないでください。**

### E2E テスト（Playwright）

```bash
npx playwright install chromium   # 初回のみ
npm run test:e2e
```

- `tests/e2e/guards.spec.ts` … 未ログインでの保護ページ・API アクセス制限、ログイン画面の表示、
  パスワードの表示切り替え、担当者用と管理者用のログイン画面の分離。
  **Supabase の設定なしで実行できます**（デスクトップとスマートフォンの 2 画面幅で検証）。
- `tests/e2e/activities.spec.ts` … 活動記録の登録・編集・検索・削除、4 形式のファイル出力、
  プルダウン候補の管理、管理者ログインの権限チェック、利用停止アカウントのログイン拒否。
  以下の環境変数を設定した場合に実行されます（未設定ならスキップ）。

```bash
E2E_USER_EMAIL=user@example.com
E2E_USER_PASSWORD=********
E2E_ADMIN_EMAIL=admin@example.com
E2E_ADMIN_PASSWORD=********
E2E_INACTIVE_EMAIL=inactive@example.com
E2E_INACTIVE_PASSWORD=********
```

### すべてまとめて実行

```bash
npm run test:all
```

---

## Vercel へのデプロイ

1. リポジトリを GitHub などに push します。
2. Vercel で **Add New > Project** からリポジトリをインポートします。
3. このアプリがリポジトリのサブディレクトリにある場合は、**Root Directory** に
   `daily-report-app` を指定します。
4. **Environment Variables** に次を登録します（Production / Preview / Development すべて）。

   | Key | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase の Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon キー |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role キー |
   | `NEXT_PUBLIC_APP_URL` | `https://<デプロイ後のドメイン>` |

5. Deploy を実行します。
6. デプロイ完了後、Supabase の **Authentication > URL Configuration** に
   本番 URL（`Site URL`）と `https://<本番ドメイン>/auth/callback`（`Redirect URLs`）を追加します。
7. `NEXT_PUBLIC_APP_URL` を本番 URL に更新して再デプロイします。

> 本番環境は HTTPS を前提としています。Vercel では既定で HTTPS になります。
> セッション Cookie は Supabase SSR により `HttpOnly` / `Secure` / `SameSite=Lax` で発行されます。

---

## データ出力機能

### 対応形式

| 形式 | 拡張子 | 特徴 |
| --- | --- | --- |
| Excel | `.xlsx` | 見出し行を太字・背景色付きで固定、オートフィルター、列幅調整、折り返し表示 |
| CSV | `.csv` | UTF-8 BOM 付き（Excel で開いても文字化けしません）、カンマ・改行・引用符をエスケープ |
| JSON | `.json` | 出力日時・件数・レコード配列を含む構造化データ |
| TXT | `.txt` | UTF-8 BOM 付きの読みやすい一覧形式 |

### 出力対象の指定

- すべての記録／期間指定（登録日）／案件名指定／氏名指定／対応状況指定／下書き・登録済み
- 活動確認画面の「この条件で出力」から、**現在の検索結果をそのまま**出力できます
- ダウンロード前に「対象となる活動記録：35件」のように件数を表示します

### 出力項目

担当者名、担当者メールアドレス、氏名、案件名、最終コンタクト、NEXTアクション、
NEXTアクション期限、受注予定時期、受注予定時期の精度、対応状況、補足メモ、
下書き／登録済み、登録日時、更新日時

### ファイル名

`activity_records_<担当者名>_<出力日時>.<拡張子>`（例: `activity_records_山田太郎_20260729_1430.xlsx`）

### 管理者の Excel 出力

次の 3 シートを含みます。

1. **全活動記録** … 全担当者の活動記録
2. **担当者別集計** … 担当者名／メールアドレス／活動記録件数／今月の登録件数／最終更新日時／期限超過件数
3. **対応状況別集計** … 対応状況ごとの件数

出力ファイルにパスワードや認証情報は一切含まれません。

---

## セキュリティ上の注意事項

- **パスワードは平文で保存していません。** Supabase Authentication が bcrypt でハッシュ化して管理します。
  アプリ側でパスワードを保存・記録することはありません。
- **秘密情報はソースコードに書かず、環境変数から読み込みます。** `.env.local` は `.gitignore` 済みです。
- **Service Role Key はサーバー専用です。** `src/lib/supabase/admin.ts` は `server-only` を import しており、
  クライアントコンポーネントから参照するとビルドエラーになります。
- **RLS を必ず有効にしてください。** 全テーブルで `ENABLE` かつ `FORCE ROW LEVEL SECURITY` を設定しています。
  一般担当者は自分の行だけ、管理者は全行を参照できます。
- **権限はサーバー側とデータベース側で検証します。** 画面表示だけの制御はしていません。
  - `proxy`（旧 middleware）で未ログインアクセスを遮断
  - 各ページ／Server Action で `requireUser()` `requireAdmin()` により再検証
  - RLS ポリシーと `public.is_admin()` により DB 側でも検証
- **他人の ID を URL に入力しても閲覧できません。** RLS に加えて、詳細・編集画面と Server Action で
  所有者を照合しています。
- **管理者権限はクライアントから変更できません。** `prevent_profile_privilege_escalation` トリガーが
  `role` と `is_active` の変更を service_role / 管理者以外から拒否します。
  新規登録時のメタデータに `role` を指定しても無視され、必ず `user` で作成されます。
- **SQL インジェクション対策**: すべてのクエリは Supabase (PostgREST) のパラメータ化された API 経由です。
  文字列連結による SQL は使用していません。フリーワード検索では PostgREST の構文を壊す記号を除去しています。
- **XSS 対策**: React の自動エスケープを使用し、`dangerouslySetInnerHTML` は一切使用していません。
- **CSRF 対策**: 更新系の処理は Next.js の Server Actions を使用しており、
  Origin / Host のチェックが標準で行われます。GET のフォームは検索のみで副作用がありません。
- **エラーメッセージに機密情報を含めません。** ログイン失敗時は「メールアドレスまたはパスワードが
  正しくありません」とだけ表示し、アカウントの存在有無が分からないようにしています。
  パスワード再設定も、登録の有無にかかわらず同じメッセージを返します。
- **削除は論理削除です。** `is_deleted` を立てるだけなので、保持日数のあいだは復元できます。
  担当者アカウントも削除ではなく利用停止で運用してください（活動記録は外部キー制約で保護されています）。

---

## ディレクトリ構成

```
daily-report-app/
├── src/
│   ├── app/
│   │   ├── (app)/                     # 担当者向け画面（共通レイアウト付き）
│   │   │   ├── layout.tsx             #   認証チェック + サイドメニュー
│   │   │   ├── dashboard/             #   ホーム
│   │   │   ├── activities/            #   活動記録の一覧・登録・詳細・編集
│   │   │   ├── master-data/           #   プルダウン管理
│   │   │   ├── export/                #   データ出力
│   │   │   └── settings/              #   アカウント設定
│   │   ├── admin/
│   │   │   ├── login/                 # 管理者専用ログイン
│   │   │   └── (dashboard)/           # 管理者向け画面（管理者チェック付き）
│   │   │       ├── page.tsx           #   管理者ホーム
│   │   │       ├── activities/        #   全活動記録
│   │   │       ├── users/             #   担当者管理
│   │   │       ├── export/            #   データ出力
│   │   │       ├── audit-logs/        #   操作履歴
│   │   │       └── settings/          #   システム設定
│   │   ├── api/
│   │   │   ├── export/route.ts        # 担当者向けファイル出力
│   │   │   └── admin/export/route.ts  # 管理者向けファイル出力
│   │   ├── auth/callback/route.ts     # メールリンクの着地点
│   │   ├── login/ forgot-password/ reset-password/
│   │   ├── layout.tsx  page.tsx  error.tsx  not-found.tsx  globals.css
│   ├── components/
│   │   ├── ui/                        # ボタン・入力欄・カード・ダイアログ等の共通 UI
│   │   ├── layout/                    # サイドメニュー / ハンバーガーメニュー
│   │   ├── auth/                      # ログイン・パスワード関連フォーム
│   │   ├── activities/                # 活動記録のフォーム・一覧・詳細・検索
│   │   ├── master-data/               # プルダウン候補の管理
│   │   └── admin/                     # 担当者管理・システム設定
│   ├── lib/
│   │   ├── supabase/                  # client / server / admin / proxy 用クライアント
│   │   ├── actions/                   # Server Actions（認証・活動記録・マスタ・管理者）
│   │   ├── data/                      # サーバー側のデータ取得
│   │   ├── validations/               # Zod スキーマ
│   │   ├── export/builders.ts         # Excel / CSV / JSON / TXT 生成
│   │   ├── activities/filters.ts      # 検索条件の解析・適用
│   │   ├── auth.ts                    # 認証・権限チェック・監査ログ
│   │   ├── constants.ts  format.ts  env.ts  utils.ts
│   ├── types/database.ts              # DB の型定義
│   └── proxy.ts                       # 認証チェック（Next.js 16 の proxy）
├── supabase/migrations/               # SQL マイグレーション（0001〜0004）
├── tests/
│   ├── unit/                          # Vitest 単体テスト
│   ├── integration/                   # Vitest 結合テスト（RLS 検証）
│   └── e2e/                           # Playwright E2E テスト
├── .env.example
├── playwright.config.ts
└── vitest.config.ts
```

---

## データベース構成

### テーブル

| テーブル | 内容 |
| --- | --- |
| `profiles` | 担当者・管理者（`auth.users` と 1:1）。`role` は `user` / `admin` |
| `contact_name_options` | 氏名候補（担当者ごとの専用マスタ） |
| `project_name_options` | 案件名候補（担当者ごとの専用マスタ） |
| `activity_records` | 活動記録（論理削除） |
| `activity_record_histories` | 活動記録の変更履歴（変更前・変更後を JSON で保存） |
| `audit_logs` | 操作履歴（ログイン・登録・編集・削除・出力・アカウント操作など） |
| `app_settings` | システム設定（管理者の編集可否、削除データ保持日数） |
| `user_activity_stats`（ビュー） | 担当者別の集計。`security_invoker` により RLS を継承 |

### `activity_records` の主な列

| 列 | 型 | 説明 |
| --- | --- | --- |
| `user_id` | uuid | 登録した担当者。`profiles` へ `on delete restrict` |
| `contact_name_id` / `project_name_id` | uuid | 候補マスタへの参照 |
| `contact_name_text` / `project_name_text` | text | 検索・並び替え・出力用に同期される名称 |
| `last_contact` / `next_action` / `memo` | text | 複数行テキスト |
| `next_action_due_date` | date | NEXTアクション期限（未定可） |
| `expected_order_date` | date | 受注予定時期の日付 |
| `expected_order_date_precision` | text | `year` / `month` / `day` / `unknown` |
| `status` | text | `not_started` / `in_progress` / `waiting_customer` / `internal_review` / `completed` / `on_hold` / `lost` |
| `is_draft` / `is_deleted` | boolean | 下書き／論理削除 |

### 主な制約・トリガー

- 受注予定時期は「未定なら日付なし、それ以外は日付あり」を CHECK 制約で保証
- 正式登録（下書きでない）データは氏名・案件名・最終コンタクトが必須
- 同一担当者内で候補名の重複を禁止（大文字小文字・前後空白を無視するユニークインデックス）
- `auth.users` 作成時に `profiles` を自動作成（`role` は必ず `user`）
- `role` / `is_active` の変更は service_role または管理者のみ
- 活動記録の変更時に変更履歴を自動記録（名称同期や `updated_at` だけの変更は記録しない）
- 候補の名称変更を活動記録の表示名へ自動反映
- 他人の候補を活動記録に紐付けようとするとエラー

### RLS ポリシーの要約

| テーブル | 一般担当者 | 管理者 |
| --- | --- | --- |
| `profiles` | 自分の行のみ参照・更新（`role` / `is_active` は変更不可） | 全行の参照・更新 |
| `contact_name_options` / `project_name_options` | 自分の行のみ CRUD | 参照のみ |
| `activity_records` | 自分の行のみ CRUD | 参照は常に可、更新は `admin_can_edit_records` が `true` のときのみ |
| `activity_record_histories` | 自分の記録の履歴のみ参照 | 全件参照 |
| `audit_logs` | 自分の履歴のみ参照・記録 | 全件参照 |
| `app_settings` | 参照のみ | 参照・更新 |

`anon`（未ログイン）には全テーブルで権限を与えていません。

---

## 技術選定で変更した点

要件で指定された構成をほぼそのまま採用していますが、次の点だけ調整しています。

| 項目 | 指定 | 実際 | 理由 |
| --- | --- | --- | --- |
| shadcn/ui | CLI で導入 | 同じ設計（Radix UI + CVA + Tailwind）のコンポーネントを `src/components/ui` に自作 | Tailwind v4 / React 19 環境で外部レジストリに依存せず、日本語 UI と必須表示・エラー表示を組み込んだ形で統一するため。構造・API は shadcn/ui に準拠しています |
| カレンダー入力 | カレンダーコンポーネント | `<input type="date">` ＋ 受注予定時期は「精度＋年・月・日」のプルダウン | OS 標準のカレンダー UI が使え、スマートフォンでの操作性とアクセシビリティ（キーボード操作・スクリーンリーダー）が最も高く、追加ライブラリのバージョン差異による不具合も避けられるため |
| Excel 出力 | ExcelJS または SheetJS | ExcelJS | 見出しの太字・背景色、オートフィルター、列幅、ウィンドウ枠固定を無償ライセンスの範囲で設定できるため |
| middleware | `middleware.ts` | `proxy.ts` | Next.js 16 で `middleware` は非推奨となり `proxy` が後継のため（機能は同じ） |
| 検索・並び替え | — | `contact_name_text` / `project_name_text` を活動記録に同期 | PostgREST では結合先の列で親テーブルを並び替えできないため。案件名順の並び替えとフリーワード検索を 1 クエリで実現し、候補名の変更はトリガーで自動反映しています |

---

## 今後追加できる機能

- 削除済みデータの復元画面（現在は API とポリシーのみ用意し、保持日数経過後の物理削除関数 `purge_deleted_activity_records()` を同梱）
- 活動記録へのファイル添付（Supabase Storage）
- NEXTアクション期限が近づいた際のメール／Slack 通知
- 部署・チーム単位の権限（マネージャーは自チームのみ閲覧可）
- 案件ごとの活動タイムライン表示、受注予測ダッシュボード
- CSV による活動記録の一括取り込み
- 候補マスタのドラッグ＆ドロップ並び替え
- 監査ログの CSV 出力と長期アーカイブ
- 多要素認証（Supabase MFA）
