import { DurableObject } from 'cloudflare:workers';
import { handleRequest, type Action, type PushType, type Subscription } from './api.ts';
import { createLimits } from './limits.ts';
import { runSchedule, type Record } from './schedule.ts';
import { sendPush, type VapidKeys } from './web-push.ts';

// Até dois pushes por inscrição, abaixo das 50 subrequisições por execução no plano grátis.
const PAGE_SIZE = 24;

interface Env {
  REMINDERS: DurableObjectNamespace<Reminders>;
  VAPID: string;
}

export class Reminders extends DurableObject<Env> {
  private get sql() { return this.ctx.storage.sql; }

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql.exec('CREATE TABLE IF NOT EXISTS enrollments (hash TEXT PRIMARY KEY, data TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS limits (key TEXT PRIMARY KEY, window INTEGER, expires INTEGER, total INTEGER)');
  }

  async allow(hash: string, route: string): Promise<boolean> {
    return createLimits((key, window, expires, max) => {
      const [result] = this.sql.exec<{ total: number }>(
        'INSERT INTO limits VALUES (?, ?, ?, 1) ON CONFLICT(key) DO UPDATE SET ' +
        'total = CASE WHEN window = excluded.window THEN min(total + 1, ?) ELSE 1 END, ' +
        'window = excluded.window, expires = excluded.expires RETURNING total',
        key, window, expires, max + 1,
      ).toArray();
      return result.total <= max;
    })(hash, route, Date.now());
  }

  async operate(hash: string, action: Action): Promise<number> {
    if (action.kind === 'delete') {
      this.sql.exec('DELETE FROM enrollments WHERE hash = ?', hash);
      return 204;
    }
    const [row] = this.sql.exec<{ data: string }>('SELECT data FROM enrollments WHERE hash = ?', hash).toArray();
    const previous = row ? JSON.parse(row.data) as Record : undefined;
    if (action.kind === 'put') {
      const record: Record = { ...action.data, hash, ultimoEnvio: previous?.ultimoEnvio ?? {}, atualizado: Date.now() };
      this.sql.exec('INSERT OR REPLACE INTO enrollments VALUES (?, ?)', hash, JSON.stringify(record));
      return 204;
    }
    if (!previous) return 404;
    const status = await this.send(previous.subscription, 'teste').catch(() => 502);
    if (status === 404 || status === 410) {
      this.remove(previous);
      return 404;
    }
    return status >= 200 && status < 300 ? 204 : 502;
  }

  private remove(record: Record) {
    this.sql.exec('DELETE FROM enrollments WHERE hash = ? AND data = ?', record.hash, JSON.stringify(record));
  }

  private send(subscription: Subscription, type: PushType) {
    return sendPush(subscription, type, JSON.parse(this.env.VAPID) as VapidKeys);
  }

  async tick(scheduled: number, after: string): Promise<string | null> {
    const now = Date.now();
    if (!after) this.sql.exec('DELETE FROM limits WHERE expires <= ?', now);
    const rows = this.sql.exec<{ hash: string; data: string }>(
      'SELECT hash, data FROM enrollments WHERE hash > ? ORDER BY hash LIMIT ?', after, PAGE_SIZE,
    ).toArray();
    await runSchedule({
      list: () => rows.map(row => JSON.parse(row.data) as Record),
      reserve: (previous, next) => this.sql.exec(
        'UPDATE enrollments SET data = ? WHERE hash = ? AND data = ?',
        JSON.stringify(next), previous.hash, JSON.stringify(previous),
      ).rowsWritten === 1,
      remove: record => this.remove(record),
    }, scheduled, now, (subscription, type) => this.send(subscription, type));
    return rows.length === PAGE_SIZE ? rows[PAGE_SIZE - 1].hash : null;
  }
}

export default {
  fetch(request, env) {
    return handleRequest(request, env.REMINDERS.getByName('fitnez'));
  },
  async scheduled(event, env) {
    const coordinator = env.REMINDERS.getByName('fitnez');
    let after: string | null = '';
    while (after !== null) after = await coordinator.tick(event.scheduledTime, after);
  },
} satisfies ExportedHandler<Env>;
