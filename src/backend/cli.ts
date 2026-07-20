/**
 * Electron 無しで API サーバーだけ起動する CLI
 * 例: npx tsx src/backend/cli.ts
 */
import path from 'node:path';
import os from 'node:os';
import { bootstrapServices } from './services/bootstrap.js';

const userData = path.join(os.homedir(), '.blender-ai-assistant');
const port = Number(process.env.API_PORT ?? 3920);

const services = await bootstrapServices(userData, port);
console.log(`Blender AI Assistant API: http://127.0.0.1:${port}`);
console.log(`User data: ${userData}`);

process.on('SIGINT', async () => {
  await services.stop();
  process.exit(0);
});
