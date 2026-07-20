import { useEffect, useRef } from 'react';
import type { AppViewModel } from '../store/AppViewModel';
import { MessageBubble } from './MessageBubble';

export function ChatView({ vm }: { vm: AppViewModel }) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [vm.messages.length, vm.busy]);

  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <header className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
        <div>
          <h2 className="text-base font-medium">チャット</h2>
          <p className="text-xs text-[var(--muted)]">日本語で指示するだけで Blender を操作します</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-md border border-[var(--border)] px-3 py-1.5 text-xs hover:bg-white/5"
            onClick={() => void vm.connect()}
          >
            接続
          </button>
          <button
            type="button"
            className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:brightness-110"
            onClick={() => void vm.launch()}
          >
            Blender起動
          </button>
        </div>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {vm.messages.length === 0 && (
          <div className="mx-auto mt-16 max-w-lg text-center text-[var(--muted)]">
            <p className="text-lg text-[var(--text)]">何を作りますか？</p>
            <p className="mt-2 text-sm">例: 「可愛い牧場少女を作成」「木をもっと太く」「FBXを書き出す」</p>
          </div>
        )}
        {vm.messages.map((m) => (
          <MessageBubble key={m.id} message={m} onCancel={() => void vm.cancel(m.id)} onRerun={() => void vm.rerun(m.id)} />
        ))}
        <div ref={bottomRef} />
      </div>

      <form
        className="border-t border-[var(--border)] p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void vm.send();
        }}
      >
        <div className="flex gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] p-2">
          <input
            className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-[var(--muted)]"
            placeholder="Blender への指示を入力…"
            value={vm.input}
            onChange={(e) => vm.setInput(e.target.value)}
            disabled={vm.busy}
          />
          <button
            type="submit"
            disabled={vm.busy || !vm.input.trim()}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            送信
          </button>
        </div>
        {vm.error && <p className="mt-2 text-xs text-[var(--danger)]">{vm.error}</p>}
      </form>
    </section>
  );
}
