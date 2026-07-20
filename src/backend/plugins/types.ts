/**
 * Plugin 契約
 * Marketplace 対応を見据えた最小インターフェース
 */
export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  author?: string;
  /** 依存する Blender メソッド（任意） */
  providesMethods?: string[];
  /** UI に出すテンプレート */
  templates?: Array<{
    id: string;
    label: string;
    description: string;
    category: string;
  }>;
}

export interface PluginContext {
  log: (level: 'info' | 'warn' | 'error', message: string, meta?: unknown) => void;
  executeBlender: (method: string, params?: Record<string, unknown>) => Promise<unknown>;
  registerTool: (tool: PluginTool) => void;
}

export interface PluginTool {
  name: string;
  description: string;
  parameters: Record<string, unknown>; // JSON Schema
  execute: (args: Record<string, unknown>) => Promise<unknown>;
}

export interface BlenderAIPlugin {
  manifest: PluginManifest;
  activate(ctx: PluginContext): Promise<void> | void;
  deactivate?(): Promise<void> | void;
}
