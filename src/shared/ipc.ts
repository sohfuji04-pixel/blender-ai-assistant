/**
 * IPC / Preload ブリッジ契約
 * Electron main ↔ renderer の境界を型安全に保つ
 */
export interface BlenderConnectionStatus {
  connected: boolean;
  blenderVersion: string | null;
  host: string;
  port: number;
  lastError: string | null;
  pid: number | null;
}

export interface ChatMessageDto {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  createdAt: string;
  toolCalls?: ToolCallDto[];
  status?: 'pending' | 'running' | 'done' | 'error' | 'cancelled';
  progress?: number;
  codeBlocks?: CodeBlockDto[];
}

export interface ToolCallDto {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  result?: unknown;
  error?: string;
}

export interface CodeBlockDto {
  language: string;
  code: string;
}

export interface AppSettings {
  openaiApiKey: string;
  openaiModel: string;
  blenderPath: string;
  blenderHost: string;
  blenderPort: number;
  autoLaunchBlender: boolean;
  autoReconnect: boolean;
  language: 'ja' | 'en';
  theme: 'dark' | 'light';
}

export interface BlenderAIBridge {
  getSettings: () => Promise<AppSettings>;
  saveSettings: (settings: Partial<AppSettings>) => Promise<AppSettings>;
  getConnectionStatus: () => Promise<BlenderConnectionStatus>;
  connectBlender: () => Promise<BlenderConnectionStatus>;
  disconnectBlender: () => Promise<void>;
  launchBlender: () => Promise<{ ok: boolean; message: string }>;
  sendChat: (content: string) => Promise<ChatMessageDto>;
  cancelChat: (messageId: string) => Promise<void>;
  rerunChat: (messageId: string) => Promise<ChatMessageDto>;
  getChatHistory: () => Promise<ChatMessageDto[]>;
  executeCommand: (method: string, params?: Record<string, unknown>) => Promise<unknown>;
  listTemplates: () => Promise<TemplateInfo[]>;
  runTemplate: (id: string) => Promise<unknown>;
  onConnectionChanged: (cb: (status: BlenderConnectionStatus) => void) => () => void;
  onChatProgress: (cb: (msg: ChatMessageDto) => void) => () => void;
}

export interface TemplateInfo {
  id: string;
  label: string;
  description: string;
  category: string;
}

export const IPC_CHANNELS = {
  settingsGet: 'settings:get',
  settingsSave: 'settings:save',
  blenderStatus: 'blender:status',
  blenderConnect: 'blender:connect',
  blenderDisconnect: 'blender:disconnect',
  blenderLaunch: 'blender:launch',
  blenderExecute: 'blender:execute',
  chatSend: 'chat:send',
  chatCancel: 'chat:cancel',
  chatRerun: 'chat:rerun',
  chatHistory: 'chat:history',
  chatProgress: 'chat:progress',
  connectionChanged: 'blender:connection-changed',
  templatesList: 'templates:list',
  templatesRun: 'templates:run',
} as const;
