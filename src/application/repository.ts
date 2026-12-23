import type { DietTargetsSetting } from '../domain/dietTargets';
import type { OnboardingSetting } from '../domain/onboardingAnswers';
import type { Aberturas, Via } from '../domain/aberturas';
import type { ConfigSemana } from '../domain/metaSemana';
import type { Prompts, Usage } from '../domain/userData';
export type { Prompts, Usage };
export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
// Campos adicionais preservam formatos legados e extensões sem normalização destrutiva.
export type Payload = Record<string, any>;
export interface Exercise extends Payload { n: string; s: number[]; r: string[]; m: string; t?: string; rest?: number;
 /** ADR 021 (redesenho v2), opcionais: RIR do exercício (no lugar do RIR da semana), mínimo de séries ("1–2"), nota de cuidado e ids das alternativas no plano. */
 rir?: string; smin?: number; nota?: string; alt?: string[];
 /** T5.4: sem RIR na divisão do dono (Pallof press, Prancha): não recebe o RIR da semana; mostra só séries × repetições ou tempo. */
 semRir?: boolean }
export interface Session extends Payload { name: string; sub?: string; min?: string; ex: string[] }
export interface Plan extends Payload { ex: Record<string, Exercise>; sess: Record<string, Session>; order: string[]; alt?: string; cond?: string[]; /** RIR por semana (12 textos); lido via rirSequence, que cai no padrão se inválido. */ rir?: string[] }
export type WorkoutFeel = 'leve' | 'medida' | 'pesado';
export interface WorkoutMeta {
 sessionId: string; startedAt: number; finishedAt?: number; status: 'partial' | 'done'; sets: number; volume: number;
 skipped?: string[]; later?: string[]; feel?: WorkoutFeel;
}
export interface DayRecord extends Payload { log?: Record<string, Payload[]>; done?: boolean; feel?: number; over?: string; cond?: Payload; notes?: Record<string, string>; diet?: Payload;
 workout?: WorkoutMeta; // legado: mantido igual ao último treino tocado; leia via src/domain/workoutRecord
 workouts?: Record<string, WorkoutMeta>; // um registro por treino do dia, chave = sessionId
 acts?: Partial<Record<'gym'|'bjj'|'volei'|'esporte'|'cond', boolean>>;
 /** ADR 026 (issue #25), opcionais: resposta ao "E hoje?" e o que ficou combinado para o dia seguinte. */
 resp?: 'nao' | 'vou'; amanha?: 'academia' | 'bjj' | 'volei' | 'esporte' | 'nao' }
export type ReminderType = 'treino' | 'dieta' | /** Resumo da semana, no domingo (issue #32). */ 'semana';
export type ReminderTimes = Partial<Record<ReminderType, string>>;
export interface PushSettings { code?: string; times: ReminderTimes; hours?: ReminderTimes }
export interface StateV3 extends Payload {
 v: 3; revision: number;
 catalog: { plan: Plan; diet: Payload; recipes: Payload[]; revision: number; [key: string]: any };
 settings: { start: string; /** ADR 028 (issue #34), opcional: meta por semana e atividades da pessoa. */ semana?: ConfigSemana; startConfirmed?: boolean; /** T5.5: dia real em que o plano começou, dentro da semana de `start` (ver primeiroDiaDoPlano). */ firstDay?: string; dietTargets?: DietTargetsSetting; onboarding?: OnboardingSetting; sched: Payload[]; theme: 'auto'|'light'|'dark'; sleepOk?: Record<string, boolean>; profile?: { name: string; goal: string; age?: number; weightKg?: number; heightCm?: number }; notifications?: { enabled: boolean; restEnd: boolean; push?: PushSettings };
  /** ADR 011 (1.3): último plano de amigo aplicado; `undoKey` aponta para `recovery['plan-import-undo:<t>']` (1 nível). */ planImport?: { v: 1; appliedOn: string; name: string; undoKey?: string }; [key: string]: any };
 history: { days: Record<string, DayRecord>; measurements: Record<string, Payload>; [key: string]: any };
 snapshots: Record<string, Payload>; recovery: Record<string, Payload>;
 meta: { initializedAt: number; updatedAt: number; migrationCompleted: boolean; migrationStatus?: 'none'|'completed'|'pending'|'invalid'; lastBackupGeneratedAt: number|null; lastBackupConfirmedAt: number|null;
  /** ADR 011 (1.2): dias de uso desde o último backup confirmado; atualizado só por `save`, na mesma transação. */ usage?: Usage;
  /** ADR 011 (1.2 e 1.4): pedidos já mostrados e adiamento do lembrete. */ prompts?: Prompts;
  /** ADR 026 (issue #26): dias em que o app abriu e se veio de um lembrete. Só neste aparelho. */ aberturas?: Aberturas; [key: string]: any };
}
export type ErrorCode = 'unavailable'|'quota'|'conflict'|'validation'|'future-version'|'blocked'|'transaction';
export class RepositoryError extends Error { constructor(public code: ErrorCode, message: string) { super(message); this.name = 'RepositoryError'; } }
export interface MigrationSource { id: string; label: string; version: 1|2; days: number; measurements: number; warnings: string[] }
export type Initialization = { status: 'ready'; state: StateV3; warnings: string[] } | { status: 'migration-conflict'; state: StateV3; sources: MigrationSource[] };
export interface RepositoryEvent { status: 'saving'|'saved'|'error'|'external-change'; revision?: number; error?: RepositoryError }
export interface ImportPreview { token: string; sourceVersion: 1|2|3; expectedRevision: number; summary: { days: number; measurements: number; exercises: number; sessions: number }; warnings: string[] }
export interface Protection { persistence: 'granted'|'denied'|'unavailable'|'error'|'not-requested'; usage?: number; quota?: number; lastBackupGeneratedAt: number|null; lastBackupConfirmedAt: number|null; backupDue: boolean; message?: string }
export interface Repository {
 initialize(): Promise<Initialization>; read(): Promise<StateV3>;
 save(input: { state: StateV3; expectedRevision: number }): Promise<StateV3>;
 subscribe(listener: (event: RepositoryEvent) => void): () => void;
 export(): Promise<{ text: string; filename: string; generatedAt: number; revision: number }>;
 prepareImport(text: string): Promise<ImportPreview>;
 confirmImport(input: { token: string; expectedRevision: number }): Promise<StateV3>;
 selectMigration(input: { sourceId: string; expectedRevision: number }): Promise<StateV3>;
 confirmBackup(input: { expectedRevision: number }): Promise<StateV3>;
 protection(input?: { requestPersistence?: boolean }): Promise<Protection>;
 /** "Agora não" no lembrete de backup: grava `meta.prompts.backupSnoozedOn` = hoje (some até o dia seguinte). */
 snoozeBackup(input: { expectedRevision: number }): Promise<StateV3>;
 /** Registra que um pedido apareceu: `persist` grava `meta.prompts.persistAskedAt`; `install`, `installShownAt` (instante atual). */
 /** Um registro por dia; abrir de novo não grava. Não conta como dia de uso para o backup. */ markOpening(input: { via: Via }): Promise<StateV3>;
 markPrompt(input: { prompt: 'persist'|'install'; expectedRevision: number }): Promise<StateV3>;
 close(): void;
}
export interface RepositoryOptions { basePath?: string; /** Nome do banco (só `src/data/` usa; a demo usa `treino12:demo:<base>`). */ dbName?: string; now?: () => number; indexedDB?: IDBFactory|null; storage?: Pick<Storage, 'getItem'>|null; storageManager?: Partial<Pick<StorageManager, 'persist'|'persisted'|'estimate'>>|null }

