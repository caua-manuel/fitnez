import { useEffect, useMemo, useState } from 'react';
import { useData } from '../../../app/DataProvider';
import { hrefFor } from '../../../app/router';
import type { Exercise } from '../../../application/repository';
import { BLOCKS, MAX_REST, MAX_SETS, REST_STEP, restLabel } from '../../../domain/exerciseDraft';
import { exerciseSourceId } from '../../../domain/exerciseImages';
import { edicaoDoTreino, passoFaixa, salvarEdicao } from '../../../domain/treinoV2';
import { usePlanEditor } from '../../treino/planActions';
import { planWeek, todayIso } from '../../treino/util';
import { Alca, Contador, IconeV2, MenuAcoes, Miniatura, Rodape, useArrastar } from '../../../ui/v2/v2';
import { catalogoDe, limparEdicao, marcarVolta, respostasGuardadas, useEdicao } from './estado';
import { FolhaPrescricao, FolhaTrocar, opcoesDeTroca } from './Folhas';

const bloco = (week: number) => Math.min(2, Math.floor(week / 4));
const mover = <T,>(lista: readonly T[], de: number, para: number): T[] => {
 const a = [...lista]; const destino = Math.max(0, Math.min(a.length - 1, para));
 const [x] = a.splice(de, 1); a.splice(destino, 0, x); return a;
};

