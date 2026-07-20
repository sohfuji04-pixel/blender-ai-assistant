import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bootstrapServices, type AppServices } from '../backend/services/bootstrap.js';
import { IPC_CHANNELS } from '../shared/ipc.js';
import { GAME_TEMPLATES } from '../shared/templates.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let mainWindow: BrowserWindow | null = null;
let services: AppServices | null = null;

async function createWindow(): Promise<void> {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'Blender AI Assistant',
    backgroundColor: '#0f1419',
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    await mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    await mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

function registerIpc(): void {
  if (!services) return;
  const s = services;

  ipcMain.handle(IPC_CHANNELS.settingsGet, () => s.settings.get());
  ipcMain.handle(IPC_CHANNELS.settingsSave, (_e, partial) => s.settings.save(partial));
  ipcMain.handle(IPC_CHANNELS.blenderStatus, () => s.blender.getStatus());
  ipcMain.handle(IPC_CHANNELS.blenderConnect, () => s.blender.connect());
  ipcMain.handle(IPC_CHANNELS.blenderDisconnect, () => s.blender.disconnect());
  ipcMain.handle(IPC_CHANNELS.blenderLaunch, () => s.blender.launch(s.pythonBootstrapPath));
  ipcMain.handle(IPC_CHANNELS.blenderExecute, (_e, method: string, params?: Record<string, unknown>) =>
    s.blender.execute(method, params ?? {}),
  );
  ipcMain.handle(IPC_CHANNELS.chatSend, (_e, content: string) => s.chat.send(content));
  ipcMain.handle(IPC_CHANNELS.chatCancel, (_e, id: string) => s.chat.cancel(id));
  ipcMain.handle(IPC_CHANNELS.chatRerun, (_e, id: string) => s.chat.rerun(id));
  ipcMain.handle(IPC_CHANNELS.chatHistory, () => s.chat.getHistory());
  ipcMain.handle(IPC_CHANNELS.templatesList, () =>
    GAME_TEMPLATES.map((t) => ({
      id: t.id,
      label: t.label,
      description: t.description,
      category: t.category,
    })),
  );
  ipcMain.handle(IPC_CHANNELS.templatesRun, (_e, id: string) => {
    const t = GAME_TEMPLATES.find((x) => x.id === id);
    if (!t) throw new Error('template not found');
    return s.blender.execute('template.run', { key: t.blenderKey });
  });

  s.blender.on('status', (status) => {
    mainWindow?.webContents.send(IPC_CHANNELS.connectionChanged, status);
  });
  s.events.on('chat:progress', (msg) => {
    mainWindow?.webContents.send(IPC_CHANNELS.chatProgress, msg);
  });
}

app.whenReady().then(async () => {
  services = await bootstrapServices(app.getPath('userData'), 3920);
  registerIpc();
  await createWindow();

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) await createWindow();
  });
});

app.on('window-all-closed', async () => {
  if (services) await services.stop();
  if (process.platform !== 'darwin') app.quit();
});
