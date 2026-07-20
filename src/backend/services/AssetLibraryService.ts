/**
 * アセットライブラリ サービス
 * 保存・検索・タグ・お気に入り・カテゴリ
 */
import { randomUUID } from 'node:crypto';
import type { AssetRecord, DatabaseService } from '../database/DatabaseService.js';

export class AssetLibraryService {
  constructor(private readonly db: DatabaseService) {}

  list(query?: { q?: string; tag?: string; favorite?: boolean; category?: string }): AssetRecord[] {
    let items = this.db.listAssets();
    if (query?.q) {
      const q = query.q.toLowerCase();
      items = items.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.tags.some((t) => t.toLowerCase().includes(q)),
      );
    }
    if (query?.tag) items = items.filter((a) => a.tags.includes(query.tag!));
    if (query?.category) items = items.filter((a) => a.category === query.category);
    if (query?.favorite) items = items.filter((a) => a.favorite);
    return items;
  }

  save(input: {
    name: string;
    category?: string;
    tags?: string[];
    filePath?: string;
    thumbnailPath?: string;
  }): AssetRecord {
    const record: AssetRecord = {
      id: randomUUID(),
      name: input.name,
      category: input.category ?? 'uncategorized',
      tags: input.tags ?? [],
      favorite: false,
      filePath: input.filePath,
      thumbnailPath: input.thumbnailPath,
      createdAt: new Date().toISOString(),
    };
    this.db.upsertAsset(record);
    return record;
  }

  setFavorite(id: string, favorite: boolean): AssetRecord | null {
    const items = this.db.listAssets();
    const found = items.find((a) => a.id === id);
    if (!found) return null;
    found.favorite = favorite;
    this.db.upsertAsset(found);
    return found;
  }
}