/** Editar treino (r2/06-EditarTreino). `id` nulo: treino novo dentro do plano. */
export function Editar({ id }: { id: string | null }) {
 const { state } = useData();
 const { withUndo } = usePlanEditor();
 const [edicao, setEdicao] = useEdicao(id);
 const [menu, setMenu] = useState<number | null>(null);
 const [ajuste, setAjuste] = useState<number | null>(null);
 const [troca, setTroca] = useState<number | null>(null);
 const [avancado, setAvancado] = useState(false);
 const [erro, setErro] = useState('');
 const plan = state?.catalog.plan;
 const existe = !!(id && plan?.sess[id]);
 // Primeira abertura: copia o treino salvo para a sessão (a Biblioteca, que é outra rota, acrescenta nessa cópia).
 useEffect(() => {
  if (!plan || edicao) return;
  if (id && plan.sess[id]) setEdicao(edicaoDoTreino(plan, id));
  else if (!id) setEdicao({ nome: '', itens: [] });
 }, [plan, id, edicao, setEdicao]);
 const catalogo = useMemo(() => state ? catalogoDe(state, edicao?.custom) : {}, [state, edicao?.custom]);
 const arrastar = useArrastar((de, para) => { if (edicao) setEdicao({ ...edicao, itens: mover(edicao.itens, de, para) }); });
 if (!state || !plan) return null;
 const voltar = existe ? hrefFor({ tab: 'treino', view: 'detalhe', id: id! }) : hrefFor({ tab: 'treino', view: 'lista' });
 if (id && !existe) return <div className="v2-tela"><div className="v2-topo"><a className="v2-voltar" href={hrefFor({ tab: 'treino', view: 'lista' })} aria-label="Voltar"><IconeV2 nome="voltar" /></a></div><p className="td-vazio">Treino não encontrado.</p></div>;
 if (!edicao) return null;
 const week = planWeek(state, todayIso()), b = bloco(week);
 const answers = respostasGuardadas(state);
 const atualizar = (key: number, f: (ex: Exercise) => Exercise) => setEdicao({ ...edicao, itens: edicao.itens.map(i => i.key === key ? { ...i, ex: f(i.ex) } : i) });
 const remover = (key: number) => setEdicao({ ...edicao, itens: edicao.itens.filter(i => i.key !== key) });
 const indice = (key: number) => edicao.itens.findIndex(i => i.key === key);
 const trocar = (key: number, novo: string) => {
  const atual = edicao.itens[indice(key)]!, base = catalogo[novo]!;
  const ex: Exercise = { ...structuredClone(base), s: [...atual.ex.s], r: [...atual.ex.r] };
  delete ex.alt; delete ex.nota; delete ex.smin; delete ex.rir; delete ex.semRir;
  if (atual.ex.rest !== undefined) ex.rest = atual.ex.rest;
  if (atual.ex.rir !== undefined) ex.rir = atual.ex.rir;
  if (atual.ex.semRir) ex.semRir = true;
  setEdicao({ ...edicao, itens: edicao.itens.map(i => i.key === key ? { key, id: null, sourceId: novo, ex } : i) });
 };
 const salvar = async () => {
  const nome = edicao.nome.trim();
  if (!nome) { setErro('Dê um nome ao treino.'); document.getElementById('ve-nome')?.focus(); return; }
  const { id: salvo } = salvarEdicao(plan, id, { nome, itens: edicao.itens });
  const ok = await withUndo(existe ? 'Treino salvo' : 'Treino criado', p => salvarEdicao(p, id, { nome, itens: edicao.itens }).plan);
  if (!ok) return;
  limparEdicao(id);
  window.location.replace(hrefFor({ tab: 'treino', view: 'detalhe', id: salvo }));
 };
 const itemMenu = menu !== null ? edicao.itens[indice(menu)] : undefined;
 const itemAjuste = ajuste !== null ? edicao.itens[indice(ajuste)] : undefined;
 const itemTroca = troca !== null ? edicao.itens[indice(troca)] : undefined;
 const aqui = hrefFor(existe ? { tab: 'treino', view: 'editar', id: id! } : { tab: 'treino', view: 'novo' });
 return <>
  <div className="v2-tela ve com-rodape">
   <div className="ve-topo">
    <a className="ve-cancelar" href={voltar} onClick={() => limparEdicao(id)}>Cancelar</a>
    <span className="ve-titulo">{existe ? 'Editar treino' : 'Novo treino'}</span>
    <span className="ve-espaco" />
   </div>
   <h1 className="visually-hidden">{existe ? `Editar ${plan.sess[id!]!.name}` : 'Novo treino'}</h1>
   <label className="ve-campo" htmlFor="ve-nome">Nome do treino
    <input id="ve-nome" value={edicao.nome} maxLength={120} autoComplete="off" aria-invalid={erro ? true : undefined} aria-describedby={erro ? 've-erro' : undefined}
     onChange={e => { setErro(''); setEdicao({ ...edicao, nome: e.target.value }); }} />
   </label>
   {erro ? <p className="ve-erro" id="ve-erro" role="alert">{erro}</p> : null}
   {edicao.itens.map((item, i) => {
    const series = item.ex.s[b] ?? item.ex.s[0] ?? 3, reps = item.ex.r[b] ?? item.ex.r[0] ?? '';
    return <div key={item.key} className="ve-card" data-linha>
     <div className="ve-l1">
      <button type="button" className="v2-alca" aria-label={`Arrastar ${item.ex.n} para mudar a ordem`} {...arrastar(i)}><Alca /></button>
      <Miniatura id={item.sourceId} ex={item.ex} size={36} raio={10} />
      <button type="button" className="ve-nome" aria-haspopup="dialog" aria-label={`${item.ex.n}: mais opções`} onClick={() => setMenu(item.key)}>{item.ex.n}{item.ex.rir ? <span className="ve-rir">{' · RIR '}{item.ex.rir}</span> : null}</button>
      <button type="button" className="ve-x" aria-label={`Remover ${item.ex.n}`} onClick={() => remover(item.key)}><IconeV2 nome="fechar" size={18} /></button>
     </div>
     <div className="ve-l2">
      <Contador rotulo="Séries" valor={series} menosLabel={`Menos séries em ${item.ex.n}`} maisLabel={`Mais séries em ${item.ex.n}`} podeMenos={series > 1} podeMais={series < MAX_SETS}
       onMenos={() => atualizar(item.key, ex => ({ ...ex, s: ex.s.map(() => series - 1) }))} onMais={() => atualizar(item.key, ex => ({ ...ex, s: ex.s.map(() => series + 1) }))} />
      <Contador rotulo="Reps" valor={reps || '–'} menosLabel={`Menos repetições em ${item.ex.n}`} maisLabel={`Mais repetições em ${item.ex.n}`} podeMenos={!!reps} podeMais={!!reps}
       onMenos={() => atualizar(item.key, ex => ({ ...ex, r: ex.r.map(() => passoFaixa(reps, -1)) }))} onMais={() => atualizar(item.key, ex => ({ ...ex, r: ex.r.map(() => passoFaixa(reps, 1)) }))} />
     </div>
    </div>;
   })}
   <a className="v2-tracejado" href={hrefFor({ tab: 'treino', view: 'biblioteca-editar', id: existe ? id! : undefined })} onClick={() => marcarVolta(aqui)}>+ Adicionar exercício</a>
   <button type="button" className="ve-avancado" aria-expanded={avancado} aria-controls="ve-avancado" onClick={() => setAvancado(a => !a)}><span>Avançado: descanso e semanas</span><IconeV2 nome="abaixo" size={18} /></button>
   {avancado ? <div id="ve-avancado" className="ve-av">
    {edicao.itens.length ? edicao.itens.map(item => <div key={item.key} className="ve-av-item v2-card">
     <span className="ve-av-nome">{item.ex.n}</span>
     <Contador rotulo="Descanso" valor={restLabel(item.ex.rest ?? 90)} menosLabel={`Menos descanso em ${item.ex.n}`} maisLabel={`Mais descanso em ${item.ex.n}`}
      podeMenos={(item.ex.rest ?? 90) > REST_STEP} podeMais={(item.ex.rest ?? 90) < MAX_REST}
      onMenos={() => atualizar(item.key, ex => ({ ...ex, rest: (ex.rest ?? 90) - REST_STEP }))} onMais={() => atualizar(item.key, ex => ({ ...ex, rest: (ex.rest ?? 90) + REST_STEP }))} />
     {BLOCKS.map((bl, k) => { const v = item.ex.s[k] ?? item.ex.s[0] ?? 3; return <Contador key={bl.label} rotulo={`Séries, ${bl.weeks}`} valor={v}
      menosLabel={`Menos séries nas ${bl.weeks} em ${item.ex.n}`} maisLabel={`Mais séries nas ${bl.weeks} em ${item.ex.n}`} podeMenos={v > 1} podeMais={v < MAX_SETS}
      onMenos={() => atualizar(item.key, ex => ({ ...ex, s: ex.s.map((x, j) => j === k ? v - 1 : x) }))} onMais={() => atualizar(item.key, ex => ({ ...ex, s: ex.s.map((x, j) => j === k ? v + 1 : x) }))} />; })}
    </div>) : <p className="td-vazio">Adicione exercícios para ajustar o descanso e as séries por semana.</p>}
   </div> : null}
  </div>
  <Rodape><button type="button" className="v2-btn" onClick={() => void salvar()}>Salvar</button></Rodape>
  {itemMenu ? <MenuAcoes titulo={itemMenu.ex.n} onClose={() => setMenu(null)} acoes={[
   { label: 'Trocar exercício', onClick: () => setTroca(itemMenu.key) },
   { label: 'Ajustar séries, repetições e RIR', onClick: () => setAjuste(itemMenu.key) },
   { label: 'Mover para cima', desligado: indice(itemMenu.key) === 0, onClick: () => setEdicao({ ...edicao, itens: mover(edicao.itens, indice(itemMenu.key), indice(itemMenu.key) - 1) }) },
   { label: 'Mover para baixo', desligado: indice(itemMenu.key) === edicao.itens.length - 1, onClick: () => setEdicao({ ...edicao, itens: mover(edicao.itens, indice(itemMenu.key), indice(itemMenu.key) + 1) }) },
   { label: 'Remover', perigo: true, onClick: () => remover(itemMenu.key) },
  ]} /> : null}
  {itemAjuste ? <FolhaPrescricao nome={itemAjuste.ex.n} onClose={() => setAjuste(null)}
   valor={{ series: itemAjuste.ex.s[b] ?? itemAjuste.ex.s[0] ?? 3, reps: itemAjuste.ex.r[b] ?? itemAjuste.ex.r[0] ?? '', rir: itemAjuste.ex.rir ?? '' }}
   onChange={p => atualizar(itemAjuste.key, ex => { const n: Exercise = { ...ex, s: ex.s.map(() => p.series), r: ex.r.map(() => p.reps) }; if (p.rir) n.rir = p.rir; else delete n.rir; return n; })} /> : null}
  {itemTroca ? <FolhaTrocar nome={itemTroca.ex.n} catalogo={catalogo} onClose={() => setTroca(null)} onEscolher={novo => trocar(itemTroca.key, novo)}
   opcoes={opcoesDeTroca(itemTroca.sourceId, itemTroca.ex.alt?.map(exerciseSourceId), catalogo, edicao.itens.map(i => i.sourceId), answers?.place, answers?.experience)} /> : null}
 </>;
}
