import { useMemo, useState } from 'react';
import { useData } from '../../../app/DataProvider';
import { hrefFor } from '../../../app/router';
import type { Exercise } from '../../../application/repository';
import { exerciseImageId } from '../../../domain/exerciseImages';
import { maxExercises } from '../../../domain/manualPlan';
import { GROUP_LABEL, MUSCLE_GROUPS, muscleGroupOf, type MuscleGroup } from '../../../domain/muscleGroups';
import {
 FILTROS_BIBLIOTECA, adicionarItens, criarExercicio, ordemBiblioteca, passaFiltro, prescricaoNova, type FiltroBiblioteca,
} from '../../../domain/treinoV2';
import { normalize } from '../../treino/util';
import { Folha, IconeV2, Miniatura } from '../../../ui/v2/v2';
import { catalogoDe, perfilDe, useEdicao, useRascunho, voltarPara } from './estado';
import './montagem-v2.css';

export type AlvoBiblioteca = { tipo: 'montar'; dia: number } | { tipo: 'editar'; id: string | null };

/** Biblioteca (r5/05-Biblioteca): tela cheia sobre o fundo escuro; vários exercícios de uma vez e "Criar exercício". */
export function Biblioteca({ alvo }: { alvo: AlvoBiblioteca }) {
 const { state } = useData();
 const [rascunho, setRascunho] = useRascunho();
 const [edicao, setEdicao] = useEdicao(alvo.tipo === 'editar' ? alvo.id : null);
 const [texto, setTexto] = useState('');
 const [filtro, setFiltro] = useState<FiltroBiblioteca>('Todos');
 const [escolhidos, setEscolhidos] = useState<string[]>([]);
 const [criando, setCriando] = useState(false);
 const extra = alvo.tipo === 'montar' ? rascunho?.custom : edicao?.custom;
 const catalogo = useMemo(() => state ? catalogoDe(state, extra) : {}, [state, extra]);
 if (!state) return null;
 const origem = alvo.tipo === 'montar' ? hrefFor({ tab: 'treino', view: 'montar', id: String(alvo.dia) })
  : alvo.id ? hrefFor({ tab: 'treino', view: 'editar', id: alvo.id }) : hrefFor({ tab: 'treino', view: 'novo' });
 const dia = alvo.tipo === 'montar' ? rascunho?.days[alvo.dia] : undefined;
 if (alvo.tipo === 'montar' && (!rascunho || !dia)) return <SemRascunho />;
 if (alvo.tipo === 'editar' && !edicao) return <SemRascunho voltar={origem} />;
 const nomeTreino = alvo.tipo === 'montar' ? dia!.name : (edicao!.nome.trim() || 'treino');
 const presentes = alvo.tipo === 'montar' ? dia!.exercises.map(i => i.sourceId) : edicao!.itens.map(i => i.sourceId);
 const noTreino = new Set(presentes.map(exerciseImageId));
 const vaga = alvo.tipo === 'montar' ? maxExercises(rascunho!) - dia!.exercises.length : Infinity;
 // Mesmo exercício com dois ids (plano antigo e catálogo das divisões): aparece uma vez.
 const vistos = new Set<string>();
 const unicos = Object.keys(catalogo).filter(id => {
  const identidade = exerciseImageId(id), nome = normalize(catalogo[id]!.n);
  if (vistos.has(identidade) || vistos.has(`n:${nome}`)) return false;
  vistos.add(identidade); vistos.add(`n:${nome}`);
  return true;
 });
 const ids = ordemBiblioteca(unicos, new Set(unicos.filter(id => noTreino.has(exerciseImageId(id)))))
  .filter(id => passaFiltro(muscleGroupOf(id, catalogo[id]!), filtro) && (!texto || normalize(catalogo[id]!.n).includes(normalize(texto))));
 const alternar = (id: string) => setEscolhidos(e => e.includes(id) ? e.filter(x => x !== id) : e.length >= vaga ? e : [...e, id]);
 const adicionar = (lista: readonly string[], cat: Readonly<Record<string, Exercise>> = catalogo) => {
  if (!lista.length) return;
  if (alvo.tipo === 'montar') setRascunho(adicionarItens(rascunho!, alvo.dia, lista, cat));
  else {
   const perfil = perfilDe(state);
   let key = Math.max(0, ...edicao!.itens.map(i => i.key));
   setEdicao({ ...edicao!, itens: [...edicao!.itens, ...lista.map(id => ({ key: ++key, id: null, sourceId: id, ex: prescricaoNova(id, cat[id]!, perfil) }))] });
  }
 };
 const criar = (nome: string, grupo: MuscleGroup) => {
  if (alvo.tipo === 'montar') {
   const r = criarExercicio(rascunho!, nome, grupo);
   setRascunho(r.draft);
   setEscolhidos(e => e.length >= vaga ? e : [...e, r.id]);
  } else {
   const custom = { ...(edicao!.custom ?? {}) };
   let n = 1; while (Object.hasOwn(custom, `proprio-${n}`)) n++;
   const id = `proprio-${n}`;
   custom[id] = { n: nome.trim().slice(0, 120), g: grupo, m: 'kg', s: [3, 3, 3], r: ['8–12', '8–12', '8–12'] };
   setEdicao({ ...edicao!, custom });
   setEscolhidos(e => [...e, id]);
  }
 };
 return <div className="bi-fundo">
  <a className="bi-fechar-area" href={origem} aria-label="Fechar a biblioteca" tabIndex={-1} onClick={e => { e.preventDefault(); voltarPara(origem); }} />
  <div className="bi-folha">
   <span className="v2-folha-alca" aria-hidden="true" />
   <div className="bi-topo">
    <h1 className="bi-titulo">Adicionar ao {nomeTreino}</h1>
    <a className="bi-fechar" href={origem} onClick={e => { e.preventDefault(); voltarPara(origem); }}>Fechar</a>
   </div>
   <label className="bi-busca"><IconeV2 nome="busca" size={18} /><span className="visually-hidden">Buscar exercício</span>
    <input type="search" placeholder="Buscar exercício" value={texto} onChange={e => setTexto(e.target.value)} />
   </label>
   <div className="bi-filtros" role="group" aria-label="Filtrar por grupo">
    {FILTROS_BIBLIOTECA.map(f => <button key={f} type="button" aria-pressed={f === filtro} onClick={() => setFiltro(f)}>{f}</button>)}
   </div>
   {vaga !== Infinity && vaga <= escolhidos.length ? <p className="bi-limite" role="status">As divisões prontas vão até {maxExercises(rascunho!)} exercícios por treino.</p> : null}
   {ids.length ? <div className="bi-grade">
    {ids.map(id => {
     const ex = catalogo[id]!, g = muscleGroupOf(id, ex), ja = noTreino.has(exerciseImageId(id)), marcado = escolhidos.includes(id);
     return <button key={id} type="button" className={`bi-item${marcado ? ' is-marcado' : ''}${ja ? ' is-no-treino' : ''}`} aria-pressed={ja ? undefined : marcado} disabled={ja}
      aria-label={ja ? `${ex.n}, já está no treino` : ex.n} onClick={() => alternar(id)}>
      <Miniatura id={id} ex={ex} size={96} raio={14} classe="bi-foto" />
      {ja ? <span className="bi-selo">No treino</span> : marcado ? <span className="bi-marca"><IconeV2 nome="check" size={16} peso={3} /></span> : <span className="bi-mais" aria-hidden="true">+</span>}
      <span className="bi-texto"><span className="bi-nome">{ex.n}</span><span className="bi-grupo">{ja ? 'No treino' : g ? GROUP_LABEL[g] : 'Exercício'}</span></span>
     </button>;
    })}
   </div> : <p className="bi-vazio">Nenhum exercício encontrado. Toque em "Criar exercício" para criar um com este nome.</p>}
  </div>
  <div className="v2-rodape com-sombra">
   <button type="button" className="v2-btn-contorno" onClick={() => setCriando(true)}>Criar exercício</button>
   <button type="button" className="v2-btn bi-adicionar" disabled={!escolhidos.length} onClick={() => { adicionar(escolhidos); voltarPara(origem); }}>{escolhidos.length ? `Adicionar ${escolhidos.length}` : 'Adicionar'}</button>
  </div>
  {criando ? <FolhaCriar inicial={texto} onClose={() => setCriando(false)} onCriar={criar} /> : null}
 </div>;
}

