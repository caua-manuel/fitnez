// Dados de teste iguais aos do desenho da T5 (docs/redesenho/html/r4/01 a 04). Usado por tests/visual/t5.spec.ts e
// tests/e2e/v2-t5.spec.ts. Nada aqui vai para o app. Parte do estado da T2 (plano, rotina, metas e nome "Cauã").
//
// O relógio vai para quinta, 18/12/2025 (e não 4/12, como na T2): a lista de recordes do desenho ("hoje", "há 5 dias",
// "há 9 dias" com "Novo"; "há 3 semanas" e "há 1 mês" sem) só fecha com "3 novos este mês" se os três primeiros caírem
// em dezembro. Por isso as datas do gráfico de peso são 18 nov, 3 dez e 18 dez, e não 4 nov, 18 nov e 4 dez.
//
// Ofensiva e semanas (rotina S Sup A · T Pern B · Q – · Q Pern A · S Sup B · S – · D –, início 3/11):
// - 3/11: os 4 treinos do plano e 3 treinos livres (semana cumprida 1; ofensiva 7);
// - 10/11 e 17/11: 7 treinos livres por semana (livre não conta para a semana do plano; ofensiva 21 = a maior);
// - 24/11: faltou segunda (escudo) e terça (zera);
// - 1/12: os 4 do plano (cumprida 2); 8/12: 4 livres; 15/12: segunda, terça, quarta livre e hoje (cumprida 3).
// Resultado: Frango focado, semana 3 de 12; ofensiva 12, maior 21, escudo desta semana 1.
import { estadoT2 } from './t2';

export const HOJE_T5 = '2025-12-18';
export const DATA_T5 = new Date(`${HOJE_T5}T12:00:00`);
const INICIO = '2025-11-03';

const dias = (de: string, n: number) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(Number(de.slice(0, 4)), Number(de.slice(5, 7)) - 1, Number(de.slice(8, 10)) + i)).toISOString().slice(0, 10));
const treino = (sessionId: string) => ({ [sessionId]: { sessionId, startedAt: 1, finishedAt: 2, status: 'done', sets: 1, volume: 100 } });
const series = (kg: number, reps: number, n = 1) => Array.from({ length: n }, () => ({ kg: String(kg).replace('.', ','), reps: String(reps), done: true }));
const DO_DIA = ['SA', 'PB', 'livre', 'PA', 'SB', 'livre', 'livre'];

function historico(): Record<string, Record<string, unknown>> {
 const h: Record<string, Record<string, unknown>> = {};
 const fazer = (d: string, sessao: string, log: Record<string, unknown[]> = {}) => { h[d] = { acts: { gym: true }, workouts: treino(sessao), log: { ...(h[d]?.log as object), ...log } }; };
 dias('2025-11-03', 7).forEach((d, i) => fazer(d, DO_DIA[i]!));
 dias('2025-11-10', 14).forEach(d => fazer(d, 'livre'));
 // 24/11: nada. Semana de 1/12: os 4 do plano. Semana de 8/12: 4 livres nos dias do plano.
 ['2025-12-01', '2025-12-02', '2025-12-04', '2025-12-05'].forEach((d, i) => fazer(d, ['SA', 'PB', 'PA', 'SB'][i]!));
 ['2025-12-08', '2025-12-09', '2025-12-11', '2025-12-12'].forEach(d => fazer(d, 'livre'));
 fazer('2025-12-15', 'SA'); fazer('2025-12-16', 'PB'); fazer('2025-12-17', 'livre'); fazer(HOJE_T5, 'PA');

 // Recordes do desenho (cada um passa a melhor carga anterior do exercício):
 const anotar = (d: string, log: Record<string, unknown[]>) => { h[d] = { ...h[d], log: { ...(h[d]?.log as object), ...log } }; };
 anotar('2025-11-03', { puxada: series(50, 10), stiff: series(40, 8) });
 anotar('2025-11-18', { stiff: series(50, 8) });                      // Stiff com barra 50 kg, há 1 mês, +10
 anotar('2025-11-27', { puxada: series(55, 10) });                    // Puxada frontal 55 kg, há 3 semanas, +5
 anotar('2025-12-01', { leg: series(130, 10), agach: series(55, 8), supino: series(47.5, 8) });
 anotar('2025-12-09', { supino: series(50, 8) });                     // Supino reto 50 kg, há 9 dias, +2,5
 anotar('2025-12-13', { agach: series(60, 8) });                      // Agachamento com barra 60 kg, há 5 dias, +5
 // Semana de 15/12 (séries por grupo: peito 10, costas 12, ombros 5, bíceps 8, quadríceps 14), sem passar os recordes:
 anotar('2025-12-15', { supino: series(45, 8, 4), inclinado: series(30, 10, 3), puxada: series(50, 10, 4), press_a: series(20, 10, 3) });
 anotar('2025-12-16', { leg: series(130, 10, 3) });
 anotar('2025-12-17', { cruc: series(12, 12, 3), remada_b: series(40, 10, 4), barra: series(0, 6, 4), press_b: series(18, 10, 2), rosca_a: series(10, 12, 4), rosca_b: series(20, 10, 4) });
 anotar(HOJE_T5, { agach: series(55, 8, 4), leg: [...series(140, 10), ...series(130, 10, 2)], bulg: series(20, 9, 4) }); // Leg press 140 kg hoje, +10
 return h;
}

/** Peso: 71,2 → 70,0 kg nos últimos 30 dias, com a linha do desenho (e dois registros mais antigos, para "3 meses"). */
function medidas() {
 const m: Record<string, { p: string }> = { '2025-09-25': { p: '72,4' }, '2025-10-20': { p: '71,8' } };
 const pesos: [string, string][] = [['2025-11-18', '71,2'], ['2025-11-22', '71,1'], ['2025-11-26', '71,1'], ['2025-11-30', '70,7'], ['2025-12-03', '70,6'], ['2025-12-07', '70,4'], ['2025-12-11', '70,5'], ['2025-12-15', '70,1'], ['2025-12-18', '70,0']];
 for (const [d, p] of pesos) m[d] = { p };
 return m;
}

/** "Último: há 3 dias": o teste gera o backup com o relógio em 15/12 (importar um backup zera essas datas). */
export const DATA_BACKUP_T5 = new Date('2025-12-15T12:00:00');

export function estadoT5() {
 const base = estadoT2('quinta');
 // O desenho chama a puxada do plano de "Puxada frontal".
 const plan = { ...base.catalog.plan, ex: { ...base.catalog.plan.ex, puxada: { ...base.catalog.plan.ex.puxada!, n: 'Puxada frontal' } } };
 return {
  ...base,
  catalog: { ...base.catalog, plan },
  // Aviso de fim do descanso ligado, como no desenho (o teste visual dá a permissão de notificação).
  settings: { ...base.settings, start: INICIO, startConfirmed: true, notifications: { enabled: true, restEnd: true } },
  history: { days: historico(), measurements: medidas() },
 };
}

/** O arquivo de backup que a tela Perfil importa. */
export const backupT5 = () => JSON.stringify({ v: 3, app: 'treino12', exportedAt: 1, state: estadoT5() });
