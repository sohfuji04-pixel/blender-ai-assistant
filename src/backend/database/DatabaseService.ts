import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export interface AssetRecord {
  id: string;
  name: string;
  category: string;
  tags: string[];
  favorite: boolean;
  thumbnailPath?: string;
  filePath?: string;
  createdAt: string;
}

interface DbShape {
  logs: Array<{ id: string; level: string; message: string; meta?: string; createdAt: string }>;
  chatHistory: Array<{ id: string; role: string; content: string; meta?: string; createdAt: string }>;
  assets: AssetRecord[];
  operations: Array<{
    id: string;
    method: string;
    params?: string;
    result?: string;
    success: boolean;
    createdAt: string;
  }>;
}

const EMPTY: DbShape = {
  logs: [],
  chatHistory: [],
  assets: [],
  operations: [],
};

/**
 * JSON ベース永続化（SQLite 互換インターフェース）
 * 将来 sql.js / better-sqlite3 へ差し替え可能な薄いリポジトリ
 */
export class DatabaseService {
  private data: DbShape;

  constructor(private readonly filePath: string) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    this.data = this.load();
  }

  private load(): DbShape {
    try {
      if (fs.existsSync(this.filePath)) {
        return { ...EMPTY, ...JSON.parse(fs.readFileSync(this.filePath, 'utf-8')) };
      }
    } catch {
      /* defaults */
    }
    return structuredClone(EMPTY);
  }

  private persist(): void {
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf-8');
  }

  insertLog(level: string, message: string, meta?: unknown): void {
    this.data.logs.push({
      id: randomUUID(),
      level,
      message,
      meta: meta ? JSON.stringify(meta) : undefined,
      createdAt: new Date().toISOString(),
    });
    if (this.data.logs.length > 5000) this.data.logs = this.data.logs.slice(-4000);
    this.persist();
  }

  insertChat(role: string, content: string, meta?: unknown): string {
    const id = randomUUID();
    this.data.chatHistory.push({
      id,
      role,
      content,
      meta: meta ? JSON.stringify(meta) : undefined,
      createdAt: new Date().toISOString(),
    });
    this.persist();
    return id;
  }

  listChat(limit = 200): DbShape['chatHistory'] {
    return this.data.chatHistory.slice(-limit);
  }

  insertOperation(method: string, params: unknown, result: unknown, success: boolean): void {
    this.data.operations.push({
      id: randomUUID(),
      method,
      params: JSON.stringify(params ?? null),
      result: JSON.stringify(result ?? null),
      success,
      createdAt: new Date().toISOString(),
    });
    if (this.data.operations.length > 2000) {
      this.data.operations = this.data.operations.slice(-1500);
    }
    this.persist();
  }

  listAssets(): AssetRecord[] {
    return [...this.data.assets];
  }

  upsertAsset(asset: AssetRecord): void {
    const idx = this.data.assets.findIndex((a) => a.id === asset.id);
    if (idx >= 0) this.data.assets[idx] = asset;
    else this.data.assets.push(asset);
    this.persist();
  }

  close(): void {
    this.persist();
  }
}
