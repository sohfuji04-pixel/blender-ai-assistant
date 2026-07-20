import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EventEmitter } from 'node:events';
import { DatabaseService } from '../database/DatabaseService.js';
import { LogService } from './LogService.js';
import { SettingsService } from './SettingsService.js';
import { BlenderConnectionService } from '../blender/BlenderConnectionService.js';
import { AIChatService } from './AIChatService.js';
import { PluginHost } from '../plugins/PluginHost.js';
import { createApiServer, type BackendContext } from './createApiServer.js';
import { examplePlugin } from '../plugins/examplePlugin.js';
import type { ChatMessageDto } from '../../shared/ipc.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface AppServices extends BackendContext {
  log: LogService;
  events: EventEmitter;
  stop: () => Promise<void>;
}

/**
 * DI コンテナ相当 — Clean Architecture の Composition Root
 */
export async function bootstrapServices(
  userDataPath: string,
  apiPort = 3920,
): Promise<AppServices> {
  const db = new DatabaseService(path.join(userDataPath, 'data', 'app.json'));
  const log = new LogService(db);
  const settings = new SettingsService(path.join(userDataPath, 'settings.json'));
  const blender = new BlenderConnectionService(settings, log, db);
  const events = new EventEmitter();

  const plugins = new PluginHost((pluginId) => ({
    log: (level, message, meta) => log.log(level, `[plugin:${pluginId}] ${message}`, meta),
    executeBlender: (method, params) => blender.execute(method, params),
    registerTool: () => undefined,
  }));
  plugins.register(examplePlugin);
  await plugins.activateAll();

  const pythonBootstrapPath = path.resolve(__dirname, '../python/bootstrap.py');

  const chat = new AIChatService(settings, blender, db, log, plugins, (msg: ChatMessageDto) => {
    events.emit('chat:progress', msg);
  });

  const ctx: BackendContext = {
    chat,
    blender,
    settings,
    db,
    plugins,
    pythonBootstrapPath,
  };

  const { listen } = createApiServer(ctx);
  const server = listen(apiPort);
  log.info(`API listening on http://127.0.0.1:${apiPort}`);

  return {
    ...ctx,
    log,
    events,
    stop: async () => {
      await blender.disconnect();
      db.close();
      server.close();
    },
  };
}
