import { useState } from 'react';
import type { AppViewModel } from '../store/AppViewModel';

export function SettingsView({ vm }: { vm: AppViewModel }) {
  const s = vm.settings;
  const [apiKey, setApiKey] = useState(s?.openaiApiKey ?? '');
  const [blenderPath, setBlenderPath] = useState(s?.blenderPath ?? '');
  const [model, setModel] = useState(s?.openaiModel ?? 'gpt-4o-mini');
  const [port, setPort] = useState(String(s?.blenderPort ?? 8765));

  if (!s) return <div className="p-6 text-[var(--muted)]">設定を読み込み中…</div>;

  return (
    <section className="mx-auto w-full max-w-2xl space-y-6 overflow-y-auto p-6">
      <h2 className="text-xl font-semibold">設定</h2>

      <label className="block space-y-1 text-sm">
        <span className="text-[var(--muted)]">OpenAI API Key</span>
        <input
          type="password"
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-input)] px-3 py-2"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="sk-..."
        />
      </label>

      <label className="block space-y-1 text-sm">
        <span className="text-[var(--muted)]">モデル</span>
        <input
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-input)] px-3 py-2"
          value={model}
          onChange={(e) => setModel(e.target.value)}
        />
      </label>

      <label className="block space-y-1 text-sm">
        <span className="text-[var(--muted)]">Blender 実行ファイルパス</span>
        <input
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-input)] px-3 py-2"
          value={blenderPath}
          onChange={(e) => setBlenderPath(e.target.value)}
          placeholder="C:\Program Files\Blender Foundation\Blender 4.2\blender.exe"
        />
      </label>

      <label className="block space-y-1 text-sm">
        <span className="text-[var(--muted)]">ブリッジポート</span>
        <input
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-input)] px-3 py-2"
          value={port}
          onChange={(e) => setPort(e.target.value)}
        />
      </label>

      <button
        type="button"
        className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white"
        onClick={() =>
          void vm.saveSettings({
            openaiApiKey: apiKey,
            openaiModel: model,
            blenderPath,
            blenderPort: Number(port) || 8765,
          })
        }
      >
        保存
      </button>
    </section>
  );
}