function FolhaCriar({ inicial, onCriar, onClose }: { inicial: string; onCriar: (nome: string, grupo: MuscleGroup) => void; onClose: () => void }) {
 const [nome, setNome] = useState(inicial);
 const [grupo, setGrupo] = useState<MuscleGroup | null>(null);
 const pronto = nome.trim().length > 0 && grupo !== null;
 return <Folha titulo="Criar exercício" onClose={onClose} rotuloFechar="Cancelar"
  rodape={<button type="button" className="v2-btn" disabled={!pronto} onClick={() => { if (pronto) { onCriar(nome, grupo!); onClose(); } }}>Criar e marcar</button>}>
  <label className="v2-campo">Nome do exercício<input value={nome} maxLength={120} autoComplete="off" onChange={e => setNome(e.target.value)} /></label>
  <span className="v2-rotulo" id="bi-grupo">Grupo</span>
  <div className="v2-opcoes" role="radiogroup" aria-labelledby="bi-grupo">
   {MUSCLE_GROUPS.map(g => <button key={g} type="button" role="radio" aria-checked={grupo === g} className="v2-opcao" onClick={() => setGrupo(g)}>{GROUP_LABEL[g]}</button>)}
  </div>
  <p className="v2-folha-texto">Sem foto: o app mostra a inicial do nome.</p>
 </Folha>;
}

function SemRascunho({ voltar = hrefFor({ tab: 'treino', view: 'lista' }) }: { voltar?: string }) {
 return <div className="v2-tela"><div className="v2-topo"><a className="v2-voltar" href={voltar} aria-label="Voltar"><IconeV2 nome="voltar" /></a></div>
  <p className="td-vazio">Nada sendo montado agora. Volte e comece de novo.</p></div>;
}
