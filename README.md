# Blender AI Assistant

日本語の自然言語指示だけで Blender を操作・制作・書き出しできるデスクトップアプリです。

**スタック:** Electron · React · TypeScript · Tailwind CSS · Express · Blender Python (`bpy`) · WebSocket JSON-RPC · OpenAI Function Calling

---

## 特徴

- ChatGPT 風チャット UI（履歴 / コード表示 / 進捗 / キャンセル / 再実行）
- Blender 自動起動・接続確認・切断検知・再接続・バージョン確認
- Clean Architecture + MVVM + Plugin ホスト（Marketplace 拡張可能な設計）
- MCP 互換 HTTP（`/mcp/tools`, `/mcp/call`）
- ゲーム向けテンプレート（牧場少女・羊・世界樹・FBX/glTF 書き出しなど）を標準搭載

---

## ディレクトリ構成

```
src/
  ui/                 # React（chat / asset / history / settings）
  backend/
    blender/          # WebSocket JSON-RPC クライアント
    python/           # Blender 側ブリッジ（bpy）
    services/         # AI / Settings / Log / API
    mcp/              # MCP Tool 定義
    plugins/          # Plugin ホスト
    database/         # JSON 永続化
  main/               # Electron main / preload
  shared/             # 共有型・メソッド定数・テンプレート
logs/
assets/
tests/
```

---

## セットアップ

### 必要条件

- Node.js 20+
- Blender 3.6+（推奨 4.x）
- （任意）OpenAI API Key — 無くてもテンプレート / 基本コマンドは動作

```bash
npm install
npm run dev
```

### Blender 連携

1. アプリの **設定** で `blender.exe` のパスを指定
2. **Blender起動** ボタン、または手動で:

```bash
blender --python src/backend/python/bootstrap.py -- --bridge-port=8765
```

3. 既定ブリッジ: `ws://127.0.0.1:8765`

アドオンとして常駐させる場合は `src/backend/python/` を Blender のアドオンディレクトリにコピーし、有効化してください。

---

## 使い方の例

チャットに以下を入力:

- 可愛い牧場少女を作成
- 木をもっと太く（Plugin `helper.thicken_tree` またはスケール操作）
- 世界樹を作成
- 夕焼けに変更
- Idle・Walk・Run を追加（`anim.add_clip`）
- FBXを書き出す

右サイドのテンプレート一覧からもワンクリック実行できます。

---

## API

| エンドポイント | 説明 |
|----------------|------|
| `GET /api/health` | ヘルスチェック |
| `GET/PUT /api/settings` | 設定 |
| `POST /api/blender/connect` | 接続 |
| `POST /api/blender/execute` | JSON-RPC メソッド実行 |
| `POST /api/chat` | AI チャット |
| `GET /api/templates` | テンプレート一覧 |
| `GET /mcp/tools` | MCP Tool 一覧 |
| `POST /mcp/call` | MCP Tool 呼び出し |

既定ポート: `3920`

---

## 開発フェーズ

1. プロジェクト初期構築
2. Blender 接続
3. 基本オブジェクト操作
4. AI チャット
5. Blender コマンド実行
6. モデル編集
7. マテリアル / UV
8. リギング
9. アニメーション
10. エクスポート
11. アセットライブラリ
12. プラグイン
13. テスト・最適化・ドキュメント

---

## テスト / 型チェック / ドキュメント

```bash
npm test
npm run typecheck
npm run docs
```

---

## ライセンス

MIT
