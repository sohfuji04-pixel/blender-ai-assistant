import type { IncomingMessage, ServerResponse } from 'node:http';
import { listMcpToolSchemas } from './toolDefinitions.js';
import type { BlenderConnectionService } from '../blender/BlenderConnectionService.js';
import type { PluginHost } from '../plugins/PluginHost.js';

/**
 * 最小 MCP 互換 HTTP エンドポイント
 * Cursor / 外部クライアントから Blender Tool を呼べる
 */
export function createMcpHandler(
  blender: BlenderConnectionService,
  plugins: PluginHost,
) {
  return async (req: IncomingMessage, res: ServerResponse): Promise<boolean> => {
    const url = req.url ?? '';
    if (!url.startsWith('/mcp')) return false;

    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    if (url === '/mcp/tools' && req.method === 'GET') {
      res.end(JSON.stringify({ tools: listMcpToolSchemas() }));
      return true;
    }

    if (url === '/mcp/call' && req.method === 'POST') {
      const body = await readBody(req);
      try {
        const { name, arguments: args } = JSON.parse(body) as {
          name: string;
          arguments?: Record<string, unknown>;
        };
        const pluginTool = plugins.getTool(name);
        const result = pluginTool
          ? await pluginTool.execute(args ?? {})
          : await blender.execute(name, args ?? {});
        res.end(JSON.stringify({ ok: true, result }));
      } catch (err) {
        res.statusCode = 500;
        res.end(
          JSON.stringify({
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          }),
        );
      }
      return true;
    }

    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Not found' }));
    return true;
  };
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}
