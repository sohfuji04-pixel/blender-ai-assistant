import type {
  AppSettings,
  BlenderConnectionStatus,
  ChatMessageDto,
  TemplateInfo,
} from '../../shared/ipc';

export type AppPage = 'chat' | 'assets' | 'history' | 'settings';

type Listener = () => void;

function api(): typeof window.blenderAI | null {
  return typeof window !== 'undefined' && window.blenderAI ? window.blenderAI : null;
}

const HTTP = 'http://127.0.0.1:3920';

/**
 * MVVM — ViewModel（UI 状態とユースケース呼び出し）
 */
export class AppViewModel {
  connection: BlenderConnectionStatus = {
    connected: false,
    blenderVersion: null,
    host: '127.0.0.1',
    port: 8765,
    lastError: null,
    pid: null,
  };
  settings: AppSettings | null = null;
  messages: ChatMessageDto[] = [];
  templates: TemplateInfo[] = [];
  input = '';
  busy = false;
  error: string | null = null;

  private listeners = new Set<Listener>();

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    for (const l of this.listeners) l();
  }

  async init(): Promise<void> {
    try {
      const bridge = api();
      if (bridge) {
        this.settings = await bridge.getSettings();
        this.connection = await bridge.getConnectionStatus();
        this.messages = await bridge.getChatHistory();
        this.templates = await bridge.listTemplates();
        bridge.onConnectionChanged((s) => {
          this.connection = s;
          this.notify();
        });
        bridge.onChatProgress((msg) => {
          const idx = this.messages.findIndex((m) => m.id === msg.id);
          if (idx >= 0) this.messages[idx] = msg;
          else this.messages.push(msg);
          this.notify();
        });
      } else {
        await this.initHttp();
      }
    } catch (err) {
      this.error = String(err);
    }
    this.notify();
  }

  private async initHttp(): Promise<void> {
    const [settings, status, history, templates] = await Promise.all([
      fetch(`${HTTP}/api/settings`).then((r) => r.json()),
      fetch(`${HTTP}/api/blender/status`).then((r) => r.json()),
      fetch(`${HTTP}/api/chat/history`).then((r) => r.json()),
      fetch(`${HTTP}/api/templates`).then((r) => r.json()),
    ]);
    this.settings = settings;
    this.connection = status;
    this.messages = history;
    this.templates = templates;
  }

  setInput(v: string): void {
    this.input = v;
    this.notify();
  }

  async send(): Promise<void> {
    const content = this.input.trim();
    if (!content || this.busy) return;
    this.busy = true;
    this.input = '';
    this.notify();
    try {
      const bridge = api();
      const msg = bridge
        ? await bridge.sendChat(content)
        : await fetch(`${HTTP}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content }),
          }).then((r) => r.json());
      const idx = this.messages.findIndex((m) => m.id === msg.id);
      if (idx >= 0) this.messages[idx] = msg;
      else {
        // user + assistant may already be partially present
        this.messages = bridge ? await bridge.getChatHistory() : await fetch(`${HTTP}/api/chat/history`).then((r) => r.json());
      }
    } catch (err) {
      this.error = String(err);
    } finally {
      this.busy = false;
      this.notify();
    }
  }

  async cancel(id: string): Promise<void> {
    const bridge = api();
    if (bridge) await bridge.cancelChat(id);
    else await fetch(`${HTTP}/api/chat/${id}/cancel`, { method: 'POST' });
  }

  async rerun(id: string): Promise<void> {
    this.busy = true;
    this.notify();
    try {
      const bridge = api();
      if (bridge) await bridge.rerunChat(id);
      else await fetch(`${HTTP}/api/chat/${id}/rerun`, { method: 'POST' });
      this.messages = bridge
        ? await bridge.getChatHistory()
        : await fetch(`${HTTP}/api/chat/history`).then((r) => r.json());
    } finally {
      this.busy = false;
      this.notify();
    }
  }

  async connect(): Promise<void> {
    const bridge = api();
    this.connection = bridge
      ? await bridge.connectBlender()
      : await fetch(`${HTTP}/api/blender/connect`, { method: 'POST' }).then((r) => r.json());
    this.notify();
  }

  async launch(): Promise<void> {
    const bridge = api();
    if (bridge) await bridge.launchBlender();
    else await fetch(`${HTTP}/api/blender/launch`, { method: 'POST' });
    this.connection = bridge
      ? await bridge.getConnectionStatus()
      : await fetch(`${HTTP}/api/blender/status`).then((r) => r.json());
    this.notify();
  }

  async disconnect(): Promise<void> {
    const bridge = api();
    if (bridge) await bridge.disconnectBlender();
    else await fetch(`${HTTP}/api/blender/disconnect`, { method: 'POST' });
    this.connection = bridge
      ? await bridge.getConnectionStatus()
      : await fetch(`${HTTP}/api/blender/status`).then((r) => r.json());
    this.notify();
  }

  async runTemplate(id: string): Promise<void> {
    this.busy = true;
    this.notify();
    try {
      const bridge = api();
      if (bridge) await bridge.runTemplate(id);
      else await fetch(`${HTTP}/api/templates/${id}/run`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    } catch (err) {
      this.error = String(err);
    } finally {
      this.busy = false;
      this.notify();
    }
  }

  async saveSettings(partial: Partial<AppSettings>): Promise<void> {
    const bridge = api();
    this.settings = bridge
      ? await bridge.saveSettings(partial)
      : await fetch(`${HTTP}/api/settings`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(partial),
        }).then((r) => r.json());
    this.notify();
  }
}
