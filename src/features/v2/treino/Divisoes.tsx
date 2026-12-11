import { useState } from 'react';
import { useData } from '../../../app/DataProvider';
import { hrefFor } from '../../../app/router';
import { DIAS_SEMANA, prescricaoTexto, rascunhoDaDivisao, recomendarDivisao, rotuloTreino, semanaDaDivisao, totalExercicios, type DivisaoJson } from '../../../domain/divisoes';
import { DIAS_CURTOS, citadoNaNota, rascunhoProprio, siglaTreino } from '../../../domain/treinoV2';
import { Passos, Rodape, Titulo, Topo, corDoTreino } from '../../../ui/v2/v2';
import { definirRascunho, perfilDe, respostasGuardadas, useDivisoes } from './estado';
import './montagem-v2.css';

const lista = hrefFor({ tab: 'treino', view: 'lista' });
const montar0 = hrefFor({ tab: 'treino', view: 'montar', id: '0' });

/** Escolher a divisão (r5/01-Divisao): as 6 divisões do dono, a recomendada primeiro, e "Criar minha divisão". */
export function Divisoes() {
 const { state } = useData();
 const dados = useDivisoes();
 const recomendada = state ? recomendarDivisao(respostasGuardadas(state)) : null;
 const [escolhida, setEscolhida] = useState<string | null>(recomendada);
 if (!state || !dados) return <p className="loading" role="status">Abrindo as divisões…</p>;
 const rec = dados.divisoes.find(d => d.id === recomendada);
 const outras = dados.divisoes.filter(d => d !== rec);
 const atual = dados.divisoes.find(d => d.id === escolhida);
 const usar = (div: DivisaoJson) => { definirRascunho(rascunhoDaDivisao(div, perfilDe(state))); window.location.hash = montar0; };
 const cartao = (d: DivisaoJson, comSelo: boolean) => <div key={d.id} className={`dv-card${escolhida === d.id ? ' is-on' : ''}`} role="radio" aria-checked={escolhida === d.id} tabIndex={0}
  aria-label={`${d.nome}, ${d.dias}`} onClick={e => { if (!(e.target as HTMLElement).closest('a')) setEscolhida(d.id); }}
  onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && e.target === e.currentTarget) { e.preventDefault(); setEscolhida(d.id); } }}>
  {comSelo ? <span className="dv-selo">Combina com suas respostas</span> : null}
  <div className="dv-l1">
   <span className="dv-texto"><span className="dv-nome">{d.nome}</span><span className="dv-dias">{d.dias} · {totalExercicios(d)} exercícios</span><span className="dv-resumo">{d.resumo}</span></span>
   <span className="dv-radio" aria-hidden="true" />
  </div>
  <div className="dv-chips">{d.treinos.map(t => <span key={t.id} className="v2-chip v2-chip-soft">{rotuloTreino(t)}</span>)}</div>
  <a className="dv-ver" href={hrefFor({ tab: 'treino', view: 'previa', id: d.id })}>Ver os treinos<span className="visually-hidden"> de {d.nome}</span></a>
 </div>;
 return <div className="v2-pagina">
  <div className="v2-brilho" aria-hidden="true" />
  <div className="v2-tela com-rodape">
   <Topo voltar={lista} voltarLabel="Voltar aos treinos" centro={<Passos atual={1} />} />
   <Titulo titulo="Como você quer dividir seus treinos?" sub="São sugestões: dá para mudar nomes, exercícios e dias depois." />
   <div className="dv-lista" role="radiogroup" aria-label="Divisões prontas">
    {rec ? cartao(rec, true) : null}
    {rec ? <span className="v2-secao">Outras sugestões</span> : null}
    {outras.map(d => cartao(d, false))}
   </div>
   <a className="dv-criar" href={hrefFor({ tab: 'treino', view: 'criar' })} onClick={() => definirRascunho(rascunhoProprio(perfilDe(state)))}>
    <span className="dv-criar-mais" aria-hidden="true">+</span>
    <span className="dv-texto"><span className="dv-nome">Criar minha divisão</span><span className="dv-dias">Do zero, com os nomes e os dias que você quiser</span></span>
   </a>
  </div>
  <Rodape>{atual ? <button type="button" className="v2-btn" onClick={() => usar(atual)}>Usar {atual.nome}</button>
   : <button type="button" className="v2-btn" disabled>Escolha uma divisão</button>}</Rodape>
 </div>;
}

/** Prévia da divisão (r5/02-PreviaDivisao): a semana sugerida e todos os exercícios. */
export function Previa({ id }: { id: string }) {
 const { state } = useData();
 const dados = useDivisoes();
 if (!state || !dados) return <p className="loading" role="status">Abrindo a divisão…</p>;
 const div = dados.divisoes.find(d => d.id === id);
 const voltar = hrefFor({ tab: 'treino', view: 'divisoes' });
 if (!div) return <div className="v2-tela"><Topo voltar={voltar} /><p className="td-vazio">Divisão não encontrada.</p></div>;
 const semana = semanaDaDivisao(div);
 const livres = semana.some(i => i === null);
 const comMarca = div.treinos.some(t => t.ex.some(e => citadoNaNota(e.nome, div.nota)));
 return <div className="v2-pagina">
  <div className="v2-brilho" aria-hidden="true" />
  <div className="v2-tela com-rodape pv-tela">
   <Topo voltar={voltar} centro={<span className="v2-topo-titulo">Sugestão</span>} />
   <Titulo titulo={div.nome} sub={div.resumo} margem={false} />
   <div className="v2-card pv-semana">
    <span className="pv-rotulo">Semana sugerida{livres ? ' · dias livres para esporte e descanso' : ''}</span>
    <div className="pv-dias">
     {DIAS_SEMANA.map((_, i) => { const t = semana[i]; const nome = t !== null && t !== undefined ? div.treinos[t]?.nome : null;
      return <span key={i} className="pv-dia" role="img" aria-label={`${DIAS_CURTOS[i]}: ${nome ?? 'livre'}`}>
       {nome ? <span className={`pv-quadro v2-cor-${corDoTreino(t!)}`} aria-hidden="true">{siglaTreino(nome)}</span> : <span className="pv-quadro pv-livre" aria-hidden="true" />}
       <span aria-hidden="true">{DIAS_CURTOS[i]}</span>
      </span>; })}
    </div>
   </div>
   {div.treinos.map((t, i) => <section key={t.id} className="v2-card pv-treino" aria-label={t.nome}>
    <div className="pv-cabeca"><span className={`pv-chip v2-cor-${corDoTreino(i)}`}>{rotuloTreino(t)}</span><span className="pv-foco">{t.foco ? `${t.foco} · ` : ''}{t.ex.length} exercícios</span></div>
    <div>{t.ex.map((e, k) => <div key={k} className="pv-linha"><span className="pv-nome">{e.nome}{citadoNaNota(e.nome, div.nota) ? ' *' : ''}</span><span className="pv-presc">{prescricaoTexto(e.series, e.reps)}</span></div>)}</div>
   </section>)}
   {div.nota ? <p className="v2-aviso-cuidado">{comMarca ? '* ' : ''}{div.nota}</p> : null}
  </div>
  <Rodape><button type="button" className="v2-btn" onClick={() => { definirRascunho(rascunhoDaDivisao(div, perfilDe(state))); window.location.hash = montar0; }}>Usar esta divisão</button></Rodape>
 </div>;
}
