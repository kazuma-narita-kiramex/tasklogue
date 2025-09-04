# データベーステーブル設計書

## 概要

Tasklogue は個人開発者向けの作業記録・タスク管理アプリです。
本文書では、アプリケーションで使用するデータベーステーブルの設計仕様を定義します。

## 全体構成

- **tasks**: 作業タスクの記録
- **categories**: カテゴリマスタ
- **todos**: 簡易的なTodoアイテム（既存）

## テーブル定義

### 1. tasks テーブル

作業記録のメインテーブル。日々の業務タスクや稼働時間を記録します。

| カラム名 | データ型 | 制約 | 説明 |
|----------|----------|------|------|
| id | bigint | PRIMARY KEY, AUTO_INCREMENT | 主キー |
| work_date | date | NOT NULL | 作業日 |
| task_name | varchar(255) | NOT NULL | 作業名 |
| category_id | bigint | NOT NULL, FOREIGN KEY | カテゴリID（categoriesテーブル参照） |
| work_hours | decimal(4,2) | NOT NULL | 作業時間（時間単位、例: 2.5h） |
| memo | text | NULL | 備考・メモ |
| created_at | timestamptz | NOT NULL, DEFAULT NOW() | 作成日時 |
| updated_at | timestamptz | NOT NULL, DEFAULT NOW() | 更新日時 |

**インデックス:**
- `idx_tasks_work_date` on `work_date`
- `idx_tasks_category_id` on `category_id`
- `idx_tasks_work_date_category` on `(work_date, category_id)`

### 2. categories テーブル

カテゴリマスタテーブル。作業内容の分類を管理します。

| カラム名 | データ型 | 制約 | 説明 |
|----------|----------|------|------|
| id | bigint | PRIMARY KEY, AUTO_INCREMENT | 主キー |
| name | varchar(100) | NOT NULL, UNIQUE | カテゴリ名 |
| color | varchar(7) | NULL | 表示用カラーコード（例: #FF5733） |
| description | text | NULL | カテゴリの説明 |
| sort_order | int | NOT NULL, DEFAULT 0 | 表示順序 |
| is_active | boolean | NOT NULL, DEFAULT true | 有効フラグ |
| created_at | timestamptz | NOT NULL, DEFAULT NOW() | 作成日時 |
| updated_at | timestamptz | NOT NULL, DEFAULT NOW() | 更新日時 |

**インデックス:**
- `idx_categories_name` on `name`
- `idx_categories_active_sort` on `(is_active, sort_order)`

### 3. todos テーブル（既存）

簡易的なTodoアイテムを管理します。

| カラム名 | データ型 | 制約 | 説明 |
|----------|----------|------|------|
| id | bigint | PRIMARY KEY, AUTO_INCREMENT | 主キー |
| title | varchar(255) | NOT NULL | Todo タイトル |
| done | boolean | NOT NULL, DEFAULT false | 完了フラグ |
| created_at | timestamptz | NOT NULL | 作成日時 |
| updated_at | timestamptz | NOT NULL | 更新日時 |

## リレーション

```mermaid
erDiagram
    categories ||--o{ tasks : "1対多"
    
    categories {
        bigint id PK
        varchar name
        varchar color
        text description
        int sort_order
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }
    
    tasks {
        bigint id PK
        date work_date
        varchar task_name
        bigint category_id FK
        decimal work_hours
        text memo
        timestamptz created_at
        timestamptz updated_at
    }
    
    todos {
        bigint id PK
        varchar title
        boolean done
        timestamptz created_at
        timestamptz updated_at
    }
```

## 初期データ

### categories テーブル

```sql
INSERT INTO categories (name, color, description, sort_order) VALUES
('実装', '#4CAF50', 'プログラミング・コーディング作業', 1),
('設計', '#2196F3', 'システム設計・アーキテクチャ検討', 2),
('ドキュメント', '#FF9800', 'ドキュメント作成・更新作業', 3),
('テスト', '#9C27B0', 'テスト作成・実行・デバッグ', 4),
('会議', '#F44336', 'ミーティング・打ち合わせ', 5),
('調査', '#607D8B', '技術調査・リサーチ', 6),
('その他', '#795548', 'その他の作業', 7);
```

## 集計クエリ例

### 日別作業時間集計

```sql
SELECT 
    work_date,
    SUM(work_hours) as total_hours,
    COUNT(*) as task_count
FROM tasks 
GROUP BY work_date 
ORDER BY work_date DESC;
```

### カテゴリ別作業時間集計（月単位）

```sql
SELECT 
    c.name as category_name,
    c.color,
    SUM(t.work_hours) as total_hours,
    COUNT(t.id) as task_count
FROM tasks t
JOIN categories c ON t.category_id = c.id
WHERE DATE_TRUNC('month', t.work_date) = DATE_TRUNC('month', CURRENT_DATE)
GROUP BY c.id, c.name, c.color, c.sort_order
ORDER BY c.sort_order;
```

### 週別作業時間推移

```sql
SELECT 
    DATE_TRUNC('week', work_date) as week,
    c.name as category_name,
    SUM(work_hours) as total_hours
FROM tasks t
JOIN categories c ON t.category_id = c.id
WHERE work_date >= CURRENT_DATE - INTERVAL '8 weeks'
GROUP BY DATE_TRUNC('week', work_date), c.id, c.name
ORDER BY week DESC, c.name;
```

## パフォーマンス考慮事項

1. **インデックス戦略**
   - `work_date` での検索が頻繁なため、単体インデックスを作成
   - カテゴリ別集計のため `category_id` にインデックス
   - 複合検索用に `(work_date, category_id)` の複合インデックス

2. **データ保持期間**
   - 個人利用のため、データ削除ポリシーは設けない
   - 必要に応じて手動でのデータアーカイブを実装

3. **将来の拡張性**
   - タイマー機能追加時のための `start_time`, `end_time` カラム追加余地
   - プロジェクト管理機能のための `projects` テーブル追加可能性
   - Multi-user化時のための `user_id` 追加余地

## 制約・バリデーション

- `work_hours` は 0.1 〜 24.0 の範囲で制限
- `work_date` は未来日を制限（アプリケーションレベル）
- `category_id` は有効な categories.id を参照（外部キー制約）
- カテゴリの論理削除時は `is_active = false` で管理