import express from 'express';
import cors from 'cors';
import type { Server } from 'node:http';
import type { AIChatService } from '../services/AIChatService.js';
import type { BlenderConnectionService } from '../blender/BlenderConnectionService.js';
import type { SettingsService } from '../services/SettingsService.js';
import type { DatabaseService } from '../database/DatabaseService.js';
import type { PluginHost } from '../plugins/PluginHost.js';
import { AssetLibraryService } from './AssetLibraryService.js';
import { GAME_TEMPLATES } from '../../shared/templates.js';
import { createMcpHandler } from '../mcp/McpServer.js';

export interface BackendContext {
  chat: AIChatService;
  blender: BlenderConnectionService;
  settings: SettingsService;
  db: DatabaseService;
  plugins: PluginHost;
  pythonBootstrapPath: string;
}

/**
 * Express HTTP API（Electron からも外部クライアントからも利用可）
 */
export function createApiServer(ctx: BackendContext): {
  app: express.Express;
  listen: (port: number) => Server;
} {
  const app = express();
  const assets = new AssetLibraryService(ctx.db);
  app.use(cors());
  app.use(express.json({ limit: '4mb' }));

  const mcp = createMcpHandler(ctx.blender, ctx.plugins);
  app.use(async (req, res, next) => {
    const handled = await mcp(req, res);
    if (!handled) next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, name: 'blender-ai-assistant' });
  });

  app.get('/api/settings', (_req, res) => {
    const s = ctx.settings.get();
    res.json({ ...s, openaiApiKey: s.openaiApiKey ? '********' : '' });
  });

  app.put('/api/settings', (req, res) => {
    res.json(ctx.settings.save(req.body));
  });

  app.get('/api/blender/status', (_req, res) => {
    res.json(ctx.blender.getStatus());
  });

  app.post('/api/blender/connect', async (_req, res) => {
    try {
      res.json(await ctx.blender.connect());
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.post('/api/blender/disconnect', async (_req, res) => {
    await ctx.blender.disconnect();
    res.json({ ok: true });
  });

  app.post('/api/blender/launch', async (_req, res) => {
    res.json(await ctx.blender.launch(ctx.pythonBootstrapPath));
  });

  app.post('/api/blender/execute', async (req, res) => {
    try {
      const { method, params } = req.body as {
        method: string;
        params?: Record<string, unknown>;
      };
      const result = await ctx.blender.execute(method, params ?? {});
      res.json({ result });
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.get('/api/chat/history', (_req, res) => {
    res.json(ctx.chat.getHistory());
  });

  app.post('/api/chat', async (req, res) => {
    const { content } = req.body as { content: string };
    res.json(await ctx.chat.send(content));
  });

  app.post('/api/chat/:id/cancel', async (req, res) => {
    await ctx.chat.cancel(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/chat/:id/rerun', async (req, res) => {
    res.json(await ctx.chat.rerun(req.params.id));
  });

  app.get('/api/templates', (_req, res) => {
    res.json(
      GAME_TEMPLATES.map((t) => ({
        id: t.id,
        label: t.label,
        description: t.description,
        category: t.category,
      })),
    );
  });

  app.post('/api/templates/:id/run', async (req, res) => {
    try {
      const t = GAME_TEMPLATES.find((x) => x.id === req.params.id);
      if (!t) {
        res.status(404).json({ error: 'template not found' });
        return;
      }
      const result = await ctx.blender.execute('template.run', {
        key: t.blenderKey,
        ...(req.body ?? {}),
      });
      res.json({ result });
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.get('/api/assets', (req, res) => {
    res.json(
      assets.list({
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        tag: typeof req.query.tag === 'string' ? req.query.tag : undefined,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        favorite: req.query.favorite === '1' || req.query.favorite === 'true',
      }),
    );
  });

  app.post('/api/assets', (req, res) => {
    res.json(assets.save(req.body));
  });

  app.post('/api/assets/:id/favorite', (req, res) => {
    const updated = assets.setFavorite(req.params.id, Boolean(req.body?.favorite));
    if (!updated) {
      res.status(404).json({ error: 'not found' });
      return;
    }
    res.json(updated);
  });

  app.get('/api/plugins', (_req, res) => {
    res.json(ctx.plugins.list());
  });

  return {
    app,
    listen: (port: number) => app.listen(port),
  };
}
