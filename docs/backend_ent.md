# Ent + Atlas によるスキーマ定義とマイグレーション管理（users テーブルの例）

このドキュメントでは Golang の ORM ライブラリ Ent と、DB マイグレーションツール Atlas を使って users テーブルを作成・管理する一連の手順を解説します。

対象プロジェクト：
- フォルダ構成：monorepo（apps/backend）
- DB：PostgreSQL
- docker-compose + Container 内での開発を想定

---

## 1. スキーマファイルの作成（ent new）

まずは ent の CLI コマンドで User スキーマのテンプレートファイルを作成します。

entはbackendコンテナの中で実行します。

```bash
docker compose -f infra/docker/docker-compose.yml exec backend bash
```

entコマンドの実行。

```bash
go run -mod=mod entgo.io/ent/cmd/ent new User
```

自動的に以下が生成されます：

```
apps/backend/
└── ent/
    └── schema/
        └── user.go
```

生成された `user.go` を以下のように編集します：

```go
package schema

import (
	"time"
	"entgo.io/ent"
	"entgo.io/ent/schema/field"
)

type User struct {
	ent.Schema
}

func (User) Fields() []ent.Field {
	return []ent.Field{
		field.String("name").NotEmpty(),
		field.String("email").Unique().NotEmpty(),
		field.Time("created_at").Default(time.Now),
	}
}
```

補足：

- スキーマ名（User）はパスカルケース（先頭大文字）で指定
- テーブル名は自動的に複数形（users）になります

---

## 2. ORMコードの自動生成（ent generate）

ent schema を記述した後に、ORMコードを生成します。

```bash
ent generate ./ent/schema
```

生成されたコードは apps/backend/ent 配下に出力されます。

---

## 3. Atlas設定ファイルの準備（atlas.hcl）

Atlas CLI で使用する設定ファイルを作成します。

```hcl
# apps/backend/atlas.hcl

env "local" {
  url = "postgres://postgres:password@db:5432/tasklogue?sslmode=disable"

  migration {
    dir = "file://migrations"
    format = sql
  }
}
```

補足：

- docker-compose の Postgres サービスをホストPCから接続する形で設定します
- SQL ファイルは migrations/ ディレクトリに出力されます（Git 管理推奨）

---

## 4. 差分マイグレーションファイルの生成

Atlas を使って Ent スキーマとの DB 差分を検出し、マイグレーションSQLを自動生成します。

atlasコマンドはホストPCのbachendディレクトリから実行します。

```bash
cd apps/backend
```

atlasコマンドの実行。

```bash
atlas migrate diff create_users \
  --dir "file://migrations" \
  --to "ent://ent/schema" \
  --dev-url "docker://postgres/17/test?search_path=public"
```

オプション説明：

- create_users：マイグレーションの名前（自由に命名）
- --to ent://ent/schema：Ent スキーマを起点に差分を計算
- --dev-url：比較用の一時 DB（安全に差分算出）

生成されるファイル例：

```
migrations/
├── 20240715_create_users.up.sql
├── 20240715_create_users.down.sql
```

---

## 5. マイグレーションの適用（DBに反映）

作成された SQL を PostgreSQL に適用します。

```bash
atlas migrate apply --env local
```

URL を直接指定する場合：

```bash
atlas migrate apply \
  --dir "file://migrations" \
  --url "postgres://postgres:password@localhost:5432/tasklogue?sslmode=disable"
```

---

## 6. マイグレーションの確認・履歴チェック

適用状態は次のコマンドで確認できます。

```bash
atlas migrate status --env local
```

表示例：

```
| Version     | Description     | Type   | Applied At             |
|-------------|-----------------|--------|------------------------|
| 2024071501  | create_users     | up     | 2024-07-15T10:00:00Z   |
```

---

## 補足コマンド一覧

| コマンド                                                 | 説明                                        |
|----------------------------------------------------------|---------------------------------------------|
| go run -mod=mod entgo.io/ent/cmd/ent new User            | User スキーマファイルを生成                |
| ent generate ./ent/schema                                | ORM コードを生成（client, model, query等） |
| atlas migrate diff add_users ...                         | Entスキーマとの DB 差分 → SQL 出力         |
| atlas migrate apply --env local                          | DB にマイグレーションを適用                |
| atlas migrate status                                     | マイグレーションの状態確認（履歴一覧）     |

---

## 公式ドキュメント

- Ent 公式: https://entgo.io/
- Atlas 公式: https://atlasgo.io/
