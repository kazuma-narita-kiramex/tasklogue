# OpenAPI 設定（Backend）

このドキュメントでは、Backend 側で oapi-codegen を使用して OpenAPI スキーマ（openapi.yaml）から Go の型を生成する手順をまとめます。

## 📄 ファイル構成例

```
apps/backend/
├── openapi/
│   ├── openapi.yaml           # OpenAPI 3.0 定義スキーマ
│   └── config.yaml            # oapi-codegen の設定ファイル
├── internal/
│   └── gen/
│       └── types.gen.go       # 自動生成される型定義ファイル
```

---

## ✅ 使用ツール

- [oapi-codegen](https://github.com/oapi-codegen/oapi-codegen)（v2）
- OpenAPI 3.0（YAML形式）

---

## 1. oapi-codegen のインストール

```bash
go install github.com/oapi-codegen/oapi-codegen/v2/cmd/oapi-codegen@latest
```

バージョン確認：

```bash
oapi-codegen --version
# v2.x.x であることを確認
```

---

## 2. config.yaml（v2以降の構文）

apps/backend/openapi/config.yaml:

```yaml
generators:
  - package: gen
    output: ../internal/gen/types.gen.go
    generate:
      - types
    input-spec: ./openapi.yaml
```

---

## 3. 型生成コマンド

```bash
cd apps/backend/openapi
oapi-codegen -config config.yaml
```

成功後：

- apps/backend/internal/gen/types.gen.go が生成される
- このファイルには OpenAPI のスキーマに対応した Go の struct 型が含まれる

---

## 4. 利用例

```go
import "apps/backend/internal/gen"

func GetTodos(c *gin.Context) {
  todos := []gen.Task{
    {Id: 1, Title: "買い物", Done: true},
  }
  c.JSON(200, todos)
}
```

---

## ✅ メリット

- OpenAPI に沿った型定義（仕様と実装のズレを防げる）
- handler は開発者が自由に書ける（oapi-codegen は types のみ出力）
- APIの入出力をプロジェクト全体で統一可能

---
