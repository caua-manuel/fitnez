import { useCallback, useEffect, useRef, useState } from 'react';
import { useData } from '../../app/DataProvider';
import { hrefFor } from '../../app/router';
import { isLower, muscleGroupOf } from '../../domain/muscleGroups';
import { rirSequence } from '../../domain/calendar';
import { suggestNext } from '../../domain/progression';
import { adjustRest, restRemaining, type SavedRest } from '../../domain/restTimer';
import { canFinish, currentSetIndex, exerciseStatus, moveLater, nextPending, pending, progress, queue, skipExercise, skipSet, unskipExercise, unskipSet } from '../../domain/sessionFlow';
import { countDoneSets, parseNumber, sessionVolume, setsForWeek } from '../../domain/workout';
import { confirmSet, lastWorkingSession, placeholderFor, workingHistory } from '../../domain/setPlaceholder';
import type { Placeholder } from '../../domain/setPlaceholder';
import { personalRecords, recordForSet } from '../../domain/records';
import { exercisesWithSwaps, extraSwapOptions, setDaySwap, swapOptions, swapPrescription } from '../../domain/swap';
import { exerciseSourceId } from '../../domain/exerciseImages';
import { TrocarExercicio } from './TrocarExercicio';
import { GENERAL_WARMUP_TEXT, WARMUP_TEXT, warmupSets } from '../../domain/warmup';
import { BARBELL_EXERCISES } from '../../domain/plates';
import type { MenuItem } from '../../ui/Menu';
import { Sheet } from '../../ui/Sheet';
import { showToast } from '../../ui/UndoToast';
import { ComoFazerSheet, ExercicioSheet, HistoricoRapido, preloadExercicio } from './lazy';
import { AnilhasSheet } from './Anilhas';
import { recordLine } from './recordText';
import type { SetEntry } from '../../domain/workout';
import { getWorkout, listWorkouts, overlappingExercises, removePartialWorkout, upsertWorkout } from '../../domain/workoutRecord';
import type { WorkoutMeta } from '../../domain/workoutRecord';
import type { Exercise, StateV3 } from '../../application/repository';
import { notifyRestEnd } from '../../pwa/notifications';
import { recordHaptic, restEndHaptic } from '../../pwa/haptics';
import { setAnnouncement } from './announce';
import { AvisoEstagnacao } from './Estagnacao';
import { useWakeLock } from '../../pwa/wakeLock';
import { Icon } from '../../ui/icons';
import { Glyph } from './glyphs';
import { TopoExecucao, FotoExercicio } from './execucao/Elementos';
import { Descanso } from './execucao/Descanso';
import { Series } from './execucao/Series';
import { ListaTreino } from './execucao/ListaTreino';
import { CancelarTreino, ConcluirTreino } from './execucao/Confirmacoes';
import { elapsed, matchingOpen, readRest, writeOpen, writeRest } from './execucao/sessaoAberta';
import { FREE_SESSION_ID } from '../../domain/weekStreak';
import { GROUP_LABEL, freeExercises, firstIncomplete, formatDay, formatKg, normalize, planWeek, readCursor, todayIso, writeCursor } from './util';
import { applyDraft, draftKey, readDraft, writeDraft } from './rascunho';
import './treino.css';
import './execucao/execucao.css';

const DEFAULT_REST = 90;
const weighted = (ex: Exercise) => ex.m === 'kg' || ex.m === 'kgs';
const hasKgField = (ex: Exercise) => ex.m === 'kg' || ex.m === 'kgs' || ex.m === 'bw';
const kgLabel = (ex: Exercise) => ex.m === 'bw' ? 'Carga extra (kg)' : 'Carga (kg)';
const repsLabel = (ex: Exercise) => ex.m === 's' ? 'Tempo (s)' : 'Repetições';

/** Sugestão, "Antes" e aquecimento sugerido de um exercício no dia (tudo do domínio). */
function exContext(state: StateV3, exIds: string[], exId: string, day: string, week: number) {
 const plan = state.catalog.plan, days = state.history.days, ex = plan.ex[exId]!;
 const suggestion = suggestNext({ ex, week, history: workingHistory(days, exId, day), lower: isLower(muscleGroupOf(exId, ex)) });
 const previous = lastWorkingSession(days, exId, day)?.sets ?? [];
 const base = placeholderFor({ ex, week, suggestion, previous, today: [], index: 0 }).kg;
 const pos = exIds.indexOf(exId);
 const earlier = exIds.slice(0, pos < 0 ? 0 : pos).filter(e => plan.ex[e]).map(e => ({ id: e, ex: plan.ex[e]! }));
 const warm = warmupSets({ exId, ex, baseKg: base === null ? null : parseNumber(base), earlier });
 return { suggestion, previous, warm };
}

/** Séries previstas hoje (com troca, as séries do original). */
function plannedSets(state: StateV3, day: string, exId: string, week: number): number {
 const plan = state.catalog.plan, swaps = (state.history.days[day]?.swaps ?? {}) as Record<string, string>;
 const from = Object.keys(swaps).find(k => swaps[k] === exId);
 return from && plan.ex[from] ? swapPrescription(plan.ex[from]!, plan.ex[exId]!, week).sets : setsForWeek(plan.ex[exId]!, week).sets;
}

function freshRows(state: StateV3, exIds: string[], exId: string, day: string, week: number): SetEntry[] {
 const warm = exContext(state, exIds, exId, day, week).warm.map((): SetEntry => ({ kg: '', reps: '', done: false, kind: 'warm' }));
 return [...warm, ...Array.from({ length: plannedSets(state, day, exId, week) }, () => ({ kg: '', reps: '', done: false }))];
}

function initialRows(state: StateV3, exIds: string[], day: string, week: number): Record<string, SetEntry[]> {
 const rec = state.history.days[day];
 const out: Record<string, SetEntry[]> = {};
 for (const exId of exIds) {
  const saved = rec?.log?.[exId];
  if (Array.isArray(saved) && saved.length > 0) out[exId] = saved.map(r => ({ kg: String(r.kg ?? ''), reps: String(r.reps ?? ''), done: r.done === true, ...(r.kind === 'warm' ? { kind: 'warm' as const } : {}), ...(r.skip === true ? { skip: true as const } : {}) }));
  else out[exId] = freshRows(state, exIds, exId, day, week);
 }
 return out;
}

