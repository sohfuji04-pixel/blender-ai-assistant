import type { BlenderAIPlugin, PluginContext, PluginTool } from './types.js';

/**
 * PluginHost — ローカル Plugin の読み込み・有効化を管理
 * 将来の Marketplace はここへ配布物を渡すだけで拡張できる
 */
export class PluginHost {
  private readonly plugins = new Map<string, BlenderAIPlugin>();
  private readonly tools = new Map<string, PluginTool>();

  constructor(private readonly createContext: (pluginId: string) => PluginContext) {}

  register(plugin: BlenderAIPlugin): void {
    if (this.plugins.has(plugin.manifest.id)) {
      throw new Error(`Plugin already registered: ${plugin.manifest.id}`);
    }
    this.plugins.set(plugin.manifest.id, plugin);
  }

  async activateAll(): Promise<void> {
    for (const [id, plugin] of this.plugins) {
      const ctx = this.createContext(id);
      const originalRegister = ctx.registerTool.bind(ctx);
      ctx.registerTool = (tool: PluginTool) => {
        this.tools.set(tool.name, tool);
        originalRegister(tool);
      };
      await plugin.activate(ctx);
    }
  }

  list(): BlenderAIPlugin['manifest'][] {
    return [...this.plugins.values()].map((p) => p.manifest);
  }

  getTool(name: string): PluginTool | undefined {
    return this.tools.get(name);
  }

  listTools(): PluginTool[] {
    return [...this.tools.values()];
  }
}
