import { TYPES, type Enrollment, type ReminderType, type Subscription } from './api.ts';

export interface Record extends Enrollment {
  hash: string;
  ultimoEnvio: Partial<{ [K in ReminderType]: string }>;
  atualizado: number;
}
export interface ScheduleStore {
  list(): Iterable<Record>;
  reserve(previous: Record, next: Record): boolean;
  remove(record: Record): void;
}

const MINUTE = 60_000;
const SIXTY_DAYS = 60 * 24 * 60 * MINUTE;
// Uma semana sem o app abrir: para de avisar, sem apagar. O app pergunta na volta se a pessoa quer retomar.
const PAUSE_AFTER = 7 * 24 * 60 * MINUTE;
const weekday = (date: string) => (new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7;

function localWindow(tz: string, now: number): [string, string][] {
  const format = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const minutes: [string, string][] = [];
  for (let i = 0; i < 15; i++) {
    const parts = Object.fromEntries(format.formatToParts(now - i * MINUTE).map(part => [part.type, part.value]));
    minutes.push([`${parts.hour}:${parts.minute}`, `${parts.year}-${parts.month}-${parts.day}`]);
  }
  return minutes;
}

export function dueReminders(record: Record, now: number, window = localWindow(record.tz, now)): [ReminderType, string][] {
  const due: [ReminderType, string][] = [];
  for (const type of TYPES) {
    const match = window.find(([time, date]) => (type === 'semana' ? `${weekday(date)} ${time}` : time) === record[type]);
    if (match && type === 'treino' && record.treinoQuietoAte && match[1] <= record.treinoQuietoAte) continue;
    if (match && (!record.ultimoEnvio[type] || record.ultimoEnvio[type] < match[1])) due.push([type, match[1]]);
  }
  return due;
}

export async function runSchedule(
  store: ScheduleStore,
  scheduled: number,
  now: number,
  send: (record: Subscription, type: ReminderType) => Promise<number>,
): Promise<void> {
  const windows = new Map<string, [string, string][]>();
  const deliveries: (() => Promise<void>)[] = [];
  for (const record of store.list()) {
    if (record.atualizado <= now - SIXTY_DAYS) {
      store.remove(record);
      continue;
    }
    if (record.atualizado <= now - PAUSE_AFTER) continue;
    const window = windows.get(record.tz) ?? localWindow(record.tz, scheduled);
    windows.set(record.tz, window);
    const due = dueReminders(record, scheduled, window);
    if (!due.length) continue;
    deliveries.push(async () => {
      let previous = record;
      for (const [type, date] of due) {
        const next = { ...previous, ultimoEnvio: { ...previous.ultimoEnvio, [type]: date } };
        // Reserva persistida antes da rede: evita duplicatas e respeita alterações simultâneas.
        if (!store.reserve(previous, next)) return;
        const status = await send(next.subscription, type).catch(() => 502);
        if (status === 404 || status === 410) {
          store.remove(next);
          return;
        }
        previous = next;
      }
    });
  }
  for (let i = 0; i < deliveries.length; i += 3) {
    await Promise.all(deliveries.slice(i, i + 3).map(deliver => deliver()));
  }
}
