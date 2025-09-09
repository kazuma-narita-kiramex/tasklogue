# OpenAPI 設定（Frontend）

このドキュメントでは、Frontend（React）側で OpenAPI スキーマから TypeScript の型を自動生成し、openapi-fetch を用いて型安全な fetch クライアントを構築する手順をまとめます。

## 📄 ファイル構成例

```
frontend/
├── openapi/
│   └── openapi.yaml               # OpenAPI 3.0 定義ファイル
├── src/
│   ├── types/
│   │   └── api.types.ts           # openapi-typescript によって生成されたType定義
│   ├── api/
│   │   └── client.ts              # openapi-fetch によるAPIクライアント初期化
│   └── pages/
│       └── Todos.tsx              # 使用例
```

---

## ✅ 使用ツール

- [openapi-typescript](https://github.com/drwpow/openapi-typescript)
- [openapi-fetch](https://github.com/openapi-stack/openapi-fetch)

---

## 1. インストール

```bash
pnpm add -D openapi-typescript
pnpm add openapi-fetch
```

または npm:

```bash
npm install --save-dev openapi-typescript
npm install openapi-fetch
```

---

## 2. 型生成コマンド

```bash
npx openapi-typescript openapi/openapi.yaml -o src/types/api.types.ts
```

型ファイルには、OpenAPI に対応した paths や components.schemas の定義が出力されます。

---

## 3. openapi-fetch の初期化

### src/api/client.ts:

```ts
import createClient from "openapi-fetch"
import type { paths } from "@/types/api.types"

export const api = createClient<paths>({
  baseUrl: "http://localhost:8080"
})
```

---

## 4. 使用方法（型安全な GET）

```ts
import { api } from "@/api/client"

export const getTodos = async () => {
  const res = await api.GET("/todos")

  if (res.error) throw res.error
  return res.data
}
```

---

## 5. 使用方法（型安全な POST）

```ts
await api.POST("/todos", {
  body: {
    title: "新しいタスク"
  }
})
```

---

## ✅ メリット

- 完全に型安全な API 通信ができる
- バックエンドの openapi.yaml とフロントの型定義を完全同期可能
- fetch API ベースなので軽量で依存も少ない

---

## 📝 スクリプト化（package.json）

```json
{
  "scripts": {
    "gen:api": "openapi-typescript openapi/openapi.yaml -o src/types/api.types.ts"
  }
}
```

実行例：

```bash
pnpm gen:api
```

---
