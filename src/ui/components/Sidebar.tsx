import type { AppPage } from '../store/AppViewModel';
import type { BlenderConnectionStatus } from '../../shared/ipc';

const NAV: { id: AppPage; label: string }[] = [
  { id: 'chat', label: 'チャット' },
  { id: 'assets', label: 'アセット' },
  { id: 'history', label: '履歴' },
  { id: 'settings', label: '設定' },
];

export function Sidebar(props: {
  page: AppPage;
  onNavigate: (p: AppPage) => void;
  status: BlenderConnectionStatus;
}) {
  const { page, onNavigate, status } = props;
  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--bg-elevated)]/80 backdrop-blur">
      <div className="border-b border-[var(--border)] px-4 py-5">
        <div className="text-xs tracking-[0.2em] text-[var(--muted)]">BLENDER</div>
        <h1 className="mt-1 text-lg font-semibold leading-tight">AI Assistant</h1>
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-3">
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`rounded-lg px-3 py-2 text-left text-sm transition ${
              page === item.id
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--muted)] hover:bg-white/5 hover:text-[var(--text)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <div className="border-t border-[var(--border)] p-4 text-xs">
        <div className="flex items-center gap-2">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ background: status.connected ? 'var(--success)' : 'var(--danger)' }}
          />
          <span className="text-[var(--muted)]">
            {status.connected ? `接続中 ${status.blenderVersion ?? ''}` : '未接続'}
          </span>
        </div>
        {status.lastError && (
          <p className="mt-2 line-clamp-3 text-[var(--danger)]">{status.lastError}</p>
        )}
      </div>
    </aside>
  );
}
