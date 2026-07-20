import type { AppViewModel } from '../store/AppViewModel';

export function HistoryView({ vm }: { vm: AppViewModel }) {
  return (
    <section className="space-y-4 overflow-y-auto p-6">
      <h2 className="text-xl font-semibold">操作・チャット履歴</h2>
      <ul className="space-y-2">
        {vm.messages.map((m) => (
          <li
            key={m.id}
            className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3 text-sm"
          >
            <div className="text-xs text-[var(--muted)]">
              {m.role} · {new Date(m.createdAt).toLocaleString()}
            </div>
            <div className="mt-1 line-clamp-2">{m.content}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}
