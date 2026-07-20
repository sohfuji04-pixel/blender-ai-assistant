import { spawn, type ChildProcess } from 'node:child_process';
import { EventEmitter } from 'node:events';
import WebSocket from 'ws';
import { randomUUID } from 'node:crypto';
import type { BlenderConnectionStatus } from '../../shared/ipc.js';
import type { JsonRpcRequest, JsonRpcResponse } from '../../shared/jsonrpc.js';
import { isJsonRpcError } from '../../shared/jsonrpc.js';
import type { LogService } from '../services/LogService.js';
import type { SettingsService } from '../services/SettingsService.js';
import type { DatabaseService } from '../database/DatabaseService.js';

interface PendingCall {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
  timer: NodeJS.Timeout;
}

/**
 * Blender WebSocket / JSON-RPC クライアント
 * - 接続・切断検知・自動再接続
 * - バージョン確認
 * - Blender 自動起動
 */
export class BlenderConnectionService extends EventEmitter {
  private ws: WebSocket | null = null;
  private child: ChildProcess | null = null;
  private pending = new Map<string, PendingCall>();
  private reconnectTimer: NodeJS.Timeout | null = null;
  private intentionalClose = false;
  private status: BlenderConnectionStatus;

  constructor(
    private readonly settings: SettingsService,
    private readonly log: LogService,
    private readonly db: DatabaseService,
  ) {
    super();
    const s = settings.get();
    this.status = {
      connected: false,
      blenderVersion: null,
      host: s.blenderHost,
      port: s.blenderPort,
      lastError: null,
      pid: null,
    };
  }

  getStatus(): BlenderConnectionStatus {
    return { ...this.status };
  }

  private setStatus(partial: Partial<BlenderConnectionStatus>): void {
    this.status = { ...this.status, ...partial };
    this.emit('status', this.getStatus());
  }

  async connect(): Promise<BlenderConnectionStatus> {
    this.intentionalClose = false;
    const s = this.settings.get();
    this.setStatus({ host: s.blenderHost, port: s.blenderPort, lastError: null });

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return this.getStatus();
    }

    const url = `ws://${s.blenderHost}:${s.blenderPort}`;
    this.log.info('Connecting to Blender bridge', { url });

    await new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(url);
      const onError = (err: Error) => {
        cleanup();
        reject(err);
      };
      const onOpen = () => {
        cleanup();
        this.ws = ws;
        this.bindSocket(ws);
        resolve();
      };
      const cleanup = () => {
        ws.off('open', onOpen);
        ws.off('error', onError);
      };
      ws.once('open', onOpen);
      ws.once('error', onError);
      setTimeout(() => {
        cleanup();
        try {
          ws.close();
        } catch {
          /* ignore */
        }
        reject(new Error(`Connection timeout: ${url}`));
      }, 8000);
    });

    this.setStatus({ connected: true, lastError: null });
    try {
      const version = (await this.call('system.version', {})) as { version?: string };
      this.setStatus({ blenderVersion: version?.version ?? 'unknown' });
    } catch (err) {
      this.log.warn('Connected but version check failed', err);
    }
    return this.getStatus();
  }

  private bindSocket(ws: WebSocket): void {
    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString()) as JsonRpcResponse;
        if (msg.id == null) return;
        const pending = this.pending.get(String(msg.id));
        if (!pending) return;
        clearTimeout(pending.timer);
        this.pending.delete(String(msg.id));
        if (isJsonRpcError(msg)) {
          pending.reject(new Error(msg.error.message));
        } else {
          pending.resolve(msg.result);
        }
      } catch (err) {
        this.log.error('Invalid JSON-RPC message', err);
      }
    });

    ws.on('close', () => {
      this.setStatus({ connected: false });
      this.rejectAllPending('Blender connection closed');
      this.ws = null;
      if (!this.intentionalClose && this.settings.get().autoReconnect) {
        this.scheduleReconnect();
      }
    });

    ws.on('error', (err) => {
      this.setStatus({ lastError: err.message });
      this.log.error('WebSocket error', err);
    });
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;
    this.log.info('Scheduling Blender reconnect in 3s');
    this.reconnectTimer = setTimeout(async () => {
      this.reconnectTimer = null;
      try {
        await this.connect();
      } catch (err) {
        this.setStatus({
          lastError: err instanceof Error ? err.message : String(err),
        });
        this.scheduleReconnect();
      }
    }, 3000);
  }

  async disconnect(): Promise<void> {
    this.intentionalClose = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.setStatus({ connected: false });
  }

  /**
   * Blender を --python でブリッジスクリプト付き起動
   */
  async launch(pythonBootstrapPath: string): Promise<{ ok: boolean; message: string }> {
    const blenderPath = this.settings.get().blenderPath;
    if (!blenderPath) {
      return { ok: false, message: '設定で Blender 実行ファイルのパスを指定してください' };
    }

    try {
      const port = this.settings.get().blenderPort;
      this.child = spawn(
        blenderPath,
        ['--python', pythonBootstrapPath, '--', `--bridge-port=${port}`],
        {
          detached: false,
          stdio: 'ignore',
        },
      );
      this.setStatus({ pid: this.child.pid ?? null });
      this.child.on('exit', (code) => {
        this.log.info('Blender process exited', { code });
        this.setStatus({ pid: null });
        this.child = null;
      });

      // 起動待ちして接続
      await new Promise((r) => setTimeout(r, 2500));
      if (this.settings.get().autoLaunchBlender) {
        try {
          await this.connect();
        } catch {
          // Blender 起動直後はアドオン初期化前のことがある
          await new Promise((r) => setTimeout(r, 3000));
          await this.connect();
        }
      }
      return { ok: true, message: 'Blender を起動しました' };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.setStatus({ lastError: message });
      return { ok: false, message };
    }
  }

  async call(method: string, params: Record<string, unknown> = {}, timeoutMs = 60000): Promise<unknown> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('Blender に接続されていません');
    }
    const id = randomUUID();
    const request: JsonRpcRequest = { jsonrpc: '2.0', id, method, params };

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`RPC timeout: ${method}`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      this.ws!.send(JSON.stringify(request));
    });
  }

  async execute(method: string, params: Record<string, unknown> = {}): Promise<unknown> {
    try {
      const result = await this.call(method, params);
      this.db.insertOperation(method, params, result, true);
      return result;
    } catch (err) {
      this.db.insertOperation(method, params, { error: String(err) }, false);
      throw err;
    }
  }

  private rejectAllPending(reason: string): void {
    for (const [id, p] of this.pending) {
      clearTimeout(p.timer);
      p.reject(new Error(reason));
      this.pending.delete(id);
    }
  }
}
