export type DayIso = string;
export type TreinoView = 'lista' | 'detalhe' | 'executar' | 'concluido' | 'editar' | 'novo' | 'exercicio' | 'hoje'
 // Treino v2 (T1): divisões prontas e montagem. `id` é a divisão (previa), o número do treino no rascunho (montar, biblioteca)
 // ou o treino salvo que está sendo editado (biblioteca-editar; sem id, o treino novo).
 | 'divisoes' | 'previa' | 'criar' | 'montar' | 'biblioteca' | 'semana' | 'revisar' | 'biblioteca-editar';
export type DietMeal = 'cafe' | 'almoco' | 'lanche' | 'pos' | 'jantar';
export const DIET_MEALS: readonly DietMeal[] = ['cafe', 'almoco', 'lanche', 'pos', 'jantar'];
export type Route =
 | { tab: 'inicio' } | { tab: 'evolucao'; view?: 'frango' | 'recordes' | 'mais' } | { tab: 'perfil'; view?: 'compartilhar' }
 // Dieta v2 (T4): `view` abre Metas ou Fim do dia; `option` é a opção em "Editar opção" (só com `manage`).
 | { tab: 'dieta'; meal?: DietMeal; manage?: boolean; day?: DayIso; view?: 'metas' | 'fim-do-dia'; option?: string }
 | { tab: 'treino'; view: TreinoView; id?: string; day?: DayIso; ex?: string };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const VIEWS: readonly TreinoView[] = ['executar', 'concluido', 'editar', 'exercicio'];
// "_" nunca é id gerado (o id sai de texto sem sublinhado nas pontas): marca "novo" sem colidir com treinos ou exercícios.
const NEW = '_';
// Primeira parte das rotas v2. Um treino antigo com um desses ids (o id antigo vinha do nome) abre por `#treino/<id>/detalhe`.
const V2_HEADS = ['divisoes', 'criar', 'montar', 'biblioteca', 'semana', 'revisar'];
const V2_SINGLE: Record<string, TreinoView> = { divisoes: 'divisoes', criar: 'criar', semana: 'semana', revisar: 'revisar' };
const V2_WITH_ID: Record<string, TreinoView> = { divisoes: 'previa', montar: 'montar', biblioteca: 'biblioteca' };

