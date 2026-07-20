import type { DatabaseService } from '../database/DatabaseService.js';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/**
 * 構造化ログ — SQLite + コンソール
 */
export class LogService {
  constructor(
    private readonly db: DatabaseService,
    private readonly alsoConsole = true,
  ) {}

  log(level: LogLevel, message: string, meta?: unknown): void {
    this.db.insertLog(level, message, meta);
    if (this.alsoConsole) {
      const prefix = `[${level.toUpperCase()}]`;
      if (meta !== undefined) {
        console[level === 'debug' ? 'log' : level](prefix, message, meta);
      } else {
        console[level === 'debug' ? 'log' : level](prefix, message);
      }
    }
  }

  debug(message: string, meta?: unknown): void {
    this.log('debug', message, meta);
  }
  info(message: string, meta?: unknown): void {
    this.log('info', message, meta);
  }
  warn(message: string, meta?: unknown): void {
    this.log('warn', message, meta);
  }
  error(message: string, meta?: unknown): void {
    this.log('error', message, meta);
  }
}
