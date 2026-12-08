import { useEffect, useMemo, useState } from 'react';
import { useData } from '../../../app/DataProvider';
import { hrefFor } from '../../../app/router';
import { CHIPS_CRIAR, treinoDoChip } from '../../../domain/divisoes';
import { manualPrescription } from '../../../domain/manualPlan';
import {
 adicionarTreinoPronto, ajustarPrescricao, duplicarTreino, letraDoTreino, linhaDoItem, moverItem, moverTreino, novoTreinoEmBranco, pilulaPrescricao,
 rascunhoProprio, removerItem, removerTreino, renomearTreino, resumoDoDia, rotuloGrupo, trocarItem,
} from '../../../domain/treinoV2';
import { Alca, IconeV2, MenuAcoes, Miniatura, Passos, Rodape, Segmentado, Titulo, Topo, corDaLetra, useArrastar } from '../../../ui/v2/v2';
import { catalogoDe, marcarVolta, perfilDe, respostasGuardadas, useDivisoes, useRascunho } from './estado';
import { FolhaNome, FolhaPrescricao, FolhaTrocar, opcoesDeTroca } from './Folhas';
import './montagem-v2.css';

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Criar minha divisão (r5/03-CriarDivisao): nomes dos treinos; os exercícios vêm no Montar. */
export function Criar() {
 const { state } = useData();
 const dados = useDivisoes();
 const [rascunho, setRascunho] = useRascunho();
 const [ativo, setAtivo] = useState(0);
 const [renomear, setRenomear] = useState<number | null>(null);
 const [menu, setMenu] = useState<number | null>(null);
 // Chegou sem rascunho próprio (recarregou ou veio por link): começa um.
 useEffect(() => { if (state && (!rascunho || !rascunho.free)) setRascunho(rascunhoProprio(perfilDe(state))); }, [state, rascunho, setRascunho]);
 const arrastar = useArrastar((de, para) => { if (rascunho) { setRascunho(moverTreino(rascunho, de, para)); setAtivo(Math.max(0, Math.min(rascunho.days.length - 1, para))); } });
 if (!state || !rascunho?.free) return null;
 const n = rascunho.days.length;
 return <>
  <div className="v2-tela com-rodape">
   <Topo voltar={hrefFor({ tab: 'treino', view: 'divisoes' })} centro={<Passos atual={1} />} />
   <Titulo titulo="Minha divisão" sub="Dê nome aos seus treinos. Os exercícios vêm no próximo passo." />
   {rascunho.days.map((d, i) => <div key={i} className={`cr-linha${i === ativo ? ' is-on' : ''}`} data-linha>
    <button type="button" className="v2-alca" aria-label={`Arrastar ${d.name} para mudar a ordem`} {...arrastar(i)}><Alca /></button>
    <button type="button" className={`cr-letra v2-cor-${corDaLetra(i)}`} aria-label={`${d.name}: mais opções`} aria-haspopup="dialog" onClick={() => { setAtivo(i); setMenu(i); }}>{letraDoTreino(i)}</button>
    <button type="button" className="cr-texto" aria-haspopup="dialog" aria-label={`${d.name}, toque para renomear`} onClick={() => { setAtivo(i); setRenomear(i); }}><span className="cr-nome">{d.name}</span><span className="cr-dica">toque para renomear</span></button>
    <button type="button" className="ve-x" aria-label={`Remover ${d.name}`} disabled={n <= 1} onClick={() => { setRascunho(removerTreino(rascunho, i)); setAtivo(0); }}><IconeV2 nome="fechar" size={18} /></button>
   </div>)}
   <button type="button" className="v2-tracejado" onClick={() => setRascunho(novoTreinoEmBranco(rascunho))}>+ Novo treino em branco</button>
   <span className="cr-sugestao">Ou comece de uma sugestão</span>
   <div className="cr-chips">{CHIPS_CRIAR.map(c => <button key={c} type="button" className="cr-chip" disabled={!dados} onClick={() => { if (dados) setRascunho(adicionarTreinoPronto(rascunho, treinoDoChip(c, dados))); }}>+ {c}</button>)}</div>
  </div>
  <Rodape><a className="v2-btn" href={hrefFor({ tab: 'treino', view: 'montar', id: '0' })}>Continuar com {plural(n, 'treino', 'treinos')}</a></Rodape>
  {renomear !== null && rascunho.days[renomear] ? <FolhaNome titulo="Renomear treino" valor={rascunho.days[renomear].name} onClose={() => setRenomear(null)} onSalvar={nome => setRascunho(renomearTreino(rascunho, renomear, nome))} /> : null}
  {menu !== null && rascunho.days[menu] ? <MenuAcoes titulo={rascunho.days[menu].name} onClose={() => setMenu(null)} acoes={[
   { label: 'Renomear', onClick: () => setRenomear(menu) },
   { label: 'Duplicar', onClick: () => setRascunho(duplicarTreino(rascunho, menu)) },
   { label: 'Mover para cima', desligado: menu === 0, onClick: () => { setRascunho(moverTreino(rascunho, menu, menu - 1)); setAtivo(menu - 1); } },
   { label: 'Mover para baixo', desligado: menu === n - 1, onClick: () => { setRascunho(moverTreino(rascunho, menu, menu + 1)); setAtivo(menu + 1); } },
   { label: 'Remover', perigo: true, desligado: n <= 1, onClick: () => { setRascunho(removerTreino(rascunho, menu)); setAtivo(0); } },
  ]} /> : null}
 </>;
}

