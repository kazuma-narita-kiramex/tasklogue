# Tasklogue

Tasklogue は、個人開発者向けの作業記録・タスク管理アプリです。
日々の業務タスクや稼働時間を記録・振り返り・可視化することで、生産性の向上や日報作成を効率化します。

## 機能概要

- タスク登録（作業日、作業名、カテゴリ、作業時間、メモ）
- タスク一覧表示（日別、カテゴリ別など）
- 作業時間の自動集計（日・週・月単位）
- カテゴリ別作業時間の可視化
- カスタムカテゴリ（事前に定義したカテゴリから選択）
- データローカル保存（初期はブラウザ localStorage ベース）
- 自己利用前提のためログイン・ユーザー管理なし

## 利用ユースケース（例）

| 日付       | タスク名        | カテゴリ     | 時間 | 備考               |
|------------|-----------------|--------------|------|--------------------|
| 2024-07-15 | API設計調整     | 設計         | 1h   | エンドポイント整理 |
| 2024-07-15 | バグ修正対応     | 実装         | 2.5h | 不具合改善         |
| 2024-07-15 | Notion 作業履歴更新 | ドキュメント | 0.5h | ステータス更新     |

集計例（カテゴリ別）：

- 実装: 10.5h
- 設計: 3.0h
- ドキュメント: 1.0h
- 合計: 14.5h

## 想定される今後の拡張

- 実働時間の自動計測タイマー機能
- グラフ表示（円グラフ、棒グラフなどによる可視化）
- CSV / JSON のエクスポート
- ジョブキューに基づくバッチ処理（バックエンド）
- PostgreSQL の LISTEN / NOTIFY を活用したリアルタイム連携
- 簡易CLIツール、Notion、Slack連携など

---

## ディレクトリ構成（モノレポ）

```
my-monorepo/
├── apps/
│   ├── frontend/            # React + TypeScript（フロントエンド）
│   └── backend/             # Go + Gin + PostgreSQL + ent（バックエンド）
│       ├── cmd/             # エントリーポイント（main.go）
│       ├── internal/
│       │   ├── handler/     # HTTPルーティング層
│       │   ├── service/     # ビジネスロジック層
│       │   └── repository/  # ent によるDBアクセスロジック
│       ├── ent/             # entコード生成ディレクトリ（自動生成）
│       ├── ent/schema/      # スキーマ定義（Task, Categoryなど）
│       └── go.mod
├── infra/
│   ├── docker/              # Dockerfile / docker-compose 等
│   └── (k8s/)               # 任意：Kubernetes マニフェスト
├── packages/                # 将来的共通ライブラリ用（未使用）
├── scripts/                 # 開発補助スクリプト
└── README.md
```

---

## 技術スタック

### フロントエンド

- React
- TypeScript
- pnpm
- Vite
- shadcn/ui（Tailwind CSSベースのUIライブラリ）
- react-hook-form（フォーム処理）
- dayjs（日付操作）

### バックエンド

- Go
- Gin（HTTPフレームワーク）
- PostgreSQL
- ent（ORM + マイグレーション）

### インフラ

- Docker
- Docker Compose
- 開発環境用 PostgreSQL（永続化あり）

---

## ローカル開発手順（例）

### フロントエンド起動

```bash
cd apps/frontend
pnpm install
pnpm dev
```

### バックエンド（API）起動

```bash
cd apps/backend
go run cmd/api/main.go
```

### DB & 周辺サービス（Docker）

```bash
docker compose -f infra/docker/docker-compose.yml up -d
```

### DB マイグレーション（例: migrate使用時）

```bash
cd app/backend
atlas migrate apply --env local
```

### コンテナログイン

```bash
docker compose -f infra/docker/docker-compose.yml exec backend bash
```

---

## 今後の設計方針

- 複数サービス化の予定はないが、拡張の余地を意識してモジュール構成設計
- DBスキーマやモデルは backend に集約（現時点では packages/dbmodel などの分離は行わない）
- カテゴリ・タスクは現在の個人ユースに最適化。Multi-user化やAPI認証の導入予定は未定

---

## ライセンス

MIT
