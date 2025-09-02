# Go バイナリ（bin）による Web サーバー構築手順

このドキュメントでは、Tasklogue のバックエンド（Go + Gin + Ent）を Web サーバーとしてビルド・実行できるようにするための手順を解説します。

目的：
- Go エントリーポイントを整備して `bin/server` バイナリを作成
- Docker なしでも実行できる Web サーバーを提供
- デプロイや CLI 実行時に再利用しやすくする

---

## 1. ディレクトリ構成（例）

```
apps/backend/
├── cmd/
│   └── server/           # Webサーバー用エントリーポイント
│       └── main.go
├── internal/
│   ├── handler/
│   ├── service/
│   └── repository/
├── ent/
├── go.mod
├── go.sum
└── bin/                  # ビルド成果物を配置するディレクトリ（.gitignore推奨）
```

---

## 2. main.go を作成（cmd/server/main.go）

```go
package main

import (
    "context"
    "log"
    "os"

    "apps/backend/internal/handler"
    "entgo.io/ent/dialect"
    "entgo.io/ent/dialect/sql"

    "github.com/gin-gonic/gin"
    _ "github.com/lib/pq"
    "apps/backend/ent"
)

func main() {
    // 環境変数から DB 接続情報を取得
    dbURL := os.Getenv("DATABASE_URL")
    if dbURL == "" {
        log.Fatal("DATABASE_URL is not set")
    }

    // PostgreSQL に接続
    db, err := sql.Open(dialect.Postgres, dbURL)
    if err != nil {
        log.Fatalf("failed opening connection to postgres: %v", err)
    }
    defer db.Close()

    // Ent のクライアント生成
    client := ent.NewClient(ent.Driver(db))
    ctx := context.Background()

    // スキーママイグレーション（初回のみ）
    if err := client.Schema.Create(ctx); err != nil {
        log.Fatalf("failed creating schema resources: %v", err)
    }

    // Gin ルーターの設定
    r := gin.Default()
    handler.RegisterRoutes(r, client)

    // ポート指定 & 起動
    port := os.Getenv("PORT")
    if port == "" {
        port = "8080"
    }

    log.Printf("starting server on port %s", port)
    if err := r.Run(":" + port); err != nil {
        log.Fatalf("failed to run server: %v", err)
    }
}
```

補足：

- DATABASE_URL が環境変数に設定されている必要があります
- エラー処理は最低限の実装です（改善推奨）

---

## 3. ルーティング定義（internal/handler/routes.go など）

例：

```go
package handler

import (
    "apps/backend/ent"
    "github.com/gin-gonic/gin"
    "net/http"
)

func RegisterRoutes(r *gin.Engine, client *ent.Client) {
    r.GET("/health", func(c *gin.Context) {
        c.JSON(http.StatusOK, gin.H{"status": "ok"})
    })

    // 追加の API もここで登録
}
```

---

## 4. ビルド方法（bin/server）

プロジェクトルートから：

```bash
cd apps/backend
go build -o bin/server ./cmd/server
```

成功すると、次のようになります：

```
apps/backend/bin/server
```

実行：

```bash
DATABASE_URL=postgres://postgres:password@localhost:5432/tasklogue?sslmode=disable ./bin/server
```

---

## 5. .gitignore に bin/ を追加（推奨）

```gitignore
apps/backend/bin/
```

バイナリは毎回再生成可能なので Git 管理は不要です。

---

## 6. 実行確認

ブラウザまたは curl で確認：

```bash
curl http://localhost:8080/health
# → {"status":"ok"}
```

---

## 7. 利用例と応用

| 利用シーン           | 説明                                                 |
|----------------------|------------------------------------------------------|
| デプロイ環境への実行 | Docker を使わず `bin/server` を配置して実行可能         |
| CI/CD 出力           | go build で生成して自動テストや配布に使える             |
| CLI & バッチツール化 | cmd/cli や cmd/batch に main.go を追加すれば即座に拡張可能 |

---

## 8. 注意点

- Ent のマイグレーション（client.Schema.Create）は本番環境では diff-based に切り替えることを推奨します（Atlas）
- ユニットテストや config 機能（envconfig, viper 等）を追加したい場合は構成を分離してもOKです

---

## 9. 参考：Makefile（オプション）

```Makefile
.PHONY: build

build:
	go build -o bin/server ./cmd/server

run:
	DATABASE_URL=postgres://postgres:password@localhost:5432/tasklogue?sslmode=disable ./bin/server
```

---

## 参考リンク

- Ent 文書: https://entgo.io
- Gin 文書: https://gin-gonic.com
- Go Modules: https://go.dev/ref/mod
