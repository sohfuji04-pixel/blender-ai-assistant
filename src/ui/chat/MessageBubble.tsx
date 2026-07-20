import type { ChatMessageDto } from '../../shared/ipc';

export function MessageBubble(props: {
  message: ChatMessageDto;
  onCancel: () => void;
  onRerun: () => void;
}) {
  const { message: m, onCancel, onRerun } = props;
  const isUser = m.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className="max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed"
        style={{
          background: isUser ? 'var(--user-bubble)' : 'var(--assistant-bubble)',
          border: '1px solid var(--border)',
        }}
      >
        <div className="mb-1 flex items-center gap-2 text-[10px] uppercase tracking-wider text-[var(--muted)]">
          <span>{isUser ? 'You' : 'Assistant'}</span>
          {m.status && m.status !== 'done' && <span>{m.status}</span>}
          {typeof m.progress === 'number' && m.status === 'running' && (
            <span>{m.progress}%</span>
          )}
        </div>
        <p className="whitespace-pre-wrap">{m.content}</p>

        {m.codeBlocks?.map((b, i) => (
          <pre
            key={i}
            className="mt-3 overflow-x-auto rounded-lg bg-black/40 p-3 text-xs text-[#c8d6e5]"
          >
            <code>{b.code}</code>
          </pre>
        ))}

        {m.toolCalls && m.toolCalls.length > 0 && (
          <ul className="mt-2 space-y-1 text-xs text-[var(--muted)]">
            {m.toolCalls.map((t) => (
              <li key={t.id}>
                ▶ {t.name}
                {t.error ? ` — エラー: ${t.error}` : ' — OK'}
              </li>
            ))}
          </ul>
        )}

        {!isUser && (
          <div className="mt-3 flex gap-2">
            {m.status === 'running' && (
              <button type="button" className="text-xs text-[var(--danger)]" onClick={onCancel}>
                キャンセル
              </button>
            )}
            {(m.status === 'done' || m.status === 'error') && (
              <button type="button" className="text-xs text-[var(--accent)]" onClick={onRerun}>
                再実行
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