export function parseRoute(hash: string): Route {
 const clean = hash.replace(/^#/, '');
 const [path, query = ''] = clean.split('?');
 const parts = path.split('/').filter(Boolean).map(p => { try { return decodeURIComponent(p); } catch { return p; } });
 const head = parts[0];
 if (head === 'dieta') {
  const meal = DIET_MEALS.find(m => m === parts[1]);
  const q = new URLSearchParams(query), day = q.get('dia'), option = q.get('opcao');
  if (parts[1] === 'metas' || parts[1] === 'fim-do-dia') return { tab: 'dieta', view: parts[1] };
  const route: Extract<Route, { tab: 'dieta' }> = { tab: 'dieta' };
  if (meal) { route.meal = meal; if (parts[2] === 'gerenciar') { route.manage = true; if (option && /^[A-Za-z0-9_-]{1,40}$/.test(option)) route.option = option; } }
  if (day && DAY.test(day)) route.day = day;
  return route;
 }
 if (head === 'perfil') return parts[1] === 'compartilhar' ? { tab: 'perfil', view: 'compartilhar' } : { tab: 'perfil' };
 // T5 (redesenho v2): #evolucao/frango e #evolucao/recordes (html/r4/02 e 03); #evolucao/mais = a Evolução antiga
 // (medidas, gráficos, constância, resumo), aberta pela seção "Mais" do Perfil até o dono decidir (RELATORIO-T5).
 if (head === 'evolucao') return parts[1] === 'frango' || parts[1] === 'recordes' || parts[1] === 'mais' ? { tab: 'evolucao', view: parts[1] } : { tab: 'evolucao' };
 if (head === 'treino') {
  const id = parts[1];
  if (!id) return { tab: 'treino', view: 'lista' };
  if (id === NEW && parts[2] === 'novo') return { tab: 'treino', view: 'novo' };
  // Atalho do manifesto: o treino de hoje é resolvido ao abrir (Treino.tsx).
  if (id === NEW && parts[2] === 'hoje') return { tab: 'treino', view: 'hoje' };
  if (parts[2] === 'biblioteca') return id === NEW ? { tab: 'treino', view: 'biblioteca-editar' } : { tab: 'treino', view: 'biblioteca-editar', id };
  if (parts[2] === 'detalhe') return { tab: 'treino', view: 'detalhe', id };
  if (V2_HEADS.includes(id) && !VIEWS.some(v => v === parts[2])) {
   const sub = parts[2];
   if (!sub && V2_SINGLE[id]) return { tab: 'treino', view: V2_SINGLE[id] };
   if (sub && V2_WITH_ID[id]) return { tab: 'treino', view: V2_WITH_ID[id], id: sub };
  }
  const view = VIEWS.find(v => v === parts[2]) ?? 'detalhe';
  const route: Extract<Route, { tab: 'treino' }> = { tab: 'treino', view, id };
  if (view === 'exercicio' && parts[3] && parts[3] !== NEW) route.ex = parts[3];
  const q = new URLSearchParams(query), day = q.get('dia'), list = q.get('ex');
  if ((view === 'executar' || view === 'concluido') && day && DAY.test(day)) route.day = day;
  // Treino livre: os exercícios escolhidos vão na URL (?ex=a,b), então recarregar ou voltar não perde a escolha.
  if (view === 'executar' && list) route.ex = list;
  return route;
 }
 return { tab: 'inicio' };
}

export function hrefFor(route: Route): string {
 if (route.tab === 'dieta') {
  if (route.view) return `#dieta/${route.view}`;
  const p = new URLSearchParams();
  if (route.day) p.set('dia', route.day);
  if (route.meal && route.manage && route.option) p.set('opcao', route.option);
  const q = p.toString() ? `?${p.toString()}` : '';
  if (!route.meal) return `#dieta${q}`;
  return `#dieta/${route.meal}${route.manage ? '/gerenciar' : ''}${q}`;
 }
 if (route.tab === 'perfil') return route.view ? `#perfil/${route.view}` : '#perfil';
 if (route.tab === 'evolucao') return route.view ? `#evolucao/${route.view}` : '#evolucao';
 if (route.tab !== 'treino') return `#${route.tab}`;
 if (route.view === 'novo' || route.view === 'hoje') return `#treino/${NEW}/${route.view}`;
 if (route.view === 'biblioteca-editar') return `#treino/${route.id ? encodeURIComponent(route.id) : NEW}/biblioteca`;
 const single = Object.keys(V2_SINGLE).find(k => V2_SINGLE[k] === route.view);
 if (single) return `#treino/${single}`;
 const withId = Object.keys(V2_WITH_ID).find(k => V2_WITH_ID[k] === route.view);
 if (withId) return `#treino/${withId}/${encodeURIComponent(route.id ?? '0')}`;
 if (!route.id || route.view === 'lista') return '#treino';
 const base = `#treino/${encodeURIComponent(route.id)}`;
 if (route.view === 'detalhe') return V2_HEADS.includes(route.id) ? `${base}/detalhe` : base;
 if (route.view === 'exercicio') return `${base}/exercicio/${route.ex ? encodeURIComponent(route.ex) : NEW}`;
 const q = new URLSearchParams();
 if (route.day) q.set('dia', route.day);
 if (route.view === 'executar' && route.ex) q.set('ex', route.ex);
 const qs = q.toString().replace(/%2C/g, ',');
 return `${base}/${route.view}${qs ? `?${qs}` : ''}`;
}