/** Montar treino (r5/04-MontarTreino): um treino da divisão por vez. */
export function Montar({ dia }: { dia: number }) {
 const { state } = useData();
 const [rascunho, setRascunho] = useRascunho();
 const [renomear, setRenomear] = useState(false);
 const [ajuste, setAjuste] = useState<number | null>(null);
 const [menu, setMenu] = useState<number | null>(null);
 const [troca, setTroca] = useState<number | null>(null);
 const catalogo = useMemo(() => state ? catalogoDe(state, rascunho?.custom) : {}, [state, rascunho?.custom]);
 const arrastar = useArrastar((de, para) => { if (rascunho) setRascunho(moverItem(rascunho, dia, de, para)); });
 if (!state) return null;
 const d = rascunho?.days[dia];
 if (!rascunho || !d) return <div className="v2-tela"><Topo voltar={hrefFor({ tab: 'treino', view: 'divisoes' })} /><p className="td-vazio">Nada sendo montado agora. Escolha uma divisão ou crie a sua.</p></div>;
 const resumo = resumoDoDia(rascunho, dia, catalogo);
 const ultimo = dia === rascunho.days.length - 1;
 const voltar = dia > 0 ? hrefFor({ tab: 'treino', view: 'montar', id: String(dia - 1) }) : hrefFor({ tab: 'treino', view: rascunho.free ? 'criar' : 'divisoes' });
 const ir = (i: number) => { window.location.replace(hrefFor({ tab: 'treino', view: 'montar', id: String(i) })); };
 const itens = d.exercises;
 const achar = (key: number | null) => key === null ? undefined : itens.find(i => i.key === key);
 const answers = respostasGuardadas(state);
 const aqui = hrefFor({ tab: 'treino', view: 'montar', id: String(dia) });
 const pos = (key: number) => itens.findIndex(i => i.key === key);
 const noMenu = achar(menu), noAjuste = achar(ajuste), naTroca = achar(troca);
 return <>
  <div className="v2-tela com-rodape">
   <Topo voltar={voltar} centro={<Passos atual={2} />} />
   <Segmentado rotulo="Treinos da divisão" cheio opcoes={rascunho.days.map((x, i) => ({ id: i, label: x.name }))} valor={dia} onChange={ir} />
   <div className="mo-cabeca">
    <div className="mo-titulo"><h1 className="v2-h1 v2-h1-26">{d.name}{d.focus ? ` · ${d.focus}` : ''}</h1>
     <span className="mo-resumo">{plural(resumo.exercicios, 'exercício', 'exercícios')} · {plural(resumo.series, 'série', 'séries')}{resumo.minutos ? ` · cerca de ${resumo.minutos} min` : ''}</span></div>
    <button type="button" className="mo-renomear" onClick={() => setRenomear(true)}>Renomear</button>
   </div>
   <p className="v2-aviso-rir">RIR é quantas repetições ainda sobrariam no fim da série. RIR 2 = parar 2 antes de não conseguir mais.</p>
   {itens.length ? <div className="v2-card mo-lista">
    {itens.map((it, i) => {
     const l = linhaDoItem(rascunho, it, catalogo);
     const sub = [rotuloGrupo(l.grupo), l.rir ? `RIR ${l.rir}` : '', l.alternativa ? `ou ${l.alternativa}` : ''].filter(Boolean).join(' · ');
     const pilula = pilulaPrescricao(l.series, l.reps, l.seriesMin);
     return <div key={it.key} className="mo-linha" data-linha>
      <button type="button" className="v2-alca" aria-label={`Arrastar ${l.nome} para mudar a ordem`} {...arrastar(i)}><Alca size={16} /></button>
      <button type="button" className="mo-item" aria-haspopup="dialog" aria-label={`${l.nome}, ${sub}: mais opções`} onClick={() => setMenu(it.key)}>
       <Miniatura id={it.sourceId} ex={catalogo[it.sourceId]} size={44} raio={12} />
       <span className="mo-texto"><span className="mo-nome">{l.nome}</span><span className="mo-sub">{sub}</span></span>
      </button>
      <button type="button" className="mo-pilula" aria-haspopup="dialog" aria-label={`${l.nome}: ${pilula}. Ajustar séries, repetições e RIR`} onClick={() => setAjuste(it.key)}>{pilula}</button>
     </div>;
    })}
   </div> : <p className="td-vazio">Este treino ainda não tem exercícios.</p>}
   <a className="v2-tracejado" href={hrefFor({ tab: 'treino', view: 'biblioteca', id: String(dia) })} onClick={() => marcarVolta(aqui)}>+ Adicionar exercício</a>
  </div>
  <Rodape>{ultimo ? <a className="v2-btn" href={hrefFor({ tab: 'treino', view: 'semana' })}>Escolher os dias</a>
   : <a className="v2-btn" href={hrefFor({ tab: 'treino', view: 'montar', id: String(dia + 1) })}>Próximo: {rascunho.days[dia + 1]!.name}</a>}</Rodape>
  {renomear ? <FolhaNome titulo="Renomear treino" valor={d.name} onClose={() => setRenomear(false)} onSalvar={nome => setRascunho(renomearTreino(rascunho, dia, nome))} /> : null}
  {noMenu ? <MenuAcoes titulo={linhaDoItem(rascunho, noMenu, catalogo).nome} onClose={() => setMenu(null)} acoes={[
   { label: 'Trocar exercício', onClick: () => setTroca(noMenu.key) },
   { label: 'Ajustar séries, repetições e RIR', onClick: () => setAjuste(noMenu.key) },
   { label: 'Mover para cima', desligado: pos(noMenu.key) === 0, onClick: () => setRascunho(moverItem(rascunho, dia, pos(noMenu.key), pos(noMenu.key) - 1)) },
   { label: 'Mover para baixo', desligado: pos(noMenu.key) === itens.length - 1, onClick: () => setRascunho(moverItem(rascunho, dia, pos(noMenu.key), pos(noMenu.key) + 1)) },
   { label: 'Remover', perigo: true, onClick: () => setRascunho(removerItem(rascunho, dia, noMenu.key)) },
  ]} /> : null}
  {noAjuste ? <AjusteDoItem nome={linhaDoItem(rascunho, noAjuste, catalogo).nome} serie={manualPrescription(rascunho, noAjuste, catalogo)} rir={noAjuste.rir ?? ''}
   onClose={() => setAjuste(null)} onChange={v => setRascunho(ajustarPrescricao(rascunho, dia, noAjuste.key, catalogo, v))} /> : null}
  {naTroca ? <FolhaTrocar nome={linhaDoItem(rascunho, naTroca, catalogo).nome} catalogo={catalogo} onClose={() => setTroca(null)}
   onEscolher={novo => setRascunho(trocarItem(rascunho, dia, naTroca.key, novo, catalogo))}
   opcoes={opcoesDeTroca(naTroca.sourceId, naTroca.alt, catalogo, itens.map(i => i.sourceId), answers?.place, answers?.experience)} /> : null}
 </>;
}

function AjusteDoItem({ nome, serie, rir, onChange, onClose }: { nome: string; serie: { s: number[]; r: string[] }; rir: string; onChange: (v: { series: number; reps: string; rir: string }) => void; onClose: () => void }) {
 return <FolhaPrescricao nome={nome} onClose={onClose} valor={{ series: serie.s[0] ?? 2, reps: serie.r[0] ?? '', rir }} onChange={onChange} />;
}
