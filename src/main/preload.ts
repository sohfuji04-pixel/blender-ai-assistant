import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS, type BlenderAIBridge, type ChatMessageDto, type BlenderConnectionStatus, type AppSettings } from '../shared/ipc.js';

const bridge: BlenderAIBridge = {
  getSettings: () => ipcRenderer.invoke(IPC_CHANNELS.settingsGet),
  saveSettings: (settings: Partial<AppSettings>) =>
    ipcRenderer.invoke(IPC_CHANNELS.settingsSave, settings),
  getConnectionStatus: () => ipcRenderer.invoke(IPC_CHANNELS.blenderStatus),
  connectBlender: () => ipcRenderer.invoke(IPC_CHANNELS.blenderConnect),
  disconnectBlender: () => ipcRenderer.invoke(IPC_CHANNELS.blenderDisconnect),
  launchBlender: () => ipcRenderer.invoke(IPC_CHANNELS.blenderLaunch),
  sendChat: (content: string) => ipcRenderer.invoke(IPC_CHANNELS.chatSend, content),
  cancelChat: (messageId: string) => ipcRenderer.invoke(IPC_CHANNELS.chatCancel, messageId),
  rerunChat: (messageId: string) => ipcRenderer.invoke(IPC_CHANNELS.chatRerun, messageId),
  getChatHistory: () => ipcRenderer.invoke(IPC_CHANNELS.chatHistory),
  executeCommand: (method, params) =>
    ipcRenderer.invoke(IPC_CHANNELS.blenderExecute, method, params),
  listTemplates: () => ipcRenderer.invoke(IPC_CHANNELS.templatesList),
  runTemplate: (id) => ipcRenderer.invoke(IPC_CHANNELS.templatesRun, id),
  onConnectionChanged: (cb) => {
    const listener = (_: unknown, status: BlenderConnectionStatus) => cb(status);
    ipcRenderer.on(IPC_CHANNELS.connectionChanged, listener);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.connectionChanged, listener);
  },
  onChatProgress: (cb) => {
    const listener = (_: unknown, msg: ChatMessageDto) => cb(msg);
    ipcRenderer.on(IPC_CHANNELS.chatProgress, listener);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.chatProgress, listener);
  },
};

contextBridge.exposeInMainWorld('blenderAI', bridge);
