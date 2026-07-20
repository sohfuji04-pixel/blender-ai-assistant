import fs from 'node:fs';
import path from 'node:path';
import type { AppSettings } from '../../shared/ipc.js';

const DEFAULTS: AppSettings = {
  openaiApiKey: '',
  openaiModel: 'gpt-4o-mini',
  blenderPath: '',
  blenderHost: '127.0.0.1',
  blenderPort: 8765,
  autoLaunchBlender: true,
  autoReconnect: true,
  language: 'ja',
  theme: 'dark',
};

/**
 * 設定の JSON 永続化
 */
export class SettingsService {
  private settings: AppSettings;

  constructor(private readonly filePath: string) {
    this.settings = this.load();
  }

  private load(): AppSettings {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf-8')) as Partial<AppSettings>;
        return { ...DEFAULTS, ...raw };
      }
    } catch {
      // fall through to defaults
    }
    return { ...DEFAULTS };
  }

  get(): AppSettings {
    return { ...this.settings };
  }

  save(partial: Partial<AppSettings>): AppSettings {
    this.settings = { ...this.settings, ...partial };
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(this.settings, null, 2), 'utf-8');
    return this.get();
  }
}
