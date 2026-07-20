import type { AppViewModel } from '../store/AppViewModel';

export function TemplatesPanel({ vm }: { vm: AppViewModel }) {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-l border-[var(--border)] bg-[var(--bg-elevated)]/50 lg:flex">
      <div className="border-b border-[var(--border)] px-4 py-3">
        <h3 className="text-sm font-medium">テンプレート</h3>
        <p className="text-xs text-[var(--muted)]">ワンクリック実行</p>
      </div>
      <div className="flex-1 space-y-1 overflow-y-auto p-2">
        {vm.templates.map((t) => (
          <button
            key={t.id}
            type="button"
            disabled={vm.busy}
            onClick={() => void vm.runTemplate(t.id)}
            className="block w-full rounded-lg px-3 py-2 text-left text-xs hover:bg-white/5 disabled:opacity-40"
          >
            <div className="font-medium text-[var(--text)]">{t.label}</div>
            <div className="text-[var(--muted)]">{t.category}</div>
          </button>
        ))}
      </div>
    </aside>
  );
}