const dayExIds = (state: StateV3, id: string, day: string, picked?: string) => id === FREE_SESSION_ID ? freeExercises(state, day, picked) : exercisesWithSwaps(state.catalog.plan.sess[id]?.ex ?? [], state.history.days[day]).filter(e => state.catalog.plan.ex[e]);

/** Botão de anilhas da série ativa (exercício com barra): mostra a carga que vai montar, digitada ou sugerida. */
function PlatesButton({ kg, name, onClick }: { kg: string; name: string; onClick: () => void }) {
 return <div className="ex-plates">
  <button type="button" className="ex-plates-btn" aria-haspopup="dialog" aria-label={kg ? `Anilhas para ${kg} kg, ${name}` : `Calcular anilhas, ${name}`} onClick={onClick}>
   <Glyph name="anilha" size={20} />
   <span>{kg ? <>Anilhas para <span className="num">{kg} kg</span></> : 'Calcular anilhas'}</span>
  </button>
 </div>;
}

export function Executar({ id, day: dayParam, picked }: { id: string; day?: string; picked?: string }) {
 const { state, commit } = useData();
 const day = dayParam ?? todayIso();
 const startedRef = useRef<number>(0);
 const [rows, setRows] = useState<Record<string, SetEntry[]> | null>(null);
 const [idx, setIdx] = useState(0);
 const [now, setNow] = useState(() => Date.now());
 const [rest, setRest] = useState<SavedRest | null>(null);
 const [ended, setEnded] = useState(false);
 const [showList, setShowList] = useState(false);
 const [askCancel, setAskCancel] = useState(false);
 const [askValue, setAskValue] = useState(String(DEFAULT_REST));
 const [problem, setProblem] = useState('');
 const [saveError, setSaveError] = useState(false);
 const [busy, setBusy] = useState(false);
 const [leaving, setLeaving] = useState(false);
 const [notice, setNotice] = useState<{ exId: string; text: string } | null>(null);
 // Anúncio único da execução (série registrada, recorde, descanso, troca de exercício): uma região só.
 const [announce, setAnnounce] = useState('');
 const [open, setOpen] = useState<'guide' | 'ex' | 'hist' | 'plates' | 'swap' | 'add' | null>(null);
 // Série que abriu a calculadora de anilhas ("Usar X kg" preenche a carga dela); null = aberta pelo menu.
 const [platesFor, setPlatesFor] = useState<number | null>(null);
 const [addQ, setAddQ] = useState('');
 // Exercícios cuja lista de séries mudou de forma (aquecimento dispensado ou marcado): grava mesmo sem valores.
 const reshaped = useRef<Set<string>>(new Set());
 const [askFinish, setAskFinish] = useState(false);
 const [overlap, setOverlap] = useState<string[]>([]);
 // Pausa do cronômetro do treino (só visual e da sessão aberta; o tempo parado não entra na duração final).
 const [pausedAt, setPausedAt] = useState<number | null>(() => matchingOpen(id, day)?.pausedAt ?? null);
 const [pausedMs, setPausedMs] = useState(() => matchingOpen(id, day)?.pausedMs ?? 0);
 const endedFor = useRef<number>(0);
 const latest = useRef<Record<string, SetEntry[]> | null>(null);
 const week = state ? planWeek(state, todayIso()) : 0;
 const workout = getWorkout(state?.history.days[day], id);
 const [flow, setFlow] = useState(() => ({ skipped: workout?.skipped ?? [], later: workout?.later ?? [] }));

 // ADR 011 (2.1): retoma o descanso guardado. Ativo: segue contando; venceu há até 10 min: mostra "terminado" sem vibrar de novo.
 const restoreRef = useRef<() => void>(() => undefined);
 restoreRef.current = () => {
  const r = readRest(id, day);
  if (r.kind === 'ativo') { setRest(r.rest); setEnded(false); }
  else if (r.kind === 'terminado') { endedFor.current = r.rest.endsAt; setRest(r.rest); setEnded(true); writeRest(id, day, null); }
  else writeRest(id, day, null);
 };
 useEffect(() => {
  if (!state || rows) return;
  const rec = state.history.days[day], plan0 = state.catalog.plan;
  const own = getWorkout(rec, id);
  startedRef.current = own?.startedAt ?? Date.now();
  const ids = dayExIds(state, id, day, picked);
  const init = initialRows(state, ids, day, week);
  setRows(applyDraft(init, readDraft(draftKey(import.meta.env.BASE_URL, day, id))));
  // Retoma onde a pessoa estava; sem cursor, cai no primeiro exercício incompleto.
  setIdx(readCursor(day, id, ids.length) ?? firstIncomplete(init, ids));
  restoreRef.current();
  setFlow({ skipped: own?.skipped ?? [], later: own?.later ?? [] });
  // Aviso (sem apagar nada): séries de hoje que vieram de outro treino.
  if (!own) setOverlap(overlappingExercises(rec, plan0, id).map(e => plan0.ex[e]?.n ?? 'Exercício'));
 }, [state, rows, id, day, week, picked, commit]);
 useEffect(() => { if (rows) writeCursor(day, id, idx); }, [rows, day, id, idx]);
 // Rascunho do que foi digitado e ainda não concluído (sobrevive a bloquear o celular, fechar o app ou Voltar).
 const dKey = draftKey(import.meta.env.BASE_URL, day, id);
 const draftOff = useRef(false);
 const flushDraft = useRef<() => void>(() => undefined);
 flushDraft.current = () => { if (!draftOff.current && rows) writeDraft(dKey, latest.current ?? rows); };
 useEffect(() => {
  if (!rows) return;
  const t = setTimeout(() => flushDraft.current(), 400);
  return () => clearTimeout(t);
 }, [rows]);
 useEffect(() => { flushDraft.current(); }, [idx]);
 useEffect(() => {
  const onHide = () => { if (document.visibilityState === 'hidden') flushDraft.current(); };
  const onPageHide = () => flushDraft.current();
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', onPageHide);
  return () => { flushDraft.current(); document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', onPageHide); };
 }, []);

 useEffect(() => {
  const tick = () => setNow(Date.now());
  const t = setInterval(tick, 500);
  // Ao voltar à aba, o intervalo pode ter ficado parado: atualiza o relógio do descanso na hora.
  const onVisible = () => { if (document.visibilityState === 'visible') tick(); };
  document.addEventListener('visibilitychange', onVisible);
  return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVisible); };
 }, []);
 // Tela acesa enquanto a execução está aberta; solta ao concluir (leaving) ou ao sair (desmonta).
 useWakeLock(rows !== null && !leaving);
 useEffect(preloadExercicio, []);
 const plan = state?.catalog.plan;
 const free = id === FREE_SESSION_ID;
 const exIds = state ? dayExIds(state, id, day, picked) : [];
 const sess = free ? { name: 'Treino livre' } : plan?.sess[id];

 useEffect(() => {
  if (!rows || leaving || day !== todayIso() || workout?.status === 'done') return;
  const exId = exIds[Math.min(idx, exIds.length - 1)];
  if (!exId) return;
  const entries = rows[exId] ?? [], at = currentSetIndex(entries), ordered = queue(exIds, flow);
  const last = matchingOpen(id, day);
  writeOpen({ id, day, exId, picked, position: Math.max(1, ordered.indexOf(exId) + 1), total: ordered.length,
   series: at === null ? 0 : 1 + entries.slice(0, at).filter(s => s.kind !== 'warm').length,
   pausedAt, pausedMs, restAlert: last?.restAlert });
 }, [rows, leaving, day, workout?.status, exIds, idx, flow, id, picked, pausedAt, pausedMs]);

 useEffect(() => {
  if (!rest || ended || restRemaining(rest.endsAt, now) > 0 || endedFor.current === rest.endsAt) return;
  endedFor.current = rest.endsAt;
  setEnded(true);
  const open = matchingOpen(id, day);
  if (open) writeOpen({ ...open, restAlert: rest.endsAt });
  restEndHaptic();
  const name = plan?.ex[rest.exId]?.n ?? 'Exercício';
  notifyRestEnd(name).catch(() => undefined);
 }, [rest, ended, now, id, day, plan]);

 // Mede a altura real do rodapé fixo e a publica em --ex-footer-h (espaçador e scroll-padding dependem dela).
 const observer = useRef<ResizeObserver | null>(null);
 const footerRef = useCallback((node: HTMLDivElement | null) => {
  observer.current?.disconnect(); observer.current = null;
  const root = document.documentElement;
  if (!node) { root.style.removeProperty('--ex-footer-h'); return; }
  const publish = () => root.style.setProperty('--ex-footer-h', `${Math.ceil(node.getBoundingClientRect().height)}px`);
  publish();
  if (typeof ResizeObserver !== 'undefined') { observer.current = new ResizeObserver(publish); observer.current.observe(node); }
 }, []);

 const back = <a className="tr-back" href={hrefFor({ tab: 'treino', view: 'detalhe', id })}>← Voltar</a>;
 const togglePause = () => {
  if (pausedAt === null) setPausedAt(Date.now());
  else { setPausedMs(ms => ms + (Date.now() - pausedAt)); setPausedAt(null); }
 };
 if (!state || !plan) return null;
 if (!sess) return <section className="card"><p>Treino não encontrado.</p><a className="tr-back" href={hrefFor({ tab: 'treino', view: 'lista' })}>← Voltar aos treinos</a></section>;
 if (!rows || exIds.length === 0) return <section className="card">{exIds.length === 0 && rows ? <div className="tr-empty-card"><strong>Este treino não tem exercícios.</strong><p className="muted">Adicione exercícios ao treino para poder executá-lo.</p><a className="button" href={hrefFor({ tab: 'treino', view: free ? 'detalhe' : 'editar', id })}>{free ? 'Escolher exercícios' : 'Editar treino'}</a></div> : <p className="loading" role="status">Abrindo o treino…</p>}{back}</section>;

 const exId = exIds[Math.min(idx, exIds.length - 1)]!;
 const ex = plan.ex[exId]!;
 const list = rows[exId] ?? [];
 const group = muscleGroupOf(exId, ex);
 const all = exIds.map(e => rows[e] ?? []);
 const doneSets = countDoneSets(all);

 const persist = async (next: Record<string, SetEntry[]>, finish: boolean, flags = flow): Promise<boolean> => {
  const entries = exIds.map(e => next[e] ?? []);
  const sets = countDoneSets(entries), volume = sessionVolume(entries);
  const idle = pausedMs + (pausedAt !== null ? Date.now() - pausedAt : 0);
  const finishedAt = Date.now() - (finish ? idle : 0);
  const ok = await commit(draft => {
   const rec = draft.history.days[day] ?? {};
   const log = { ...(rec.log ?? {}) };
   for (const e of exIds) {
    const r = next[e] ?? [];
    const planned = plannedSets(state, day, e, week);
    if (r.some(s => s.done || s.skip || s.kg !== '' || s.reps !== '') || r.length !== planned || log[e] || reshaped.current.has(e) || flags.skipped.includes(e) || flags.later.includes(e)) log[e] = r.map(s => ({ ...s }));
   }
   const prev = getWorkout(rec, id);
   const meta: WorkoutMeta = {
    ...prev, ...flags,
    sessionId: id, startedAt: prev?.startedAt ?? startedRef.current,
    status: finish || prev?.status === 'done' ? 'done' : 'partial', sets, volume,
   };
   if (finish) meta.finishedAt = finishedAt; else if (prev?.finishedAt) meta.finishedAt = prev.finishedAt;
   // Treino livre não marca o dia de academia (não conta na sequência).
   const acts = finish && !free ? { ...(rec.acts ?? {}), gym: true } : rec.acts;
   // Só o treino `id` muda: os demais treinos do dia ficam como estão.
   draft.history.days[day] = { ...upsertWorkout({ ...rec, log }, meta), ...(acts ? { acts } : {}) };
   return draft;
  });
  setSaveError(!ok);
  return ok;
 };

 const setField = (i: number, field: 'kg' | 'reps', value: string) => {
  setProblem('');
  setRows(r => ({ ...r!, [exId]: r![exId]!.map((s, k) => k === i ? { ...s, [field]: value } : s) }));
 };

 const beginRest = (forEx: string, seconds: number) => {
  const total = seconds, endsAt = Date.now() + seconds * 1000;
  const r = { exId: forEx, endsAt, total };
  setRest(r); setNow(Date.now()); setEnded(false); writeRest(id, day, r);
 };

 const ctx = exContext(state, exIds, exId, day, week);
 const workIdx = (i: number) => list.slice(0, i).filter(s => s.kind !== 'warm').length;
 const phOf = (i: number): Placeholder => {
  if (list[i]!.kind === 'warm') {
   const w = ctx.warm[i - workIdx(i)];
   return { kg: w ? formatKg(w.kg) : null, reps: w ? String(w.reps) : null, podeConfirmar: !!w, falta: w ? null : 'reps', dica: { kg: 'kg', reps: 'reps' } };
  }
  return placeholderFor({ ex, week, suggestion: ctx.suggestion, previous: ctx.previous, today: list, index: workIdx(i) });
 };
 const bests = ex.m === 'kg' ? personalRecords(state.history.days, exId, ex, day) : null;
 const recOf = (i: number, s: SetEntry) => !bests || !s.done || s.kind === 'warm' ? null
  : recordForSet({ ex, bests, todayBefore: list.slice(0, i).filter(x => x.done && x.kind !== 'warm'), set: s, day });
 const setLabel = (s: SetEntry) => s.kg !== '' && hasKgField(ex) ? `${s.kg.replace('.', ',')} kg × ${s.reps}${ex.m === 'kgs' ? ' s' : ''}` : `${s.reps} ${ex.m === 's' ? 's' : 'repetições'}`;
 latest.current = rows;

 const toggle = (i: number) => {
  const row = list[i]!;
  if (row.skip || flow.skipped.includes(exId)) return;
  let nextRow: SetEntry, msg = '';
  if (row.done) nextRow = { ...row, done: false };
  else {
   // Campo vazio grava o placeholder (sugestão e "Antes"), com Desfazer.
   const r = confirmSet({ kg: row.kg, reps: row.reps }, phOf(i), ex, row.kind);
   if (!r.ok) { setProblem(`${r.mensagem} da série ${workIdx(i) + 1}`); return; }
   nextRow = r.set;
   if (row.kg === '' || row.reps === '') msg = `Registrado ${setLabel(nextRow)}`;
  }
  setProblem('');
  const next = { ...rows, [exId]: list.map((s, k) => k === i ? nextRow : s) };
  setRows(next);
  void persist(next, false);
  const pr = recOf(i, nextRow);
  setNotice(pr ? { exId, text: recordLine(pr) } : null);
  if (pr) recordHaptic();
  const warmRow = row.kind === 'warm', num = warmRow ? i - workIdx(i) + 1 : workIdx(i) + 1;
  const restSec = nextRow.done ? (ex.rest && ex.rest > 0 ? ex.rest : DEFAULT_REST) : null;
  setAnnounce(nextRow.done ? setAnnouncement({ warm: warmRow, n: num, m: ex.m, set: nextRow, record: pr ? recordLine(pr) : null, restSec }) : `${warmRow ? 'Aquecimento' : 'Série'} ${num} desmarcad${warmRow ? 'o' : 'a'}.`);
  // O Desfazer continua no toast, mas sem falar de novo: a frase acima já disse o que foi registrado.
  if (msg) showToast(msg, () => {
   const cur = latest.current!, back = { ...cur, [exId]: (cur[exId] ?? []).map((s, k) => k === i ? row : s) };
   setRows(back); void persist(back, false); setNotice(null); closeRest(); setAnnounce('Registro desfeito.');
  }, { silent: true });
  if (nextRow.done) {
   const uncleared = currentSetIndex(next[exId]!) !== null || nextPending(exIds, next, flow, exId) !== null;
   if (!uncleared && canFinish(next)) tryFinish(next);
   else if (restSec) beginRest(exId, restSec);
  }
 };

 // Aquecimento manual: marcar, desmarcar (vira série de trabalho) e dispensar a linha "A" ainda não feita.
 const reshape = (next: SetEntry[]) => {
  reshaped.current.add(exId);
  const all2 = { ...rows, [exId]: next };
  setRows(all2); setProblem(''); setNotice(null); void persist(all2, false);
 };
 const setWarm = (i: number, on: boolean) => reshape(list.map((s, k) => {
  if (k !== i) return s;
  const { kind: _k, ...rest } = s;
  return on ? { ...rest, kind: 'warm' as const } : rest;
 }));
 const dismissWarm = (i: number) => reshape(list.filter((_, k) => k !== i));

 // Treino livre: a lista vai na URL (?ex=); grava o que já foi digitado antes de trocar a lista e mantém o exercício em foco.
 const started = (e: string) => (rows[e] ?? []).some(s => s.done || s.skip || s.kg !== '' || s.reps !== '');
 const relist = async (ids: string[], focus: string) => {
  setOpen(null);
  if (exIds.some(started) && !(await persist(rows, false))) return;
  writeCursor(day, id, Math.max(0, ids.indexOf(focus)));
  window.location.replace(hrefFor({ tab: 'treino', view: 'executar', id, ...(dayParam ? { day: dayParam } : {}), ex: ids.join(',') }));
 };
 const move = (d: -1 | 1) => { const ids = [...exIds], j = idx + d; [ids[idx], ids[j]] = [ids[j]!, ids[idx]!]; void relist(ids, exId); };
 const removeEx = () => { const ids = exIds.filter(e => e !== exId); void relist(ids, ids[Math.min(idx, ids.length - 1)]!); };

 const addSet = () => {
  const next = { ...rows, [exId]: [...list, { kg: '', reps: '', done: false }] };
  setRows(next); void persist(next, false);
 };

 const adjust = (delta: number) => {
  if (!rest) return;
  const t = Date.now();
  const endsAt = adjustRest(rest.endsAt, delta, t);
  const r = { ...rest, endsAt, total: Math.max(rest.total, restRemaining(endsAt, t)) };
  setRest(r); setNow(t); writeRest(id, day, r);
  if (endsAt > t) { setEnded(false); }
 };
 const closeRest = () => { setRest(null); setEnded(false); writeRest(id, day, null); };

 const clearSession = () => {
  draftOff.current = true; writeDraft(dKey, null); setLeaving(true);
  writeRest(id, day, null); writeCursor(day, id, null);
  if (matchingOpen(id, day)) writeOpen(null);
 };
 const tryFinish = (data = rows, flags = flow) => {
  if (!canFinish(data) || busy) return;
  setShowList(false);
  if (pending(exIds, data, flags).length) setAskFinish(true); else void finish(data, flags);
 };
 const finish = async (data = rows, flags = flow) => {
  if (!canFinish(data) || busy) return;
  setAskFinish(false); setBusy(true);
  const next = { ...data };
  let finalFlags = flags;
  for (const e of exIds) {
   const entries = data[e] ?? [];
   if (!entries.some(s => s.done && s.kind !== 'warm')) finalFlags = skipExercise(finalFlags, e);
   next[e] = entries.map(s => s.done || s.skip ? s : { ...s, skip: true });
  }
  const ok = await persist(next, true, finalFlags);
  setBusy(false);
  if (ok) { clearSession(); window.location.hash = hrefFor({ tab: 'treino', view: 'concluido', id, day }); }
 };
 const cancel = async () => {
  if (canFinish(rows) || busy || day !== todayIso()) return;
  setBusy(true);
  const ok = await commit(d => {
   const record = d.history.days[day];
   if (!record) return d;
   const other = listWorkouts(record).filter(w => w.sessionId !== id);
   const shared = other.flatMap(w => w.sessionId === FREE_SESSION_ID ? freeExercises(d, day) : exercisesWithSwaps(plan.sess[w.sessionId]?.ex ?? [], record));
   d.history.days[day] = removePartialWorkout(record, id, exIds, shared);
   return d;
  });
  setBusy(false); setAskCancel(false);
  if (ok) { clearSession(); window.location.hash = hrefFor({ tab: 'inicio' }); }
  else setSaveError(true);
 };

 const sug = ctx.suggestion;
 const sugText = !ctx.previous.length || sug.reason === 'sem-historico' ? null
  : sug.reason === 'reduzir' ? `reduzir a carga${weighted(ex) && sug.kg !== null ? ` (${formatKg(sug.kg)} kg)` : ''} e manter ${sug.reps}`
  : weighted(ex) && sug.kg !== null ? `${formatKg(sug.kg)} kg · ${sug.reps}${sug.reason === 'manter' ? ' (manter a carga)' : ''}` : sug.reps;
 const plannedNow = { sets: plannedSets(state, day, exId, week), reps: setsForWeek(ex, week).reps };
 // Dicas da primeira execução (ux-primeira-abertura.md, E1 a E3): somem sozinhas quando deixam de fazer sentido.
 const rirNow = rirSequence(plan)[week] ?? '';
 const firstTime = weighted(ex) && ctx.previous.length === 0;
 const neverLogged = doneSets === 0 && !Object.entries(state.history.days).some(([d, r]) => d !== day && Object.values(r.log ?? {}).some(rs => Array.isArray(rs) && rs.some(s => s?.done === true)));
 const swaps = (state.history.days[day]?.swaps ?? {}) as Record<string, string>;
 const original = Object.keys(swaps).find(k => swaps[k] === exId) ?? exId;
 const answers = state.settings.onboarding?.answers;
 const note = ((state.settings.exerciseNotes ?? {}) as Record<string, string>)[exId];
 const hasWarm = list.some(s => s.kind === 'warm');
 const kgCol = hasKgField(ex);
 const barbell = BARBELL_EXERCISES.includes(exerciseSourceId(exId)) && weighted(ex);
 // Série ativa: a primeira série de trabalho ainda não concluída (recebe o botão de anilhas).
 const activeIdx = list.findIndex(s => !s.done && s.kind !== 'warm');
 const antesText = (s: SetEntry | null | undefined) => !s ? '—' : kgCol && s.kg !== '' ? `${s.kg.replace('.', ',')}×${s.reps}` : s.reps || '—';
 const doSwap = async (to: string | null) => {
  setOpen(null);
  const target = to ?? original;
  if (target === exId) return;
  const nextDay = setDaySwap(state.history.days[day], original, to);
  const ok = await commit(d => { d.history.days[day] = setDaySwap(d.history.days[day], original, to); return d; });
  if (!ok) { setSaveError(true); return; }
  const virtual = { ...state, history: { ...state.history, days: { ...state.history.days, [day]: nextDay } } };
  setRows(r => r && !r[target]?.length ? { ...r, [target]: freshRows(virtual, exIds.map(e => e === exId ? target : e), target, day, week) } : r);
  setNotice(null);
 };
 const menu = [
  { label: 'Últimas sessões', icon: 'historico' as const, onClick: () => setOpen('hist') },
  { label: 'Ver exercício', onClick: () => setOpen('ex') },
  ...(list.some(s => s.done) ? [] : [{ label: 'Trocar exercício só hoje', icon: 'troca' as const, onClick: () => setOpen('swap') }]),
  ...(barbell ? [{ label: 'Calcular anilhas', onClick: () => { setPlatesFor(null); setOpen('plates'); } }] : []),
  ...(free && !started(exId) ? [
   ...(idx > 0 ? [{ label: 'Mover para cima', onClick: () => move(-1) }] : []),
   ...(idx < exIds.length - 1 ? [{ label: 'Mover para baixo', onClick: () => move(1) }] : []),
   ...(exIds.length > 1 ? [{ label: 'Remover do treino', danger: true, onClick: removeEx }] : []),
  ] : []),
 ];

 const ordered = queue(exIds, flow);
 const completed = progress(exIds, rows, flow);
 const workOpen = pending(exIds, rows, flow);
 const active = currentSetIndex(list);
 const nextId = nextPending(exIds, rows, flow, exId);
 const position = ordered.indexOf(exId) + 1;
 const time = elapsed((pausedAt ?? now) - startedRef.current - pausedMs);
 const canSwap = !list.some(s => s.done);
 const goTo = (id: string, leaveRest = true) => {
  const j = exIds.indexOf(id);
  if (j < 0) return;
  if (leaveRest) closeRest();
  setProblem(''); setIdx(j); setShowList(false);
  setAnnounce(plan.ex[id]?.n ?? 'Exercício');
  window.scrollTo({ top: 0 });
 };
 const changeRow = (i: number, skip: boolean) => {
  const apply = skip ? skipSet : unskipSet;
  const next = { ...rows, [exId]: apply(list, i) };
  setRows(next); void persist(next, false);
  if (skip) {
   setAnnounce('Série pulada.');
   showToast('Série pulada.', () => {
    const current = latest.current ?? next;
    const back = { ...current, [exId]: unskipSet(current[exId] ?? [], i) };
    setRows(back); void persist(back, false); setAnnounce('Pulo desfeito.');
   }, { silent: true });
   if (currentSetIndex(next[exId]!) === null) {
    const further = nextPending(exIds, next, flow, exId);
    if (further) goTo(further);
   }
  }
 };
 const changeFlow = (action: 'skip' | 'later' | 'undo', e = exId) => {
  const transform = action === 'skip' ? skipExercise : action === 'later' ? moveLater : unskipExercise;
  const next = transform(flow, e);
  setFlow(next); void persist(rows, false, next);
  if (action === 'undo') return;
  const message = action === 'skip' ? 'Exercício pulado.' : 'Vai para o fim do treino.';
  const further = nextPending(exIds, rows, next, e);
  if (further) goTo(further);
  else if (canFinish(rows)) tryFinish(rows, next);
  setAnnounce(message);
  showToast(message, () => {
   setFlow(flow); void persist(latest.current ?? rows, false, flow); goTo(e); setAnnounce('Alteração desfeita.');
  }, { silent: true });
 };
 const menuForSet = (i: number): MenuItem[] => {
  const entry = list[i]!;
  return [
   ...(entry.kind === 'warm' ? [{ label: 'Marcar como série de trabalho', onClick: () => setWarm(i, false) }]
    : [{ label: 'Marcar como aquecimento', onClick: () => setWarm(i, true) }]),
   ...(entry.skip ? [{ label: 'Desfazer pulo', onClick: () => changeRow(i, false) }] : entry.done || entry.kind === 'warm' ? [] : [{ label: 'Pular esta série', onClick: () => changeRow(i, true) }]),
   { label: 'Adicionar série', onClick: addSet },
   ...(!entry.done && list.length > 1 ? [{ label: 'Apagar série', onClick: () => dismissWarm(i), danger: true }] : []),
   ...(entry.kind === 'warm' && !entry.done ? [{ label: 'Dispensar aquecimento', onClick: () => dismissWarm(i), danger: true }] : []),
   ...menu,
  ];
 };
 const options: MenuItem[] = [
  { label: pausedAt === null ? 'Pausar cronômetro' : 'Retomar cronômetro', onClick: togglePause },
  ...menu,
  ...(free ? [{ label: 'Adicionar exercício', onClick: () => { setShowList(false); setAddQ(''); setOpen('add'); } }] : []),
  ...(day === todayIso() && doneSets === 0 ? [{ label: 'Cancelar treino de hoje', danger: true, onClick: () => { setShowList(false); setAskCancel(true); } }] : []),
 ].map(item => item.label === 'Pausar cronômetro' || item.label === 'Retomar cronômetro' ? item : {
  ...item, onClick: () => { setShowList(false); item.onClick?.(); },
 });
 const openList = () => setShowList(true);
 const minimize = async () => {
  flushDraft.current();
  if (!workout && !(await commit(d => {
   const record = d.history.days[day];
   if (!getWorkout(record, id)) d.history.days[day] = upsertWorkout(record, { sessionId: id, startedAt: startedRef.current, status: 'partial', sets: 0, volume: 0 });
   return d;
  }))) { setSaveError(true); return; }
  window.location.hash = hrefFor({ tab: 'inicio' });
 };
 const status = exerciseStatus(rows, exId, flow);
 const workTotal = list.filter(s => s.kind !== 'warm').length;
 const finalSet = active !== null && list[active]?.kind !== 'warm'
  && !list.slice(active + 1).some(s => !s.done && !s.skip) && (nextId === exId || nextId === null);
 const recent = (active === null ? ctx.previous.at(-1) : ctx.previous[workIdx(active)]) ?? ctx.previous[0];
 const recentLabel = recent ? 'Última vez: ' + (kgCol && recent.kg ? recent.kg.replace('.', ',') + ' kg, ' : '') + recent.reps + (ex.m === 's' ? ' segundos' : ' repetições') : 'Última vez: sem registro';
 const restFrom = rest?.exId ?? exId;
 const restRows = rows[restFrom] ?? [];
 const restIndex = currentSetIndex(restRows);
 const restNextId = restIndex !== null && !flow.skipped.includes(restFrom) ? restFrom : nextPending(exIds, rows, flow, restFrom);
 const listActive = (rest && restNextId) || exId;
 const canSwapFromList = !(rows[listActive] ?? []).some(s => s.done);
 const restNextRows = restNextId ? rows[restNextId] ?? [] : [];
 const restNextIndex = currentSetIndex(restNextRows);
 const restNextEx = restNextId ? plan.ex[restNextId] : undefined;
 const restCtx = restNextId && restNextEx ? exContext(state, exIds, restNextId, day, week) : null;
 const restWorkIdx = restNextRows.slice(0, restNextIndex ?? 0).filter(s => s.kind !== 'warm').length;
 const nextPh = restCtx && restNextEx ? placeholderFor({ ex: restNextEx, week, suggestion: restCtx.suggestion, previous: restCtx.previous, today: restNextRows, index: restWorkIdx }) : null;
 const restNext = restNextId && restNextEx && restNextIndex !== null ? {
  id: restNextId, ex: restNextEx, index: restWorkIdx + 1,
  sets: restNextRows.filter(s => s.kind !== 'warm').length,
  suggestion: [nextPh?.kg ? nextPh.kg.replace('.', ',') + ' kg' : '', nextPh?.reps ?? ''].filter(Boolean).join(' × '),
 } : null;
 const afterId = restNextId ? nextPending(exIds, rows, flow, restNextId) : null;
 const after = afterId && afterId !== restNextId ? 'Depois: ' + plan.ex[afterId]?.n + ' · ' + plannedSets(state, day, afterId, week) + ' séries' : '';
 const restDoneCount = restRows.filter(s => s.done && s.kind !== 'warm').length;
 const platesRow = platesFor !== null ? list[platesFor] : list[activeIdx];
 const platesInitial = !platesRow ? '' : platesRow.kg !== '' ? platesRow.kg : platesFor !== null ? (phOf(platesFor).kg ?? '').replace('.', ',') : '';
 const addQuery = normalize(addQ);
 const addRows = open === 'add' ? Object.keys(plan.ex).filter(e => !exIds.includes(e) && (!addQuery || normalize(plan.ex[e]!.n).includes(addQuery))).sort((a, b) => plan.ex[a]!.n.localeCompare(plan.ex[b]!.n, 'pt-BR')) : [];
 const advance = () => { if (restNextId) goTo(restNextId); else closeRest(); };
 const detail = time + ' · exercício ' + position + ' de ' + ordered.length;

 return <>
  {rest ? <Descanso rest={rest} now={now} doneText={(plan.ex[restFrom]?.n ?? '') + ' · série ' + restDoneCount + ' feita'}
   editable={!plan.ex[restFrom]?.rest} editValue={askValue} next={restNext} after={after}
   list={openList} minimize={() => void minimize()} adjust={adjust} advance={advance} restart={sec => { setAskValue(String(sec)); beginRest(restFrom, sec); }} /> : <div className="r1-screen r1-execution">
   <TopoExecucao title={sess.name} detail={detail} onList={openList} minimize={() => void minimize()} />
   <div className="r1-segments" role="img" aria-label={'Exercício ' + position + ' de ' + ordered.length}>
    {ordered.map(e => <span key={e} data-exercise={e} data-state={exerciseStatus(rows, e, flow)} className={e === exId ? 'r1-segment-current' : ''} />)}
   </div>
   <div className="r1-art"><FotoExercicio id={exId} ex={ex} size={176} />
    <button type="button" className="r1-how r1-button-label" aria-haspopup="dialog" onClick={() => setOpen('guide')}><Icon name="info" size={14} />Como fazer</button>
   </div>
   <header className="r1-exercise-name">
    <h2>{ex.n}</h2>
    <p>{[group ? GROUP_LABEL[group] : '', plannedNow.sets + (plannedNow.sets === 1 ? ' série' : ' séries'), plannedNow.reps].filter(Boolean).join(' · ')}</p>
    {original !== exId ? <p>no lugar de {plan.ex[original]?.n}</p> : null}
    {note ? <p>{note}</p> : null}
   </header>
   {overlap.length > 0 ? <p className="ex-overlap" role="note"><strong>Estes exercícios já têm séries registradas hoje:</strong> {overlap.join(', ')}. As séries continuam salvas e nada é apagado; o que você registrar aqui as atualiza.</p> : null}
   <Series rows={list} active={status === 'pulado' ? null : active} exercise={ex.n} kg={kgCol ? kgLabel(ex) : null} reps={repsLabel(ex)}
    hint={neverLogged ? 'Os números em cinza são a sugestão. Toque na caixa da série para registrar assim, ou digite o que fez.' : null}
    problem={problem} placeholder={phOf} menu={menuForSet} field={setField} toggle={toggle} extra={i => {
     const r = recOf(i, list[i]!);
     const ph = phOf(i);
     return <>
      {barbell && i === activeIdx ? <PlatesButton kg={list[i]!.kg || (ph.kg ?? '').replace('.', ',')} name={'série ' + (workIdx(i) + 1)} onClick={() => { setPlatesFor(i); setOpen('plates'); }} /> : null}
      {r ? <p className="ex-pr"><Glyph name="trofeu" size={16} />{recordLine(r)}</p> : null}
     </>;
    }} />
   <p className="r1-previous r1-muted" aria-label={recentLabel}>{recent ? 'Última vez: ' + antesText(recent) + (sugText ? '. Sugestão: ' + sugText + '.' : '') : recentLabel}</p>
   {notice?.exId === exId ? <span className="visually-hidden">{notice.text}</span> : null}
   {hasWarm ? <p className="r1-information r1-muted">{WARMUP_TEXT}</p> : null}
   <details className="r1-tips r1-muted">
    <summary>Dicas do exercício</summary>
    {firstTime ? <p>Primeira vez neste exercício: escolha uma carga que dê para fazer {plannedNow.reps} repetições com boa técnica, parando com {rirNow} ainda sobrando.</p> : rirNow ? <p>Pare com {rirNow} {rirNow === '1' ? 'repetição' : 'repetições'} ainda sobrando</p> : null}
    {ex.t ? <p>{ex.t}</p> : null}
    {idx === 0 ? <p>{GENERAL_WARMUP_TEXT}</p> : null}
   </details>
   <AvisoEstagnacao exId={exId} day={day} onSwap={canSwap ? () => setOpen('swap') : undefined} />
   <div className="r1-bottom ex-footer" ref={footerRef}>
    <div className="r1-secondary-actions">
     <button type="button" className="r1-action r1-outline" onClick={() => changeFlow(status === 'pulado' ? 'undo' : 'skip')}>{status === 'pulado' ? 'Desfazer pulo' : 'Pular exercício'}</button>
     {canSwap && status !== 'pulado' ? <button type="button" className="r1-action r1-outline" onClick={() => setOpen('swap')}>Trocar só hoje</button> : null}
    </div>
    {active !== null && status !== 'pulado' ? <button type="button" className="r1-action r1-lime" onClick={() => toggle(active)}>
     <Icon name="marca" size={20} />{list[active]?.kind === 'warm' ? 'Concluir aquecimento' : 'Concluir série ' + (workIdx(active) + 1) + (finalSet ? ' e terminar' : '')}
    </button> : nextId && nextId !== exId ? <button type="button" className="r1-action r1-outline" onClick={() => goTo(nextId)}>Próximo: {plan.ex[nextId]?.n}</button> : null}
   </div>
  </div>}
  <p className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">{announce}</p>
  {saveError ? <p className="ex-problem" role="alert">Não foi possível salvar agora. O que você digitou continua na tela; conclua uma série ou o treino para tentar de novo.</p> : null}
  {showList ? <ListaTreino name={sess.name} summary={completed.done + ' de ' + completed.total + ' feitos · ' + Math.floor(((pausedAt ?? now) - startedRef.current - pausedMs) / 60000) + ' min'}
   active={listActive} options={options} finish={doneSets > 0} close={() => setShowList(false)} select={goTo} unskip={e => changeFlow('undo', e)}
   skip={() => changeFlow('skip', listActive)} later={() => changeFlow('later', listActive)} swap={canSwapFromList ? () => { goTo(listActive); setOpen('swap'); } : undefined}
   onFinish={() => tryFinish()} items={ordered.map(e => {
    const ex = plan.ex[e]!;
    const s = exerciseStatus(rows, e, flow);
    const entries = (rows[e] ?? []).filter(r => r.kind !== 'warm');
    const done = entries.filter(r => r.done);
    const max = Math.max(0, ...done.map(r => parseNumber(r.kg) ?? 0));
    const planned = entries.length || plannedSets(state, day, e, week);
    const actual = e === exId || e === restNextId && !!rest || s === 'feito';
    const summary = s === 'pulado' ? 'Pulado' : s === 'depois' && !actual ? 'Ficou para o fim' : actual
     ? done.length + ' de ' + planned + ' séries' + (max && s === 'feito' ? ' · ' + formatKg(max) + ' kg' : '')
     : planned + ' séries · ' + setsForWeek(ex, week).reps;
    return { id: e, ex, status: s, summary };
   })} /> : null}
  {askFinish ? <ConcluirTreino done={completed.done} total={completed.total}
   entries={workOpen.map(r => ({ ...r, name: plan.ex[r.exId]?.n ?? r.exId }))}
   back={() => setAskFinish(false)} finish={() => void finish()} /> : null}
  {askCancel ? <CancelarTreino back={() => setAskCancel(false)} cancel={() => void cancel()} /> : null}
  {open === 'ex' ? <ExercicioSheet exId={exId} className="ex-tap" onClose={() => setOpen(null)} /> : null}
  {open === 'guide' ? <ComoFazerSheet exId={exId} name={ex.n} group={group ?? undefined} className="ex-tap" onClose={() => setOpen(null)} /> : null}
  {open === 'hist' ? <HistoricoRapido exId={exId} day={day} onClose={() => setOpen(null)} onMore={() => { setOpen(null); setTimeout(() => setOpen('ex'), 0); }} /> : null}
  {open === 'plates' ? <AnilhasSheet className="ex-tap" initial={platesInitial} onUse={platesFor !== null ? kg => setField(platesFor, 'kg', kg) : undefined} onClose={() => { setOpen(null); setPlatesFor(null); }} /> : null}
  {open === 'add' ? <Sheet title="Adicionar exercício" className="ex-tap" initialFocus="#ex-add-q" onClose={() => setOpen(null)}>
   <div className="sheet-body">
    <div className="tr-search ed-pick-search">
     <label htmlFor="ex-add-q" className="visually-hidden">Buscar exercício</label>
     <Icon name="busca" size={22} className="tr-search-icon" />
     <input id="ex-add-q" type="search" placeholder="Buscar exercício…" value={addQ} onChange={e => setAddQ(e.target.value)} autoComplete="off" />
    </div>
    {addRows.length === 0 ? <p className="muted">Nenhum exercício encontrado.</p> : <ul className="ed-pick-list ex-pick" aria-label="Exercícios da biblioteca">
     {addRows.map(e => { const g = muscleGroupOf(e, plan.ex[e]!); return <li key={e}><button type="button" onClick={() => void relist([...exIds, e], e)}><strong>{plan.ex[e]!.n}</strong><span>{g ? GROUP_LABEL[g] : 'Exercício'}</span></button></li>; })}
    </ul>}
    <p className="muted ev-hint">Entra no fim do treino; as séries já registradas continuam salvas.</p>
   </div>
   <div className="sheet-actions"><button type="button" className="button secondary" onClick={() => setOpen(null)}>Fechar</button></div>
  </Sheet> : null}
  {open === 'swap' ? <TrocarExercicio
   title={`Trocar ${plan.ex[original]?.n ?? ''} só hoje`} catalog={plan.ex}
   options={swapOptions(original, answers?.place, answers?.experience, exIds).filter(o => plan.ex[o])}
   extras={extraSwapOptions(original, plan.ex, answers?.place, answers?.experience, exIds)}
   swapped={original !== exId} onSwap={to => void doSwap(to)} onClose={() => setOpen(null)}
  /> : null}
 </>;
}
