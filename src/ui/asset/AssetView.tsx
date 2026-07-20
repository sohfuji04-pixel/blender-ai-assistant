import { useEffect, useState } from 'react';
import type { AppViewModel } from '../store/AppViewModel';

interface AssetItem {
  id: string;
  name: string;
  category: string;
  tags: string[];
  favorite: boolean;
}

const HTTP = 'http://127.0.0.1:3920';

export function AssetView({ vm }: { vm: AppViewModel }) {
  void vm;
  const [items, setItems] = useState<AssetItem[]>([]);
  const [q, setQ] = useState('');
  const [name, setName] = useState('');

  const reload = async () => {
    const url = q ? `${HTTP}/api/assets?q=${encodeURIComponent(q)}` : `${HTTP}/api/assets`;
    const data = await fetch(url).then((r) => r.json());
    setItems(data);
  };

  useEffect(() => {
    void reload();
  }, []);

  return (
    <section className="space-y-4 overflow-y-auto p-6">
      <h2 className="text-xl font-semibold">アセットライブラリ</h2>
      <div className="flex flex-wrap gap-2">
        <input
          className="rounded-lg border border-[var(--border)] bg-[var(--bg-input)] px-3 py-2 text-sm"
          placeholder="検索"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button
          type="button"
          className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
          onClick={() => void reload()}
        >
          検索
        </button>
        <input
          className="rounded-lg border border-[var(--border)] bg-[var(--bg-input)] px-3 py-2 text-sm"
          placeholder="新規アセット名"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          type="button"
          className="rounded-lg bg-[var(--accent)] px-3 py-2 text-sm text-white"
          onClick={async () => {
            if (!name.trim()) return;
            await fetch(`${HTTP}/api/assets`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name, category: 'custom', tags: [] }),
            });
            setName('');
            await reload();
          }}
        >
          保存
        </button>
      </div>
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border)] p-10 text-center text-[var(--muted)]">
          アセットはまだありません
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((a) => (
            <li
              key={a.id}
              className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3 text-sm"
            >
              <div>
                <div className="font-medium">{a.name}</div>
                <div className="text-xs text-[var(--muted)]">
                  {a.category} · {a.tags.join(', ') || 'no tags'}
                </div>
              </div>
              <button
                type="button"
                className="text-xs text-[var(--accent)]"
                onClick={async () => {
                  await fetch(`${HTTP}/api/assets/${a.id}/favorite`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ favorite: !a.favorite }),
                  });
                  await reload();
                }}
              >
                {a.favorite ? '★ お気に入り' : '☆ お気に入り'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
