import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { useData } from '../../../app/DataProvider';
import { FOOD_DISLIKES_MAX, validateOnboardingAnswers } from '../../../domain/onboarding';
import type { DaysPerWeek, Duration, Experience, FixedKind, Goal, Lifestyle, Place, Sex } from '../../../domain/onboarding';
import { EQUIPMENT, PAIN_REGIONS, type Equipment, type PainRegion } from '../../../domain/planEngine';
import { semPlanoMontado } from '../../../domain/metaSemana';
import { APARELHOS, type Aparelho } from '../../../domain/primeiroAcesso';
import { Frango } from '../../../ui/Frango';
import { Folha, IconeV2 } from '../../../ui/v2/v2';
import { SAFETY_HELP, opcoesDeSaude, saudeParaOSexo, toggleSafetyAnswer } from '../../assistente/assistantText';
import { ALLERGIES, ALLERGY_NOTE, DISLIKE_GROUPS, foodAnswersOf } from '../../assistente/food';
import type { AssistantMode } from '../../assistente/store';
import { Marca, Radio } from './componentes';
import { PlanoPronto } from './PlanoPronto';
import { gravarProgresso, lerProgresso, limparProgresso, paraAnswers, respostasIniciais, TOTAL_PERGUNTAS, type Respostas } from './respostas';
import './primeiro-acesso.css';

// Primeiro acesso v2 (T3): as 8 perguntas de html/r6/01 a 08 e o Plano pronto (09). Guardam o mesmo OnboardingAnswers
// do assistente de hoje e usam as mesmas validações; textos de segurança iguais aos de hoje (assistantText.ts).

const svg = (d: ReactNode) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
const HALTER = svg(<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12" />);
const OBJETIVOS: [Goal, string, string, ReactNode][] = [
 ['perder', 'Perder gordura', 'Emagrecer mantendo a força', svg(<><path d="M4 7l6 6 4-4 6 6" /><path d="M20 11v4h-4" /></>)],
 ['massa', 'Ganhar massa', 'Mais músculo e mais carga', HALTER],
 ['recomp', 'Recomposição', 'Perder gordura e ganhar músculo', svg(<path d="M4 12h16M12 4v16" />)],
 ['saude', 'Saúde e disposição', 'Treinar para se sentir bem', svg(<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />)],
];
const NIVEIS: [Experience, string, string][] = [
 ['nunca', 'Nunca treinei', 'Ou parei faz mais de 1 ano'],
 ['iniciante', 'Iniciante', 'Treino há menos de 1 ano'],
 ['intermediario', 'Intermediário', 'Treino há mais de 1 ano, com constância'],
];
const TEMPOS: [Duration, string][] = [['curto', '30–45 min'], ['medio', '45–60 min'], ['longo', '60–90 min']];
const LOCAIS: [Place, string, string, ReactNode][] = [
 ['academia', 'Academia', 'Máquinas, barras e halteres', HALTER],
 ['casa_equip', 'Em casa, com equipamento', 'Halteres, elástico ou banco', svg(<><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" /><path d="M9 14h6" /></>)],
 ['casa_livre', 'Em casa, sem nada', 'Só o peso do corpo', svg(<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />)],
];
const EQUIP_NOME: Record<Equipment, string> = { halteres: 'Halteres', elastico: 'Elástico', barra_fixa: 'Barra fixa', banco: 'Banco' };
/** Chips de Q3: Futebol, Vôlei e Yoga são `esporte` com nome (um esporte por vez, como no assistente de hoje). */
const ATIVIDADES: { id: string; nome: string; kind: FixedKind; label?: string }[] = [
 { id: 'jiu', nome: 'Jiu-jitsu', kind: 'luta' }, { id: 'corrida', nome: 'Corrida', kind: 'corrida' },
 { id: 'futebol', nome: 'Futebol', kind: 'esporte', label: 'Futebol' }, { id: 'volei', nome: 'Vôlei', kind: 'esporte', label: 'Vôlei' },
 { id: 'yoga', nome: 'Yoga', kind: 'esporte', label: 'Yoga' },
];
const LETRAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const DIAS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
const SEXOS: [Sex, string][] = [['m', 'Masculino'], ['f', 'Feminino'], ['nao_informar', 'Prefiro não informar']];
const ROTINAS: [Lifestyle, string][] = [['pouco', 'Pouco'], ['moderado', 'Moderado'], ['muito', 'Muito']];
/** Regiões de PainRegion com o texto do desenho. */
const DORES: Record<PainRegion, [string, string]> = {
 ombro: ['Ombro', 'Evita desenvolvimento acima da cabeça'], joelho: ['Joelho', 'Troca agachamento profundo e saltos'],
 lombar: ['Lombar', 'Evita cargas pesadas nas costas'], punho_cotovelo: ['Punho ou cotovelo', 'Prefere pegadas neutras'],
 quadril: ['Quadril', 'Diminui amplitude em afundos'],
};
const ESTILOS: [Respostas['food']['style'], string][] = [['tudo', 'Tudo'], ['vegetariano', 'Vegetariano'], ['vegano', 'Vegano']];
const NAO_COME: [Respostas['food']['restrictions'][number], string][] = [['sem_lactose', 'Lactose'], ['sem_gluten', 'Glúten'], ['ovo', 'Ovo'], ['peixe', 'Peixe'], ['amendoim', 'Amendoim'], ['soja', 'Soja']];
const MUITOS = 'São muitos alimentos para tirar. Desmarque alguns para o app conseguir montar o cardápio.';

const toggle = <T,>(lista: readonly T[], v: T): T[] => (lista.includes(v) ? lista.filter(x => x !== v) : [...lista, v]);

function Grupo({ rotulo, colunas, children }: { rotulo: string; colunas?: number; children: ReactNode }) {
 return <div className="pa-grupo"><span className="pa-rotulo" aria-hidden="true">{rotulo}</span>
  <div role="group" aria-label={rotulo} className={colunas ? 'pa-grade' : 'pa-chips'} style={colunas ? { gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` } : undefined}>{children}</div>
 </div>;
}
const Pilula = ({ ativo, onClick, children, rotulo, desligada }: { ativo: boolean; onClick: () => void; children: ReactNode; rotulo?: string; desligada?: boolean }) =>
 <button type="button" aria-pressed={ativo} aria-label={rotulo} disabled={desligada} className={`pa-pilula${ativo ? ' is-on' : ''}`} onClick={onClick}>{children}</button>;
const Chip = ({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: ReactNode }) =>
 <button type="button" aria-pressed={ativo} className={`pa-chip${ativo ? ' is-on' : ''}`} onClick={onClick}>{children}</button>;

type Passo = number | 'pronto';

export function PrimeiroAcesso({ mode, onSair }: { mode: AssistantMode; onSair: () => void }) {
 const { state } = useData();
 const refazer = mode === 'refazer';
 const [inicio] = useState(() => (refazer ? null : lerProgresso()));
 const [passo, setPasso] = useState<Passo>(inicio?.passo ?? 0);
 const [r, setR] = useState<Respostas>(() => inicio?.r ?? respostasIniciais(refazer, state));
 const [tentou, setTentou] = useState(false);
 const [sexoAberto, setSexoAberto] = useState(false);
 const [detalhes, setDetalhes] = useState(false);
 const titulo = useRef<HTMLHeadingElement>(null);
 const set = (p: Partial<Respostas>) => setR(x => ({ ...x, ...p }));

 useEffect(() => { titulo.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, [passo]);
 // Retomar no meio (R6): o passo e as respostas que podem ser guardadas ficam neste aparelho até o plano ser montado.
 useEffect(() => { if (!refazer && typeof passo === 'number') gravarProgresso(passo, r); }, [refazer, passo, r]);

 // Voltar do sistema: uma entrada de histórico de guarda o tempo todo (como no assistente de hoje). Na pergunta 1 o voltar
 // sai das perguntas (Boas-vindas no primeiro acesso, fecha no refazer), sem prender a navegação.
 const guarda = useRef(false);
 const voltarRef = useRef<() => void>(() => undefined);
 useEffect(() => { if (!guarda.current) { history.pushState({ assistente: true }, ''); guarda.current = true; } }, [passo]);
 useEffect(() => {
  const hash = window.location.hash;
  const onPop = () => { guarda.current = false; voltarRef.current(); };
  window.addEventListener('popstate', onPop);
  return () => { window.removeEventListener('popstate', onPop); if (guarda.current && window.location.hash === hash) { guarda.current = false; history.back(); } };
 }, []);

 const checado = validateOnboardingAnswers(paraAnswers(r));
 const erros: Record<string, string> = checado.ok ? {} : checado.errors;
 const erroCorpo = ['body.age', 'body.weightKg', 'body.heightCm'].map(k => erros[k]).find(Boolean);
 const excessoNaoCome = r.querCardapio && foodAnswersOf({ ...r.food, dedication: 'cardapio' }).dislikes.length > FOOD_DISLIKES_MAX;

 const respondida = (p: number): boolean => {
  if (p === 0) return !!r.goal;
  if (p === 1) return !!r.experience;
  if (p === 2) return !!r.daysPerWeek && !!r.duration;
  if (p === 3) return !!r.place && (r.place !== 'casa_equip' || r.equipment.length > 0);
  if (p === 4) return [r.idade, r.peso, r.altura].every(v => v.trim() !== '');
  if (p === 5) return r.safety.length > 0;
  if (p === 6) return r.pains.length > 0 || r.semDor;
  return true;
 };
 const avancar = () => {
  if (typeof passo !== 'number') return;
  if (!respondida(passo)) { setTentou(true); return; }
  if (passo === 2 && r.activities.some(a => !a.days.length)) { setTentou(true); return; }
  if (passo === 4 && erroCorpo) { setTentou(true); return; }
  if (passo === 7) { if (excessoNaoCome) { setTentou(true); return; } set({ semDieta: false }); }
  setTentou(false);
  setPasso(passo === TOTAL_PERGUNTAS - 1 ? 'pronto' : passo + 1);
 };
 const pular = () => {
  if (passo === 6) set({ pains: [], semDor: false });
  if (passo === 7) set({ semDieta: true });
  setTentou(false);
  setPasso(passo === 6 ? 7 : 'pronto');
 };
 const voltar = () => {
  setTentou(false);
  if (passo === 'pronto') { setPasso(TOTAL_PERGUNTAS - 1); return; }
  if (passo === 0) { onSair(); return; }
  setPasso(passo - 1);
 };
 voltarRef.current = voltar;
 const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && !document.querySelector('.v2-folha')) { e.preventDefault(); voltar(); }
 };

 if (!state) return null;
 if (passo === 'pronto') {
  if (!checado.ok) return <div className="pa" role="dialog" aria-modal="true" aria-labelledby="pa-h" onKeyDown={onKey}><div className="pa-corpo">
   <h1 id="pa-h" className="pa-h1" ref={titulo} tabIndex={-1}>Seu plano</h1>
   <p className="pa-erro" role="alert">Alguma resposta ficou inválida. Volte e confira.</p>
   <button type="button" className="v2-btn" onClick={voltar}>Voltar</button>
  </div></div>;
  return <div onKeyDown={onKey}><PlanoPronto answers={checado.value} aparelhos={r.aparelhos} refazer={refazer && !semPlanoMontado(state.settings)} titulo={titulo}
   onVoltar={alvo => setPasso(alvo)} onFeito={limparProgresso} /></div>;
 }

 const n = passo + 1;
 const temPular = passo === 6 || passo === 7;
 const cabeca = (h: string, sub: string, frango?: 'acenando' | 'estagio-2' | 'refeicao') => <div className="pa-cabeca">
  <div className="pa-cabeca-textos">
   <span className="pa-n" aria-hidden="true">{n} de {TOTAL_PERGUNTAS}</span>
   <h1 id="pa-h" className="pa-h1" ref={titulo} tabIndex={-1}>{h}</h1>
   <span className="pa-sub">{sub}</span>
  </div>
  {frango ? <Frango pose={frango} size={72} className="pa-frango" /> : null}
 </div>;
 const nota = (t: string) => <p className="pa-nota">{t}</p>;
 const atividadeDe = (k: FixedKind) => r.activities.find(a => a.kind === k);
 const chipAtivo = (c: (typeof ATIVIDADES)[number]) => { const a = atividadeDe(c.kind); return !!a && (c.kind !== 'esporte' || a.label === c.label); };
 const tocarAtividade = (c: (typeof ATIVIDADES)[number]) => {
  const a = atividadeDe(c.kind);
  if (chipAtivo(c)) set({ activities: r.activities.filter(x => x.kind !== c.kind) });
  else if (a) set({ activities: r.activities.map(x => (x.kind === c.kind ? { ...x, label: c.label } : x)), nenhumaAtividade: false });
  else set({ activities: [...r.activities, { kind: c.kind, days: [], ...(c.label ? { label: c.label } : {}) }], nenhumaAtividade: false });
 };
 const tocarDia = (k: FixedKind, d: number) => set({ activities: r.activities.map(a => (a.kind === k ? { ...a, days: toggle(a.days, d) } : a)) });
 const ocupado = (d: number, k: FixedKind) => r.activities.some(a => a.kind !== k && a.days.includes(d));

 let corpo: ReactNode;
 let erro = '';
 if (passo === 0) {
  corpo = <>{cabeca('Qual é o seu objetivo?', 'Isso define o volume do treino e as metas da dieta.', 'acenando')}
   <div className="pa-lista" role="radiogroup" aria-labelledby="pa-h">{OBJETIVOS.map(([k, t, s, i]) => <Radio key={k} ativo={r.goal === k} titulo={t} sub={s} icone={i} onClick={() => set({ goal: k })} />)}</div></>;
  erro = 'Escolha um objetivo para continuar.';
 } else if (passo === 1) {
  corpo = <>{cabeca('Há quanto tempo você treina?', 'Para acertar a quantidade de séries e os exercícios.', 'estagio-2')}
   <div className="pa-lista" role="radiogroup" aria-labelledby="pa-h">{NIVEIS.map(([k, t, s]) => <Radio key={k} ativo={r.experience === k} titulo={t} sub={s} onClick={() => set({ experience: k })} />)}</div>
   {nota('Na dúvida, escolha o nível abaixo. O app sobe a carga com você.')}</>;
  erro = 'Escolha uma opção para continuar.';
 } else if (passo === 2) {
  const nomeDe = (a: { kind: FixedKind; label?: string }) => ATIVIDADES.find(c => c.kind === a.kind && (a.kind !== 'esporte' || c.label === a.label))?.nome ?? a.label ?? 'Esporte';
  corpo = <>{cabeca('Quanto tempo você tem?', 'Pense numa semana normal, sem exagero.')}
   <Grupo rotulo="Dias de treino por semana" colunas={5}>{([2, 3, 4, 5, 6] as DaysPerWeek[]).map(d => <Pilula key={d} ativo={r.daysPerWeek === d} rotulo={`${d} dias`} onClick={() => set({ daysPerWeek: d })}>{d}</Pilula>)}</Grupo>
   <Grupo rotulo="Tempo por treino" colunas={3}>{TEMPOS.map(([k, t]) => <Pilula key={k} ativo={r.duration === k} onClick={() => set({ duration: k })}>{t}</Pilula>)}</Grupo>
   <div className="pa-grupo">
    <Grupo rotulo="Já pratica outra atividade? (opcional)">
     {ATIVIDADES.map(c => <Chip key={c.id} ativo={chipAtivo(c)} onClick={() => tocarAtividade(c)}>{c.nome}</Chip>)}
     <Chip ativo={r.nenhumaAtividade && !r.activities.length} onClick={() => set({ activities: [], nenhumaAtividade: true })}>Nenhuma</Chip>
    </Grupo>
    {r.activities.map(a => <div key={a.kind} className="pa-dias" role="group" aria-label={`Dias de ${nomeDe(a)}`}>
     <span className="pa-dias-nome" aria-hidden="true">{nomeDe(a)}</span>
     {LETRAS.map((l, d) => <Pilula key={d} ativo={a.days.includes(d)} desligada={ocupado(d, a.kind)} rotulo={DIAS[d]} onClick={() => tocarDia(a.kind, d)}>{l}</Pilula>)}
    </div>)}
   </div>
   {nota('Os dias das outras atividades entram na semana e contam para a meta.')}</>;
  erro = !r.daysPerWeek || !r.duration ? 'Escolha os dias e o tempo para continuar.' : 'Escolha em quais dias faz cada atividade.';
 } else if (passo === 3) {
  corpo = <>{cabeca('Onde você vai treinar?', 'Os exercícios mudam conforme o que você tem à mão.')}
   <div className="pa-lista" role="radiogroup" aria-labelledby="pa-h">{LOCAIS.map(([k, t, s, i]) => <Radio key={k} ativo={r.place === k} titulo={t} sub={s} icone={i} onClick={() => set({ place: k })} />)}</div>
   {r.place === 'academia' ? <Grupo rotulo="Na academia, evitar algum aparelho? (opcional)">
    {APARELHOS.map(([k, t]) => <Chip key={k} ativo={r.aparelhos.includes(k)} onClick={() => set({ aparelhos: toggle<Aparelho>(r.aparelhos, k) })}>{t}</Chip>)}
    <Chip ativo={!r.aparelhos.length} onClick={() => set({ aparelhos: [] })}>Nenhum</Chip>
   </Grupo> : null}
   {r.place === 'casa_equip' ? <Grupo rotulo="O que você tem em casa?">
    {EQUIPMENT.map(k => <Chip key={k} ativo={r.equipment.includes(k)} onClick={() => set({ equipment: toggle(r.equipment, k) })}>{EQUIP_NOME[k]}</Chip>)}
   </Grupo> : null}</>;
  erro = r.place === 'casa_equip' ? 'Marque ao menos um equipamento.' : 'Escolha onde vai treinar.';
 } else if (passo === 4) {
  const campo = (k: 'idade' | 'peso' | 'altura', rotulo: string, unidade: string, modo: 'numeric' | 'decimal', exemplo: string) => <label className="pa-campo">{rotulo}
   <span className="pa-caixa"><input type="text" inputMode={modo} autoComplete="off" placeholder={exemplo} value={r[k]} onChange={e => set({ [k]: e.target.value })} aria-invalid={tentou && erroCorpo ? true : undefined} /><span className="pa-unidade">{unidade}</span></span>
  </label>;
  const sexo = SEXOS.find(([k]) => k === r.sex)?.[1];
  corpo = <>{cabeca('Um pouco sobre você', 'Para as metas da dieta e a carga inicial.')}
   <div className="pa-campos">
    {campo('idade', 'Idade', 'anos', 'numeric', '30')}
    {campo('peso', 'Peso', 'kg', 'decimal', '70')}
    {campo('altura', 'Altura', 'm', 'decimal', '1,70')}
    <div className="pa-campo"><span id="pa-sexo">Sexo</span>
     <button type="button" className="pa-caixa pa-caixa-botao" aria-labelledby="pa-sexo pa-sexo-valor" aria-haspopup="dialog" onClick={() => setSexoAberto(true)}>
      <span id="pa-sexo-valor" className={sexo ? (sexo.length > 10 ? 'pa-valor-longo' : undefined) : 'pa-vazio'}>{sexo ?? 'Escolher'}</span>
     </button>
    </div>
   </div>
   <Grupo rotulo="No dia a dia você se movimenta" colunas={3}>{ROTINAS.map(([k, t]) => <Pilula key={k} ativo={r.lifestyle === k} onClick={() => set({ lifestyle: k })}>{t}</Pilula>)}</Grupo>
   {nota('Usamos só para calcular calorias e proteína. Tudo fica neste aparelho.')}
   {sexoAberto ? <Folha titulo="Sexo" onClose={() => setSexoAberto(false)}>
    <p className="pa-folha-texto">Só para a conta das calorias; não é guardado.</p>
    <div className="pa-lista" role="radiogroup" aria-label="Sexo">{SEXOS.map(([k, t]) => <Radio key={k} ativo={r.sex === k} titulo={t} onClick={() => { set({ sex: k, safety: saudeParaOSexo(r.safety, k) }); setSexoAberto(false); }} />)}</div>
   </Folha> : null}</>;
  erro = respondida(4) ? erroCorpo ?? '' : 'Preencha idade, peso e altura para continuar.';
  if (erro && erro === erros['body.heightCm']) erro = 'Altura: informe em metros, entre 1,00 e 2,50. Exemplo: 1,75.';
 } else if (passo === 5) {
  corpo = <>{cabeca('Alguma dessas se aplica a você?', 'É para o seu treino ser seguro.')}
   <div className="pa-lista pa-lista-8" role="group" aria-labelledby="pa-h">{opcoesDeSaude(r.sex).map(([k, t]) => {
    // O texto de hoje fica inteiro: o que está entre parênteses vira a linha de baixo do cartão.
    const i = t.indexOf(' (');
    return <Marca key={k} ativo={r.safety.includes(k)} titulo={i > 0 ? t.slice(0, i) : t} sub={i > 0 ? t.slice(i + 2, -1) : undefined} onClick={() => set({ safety: toggleSafetyAnswer(r.safety, k) })} />;
   })}</div>
   <p className="pa-texto">{SAFETY_HELP}</p></>;
  erro = 'Marque uma opção para continuar.';
 } else if (passo === 6) {
  corpo = <>{cabeca('Sente dor em algum lugar?', 'O plano evita o que força a região. Dor forte? Procure um profissional.')}
   <div className="pa-lista pa-lista-8" role="group" aria-labelledby="pa-h">
    {PAIN_REGIONS.map(k => <Marca key={k} ativo={r.pains.includes(k)} titulo={DORES[k][0]} sub={DORES[k][1]} onClick={() => set({ pains: toggle(r.pains, k), semDor: false })} />)}
    <Marca ativo={r.semDor && !r.pains.length} titulo="Não sinto dor" onClick={() => set({ pains: [], semDor: !(r.semDor && !r.pains.length) })} />
   </div></>;
  erro = 'Marque uma opção ou toque em Pular.';
 } else {
  const alergia = r.food.restrictions.some(x => ALLERGIES.includes(x));
  const f = (p: Partial<Respostas['food']>) => set({ food: { ...r.food, ...p } });
  corpo = <>{cabeca('E a dieta?', 'Dá para pular e usar só as metas de calorias e proteína.', 'refeicao')}
   <button type="button" role="switch" aria-checked={r.querCardapio} className={`pa-cartao${r.querCardapio ? ' is-on' : ''}`} onClick={() => set({ querCardapio: !r.querCardapio })}>
    <span className="pa-textos"><span className="pa-t">Quero um cardápio pronto</span><span className="pa-s">Uma sugestão por refeição, que você pode trocar quando quiser</span></span>
    <span className="pa-radio" aria-hidden="true" />
   </button>
   {r.querCardapio ? <>
    <Grupo rotulo="Como você come" colunas={3}>{ESTILOS.map(([k, t]) => <Pilula key={k} ativo={r.food.style === k} onClick={() => f({ style: k })}>{t}</Pilula>)}</Grupo>
    <Grupo rotulo="Refeições por dia" colunas={3}>{([3, 4, 5] as const).map(m => <Pilula key={m} ativo={r.food.mealsPerDay === m} rotulo={`${m} refeições`} onClick={() => f({ mealsPerDay: m })}>{m}</Pilula>)}</Grupo>
    <Grupo rotulo="Não come (opcional)">{NAO_COME.map(([k, t]) => <Chip key={k} ativo={r.food.restrictions.includes(k)} onClick={() => f({ restrictions: toggle(r.food.restrictions, k) })}>{t}</Chip>)}</Grupo>
    {alergia ? <p className="pa-nota">{ALLERGY_NOTE}</p> : null}
    <button type="button" className="pa-mais" aria-expanded={detalhes} onClick={() => setDetalhes(!detalhes)}>Mais detalhes (opcional)<span className={detalhes ? 'pa-seta is-aberta' : 'pa-seta'}><IconeV2 nome="abaixo" size={18} /></span></button>
    {detalhes ? <>
     <Grupo rotulo="Alimentos que você não come">{DISLIKE_GROUPS.map(([k, t]) => <Chip key={k} ativo={r.food.groups.includes(k)} onClick={() => f({ groups: toggle(r.food.groups, k) })}>{t}</Chip>)}</Grupo>
     <Grupo rotulo="Você usa whey ou proteína em pó?" colunas={2}><Pilula ativo={r.food.whey} onClick={() => f({ whey: true })}>Sim, uso</Pilula><Pilula ativo={!r.food.whey} onClick={() => f({ whey: false })}>Não uso</Pilula></Grupo>
    </> : null}
   </> : null}</>;
  erro = excessoNaoCome ? MUITOS : '';
 }
 const mostrarErro = tentou && (!respondida(passo) || (passo === 2 && r.activities.some(a => !a.days.length)) || (passo === 4 && !!erroCorpo) || (passo === 7 && excessoNaoCome));

 return <div className="pa" role="dialog" aria-modal="true" aria-labelledby="pa-h" onKeyDown={onKey}>
  <div className="pa-corpo" key={passo}>
   <div className="pa-topo">
    <button type="button" className="pa-voltar" aria-label={passo === 0 && refazer ? 'Sair' : 'Voltar'} onClick={voltar}><IconeV2 nome="voltar" /></button>
    <div className="pa-progresso" role="progressbar" aria-label="Progresso" aria-valuemin={1} aria-valuemax={TOTAL_PERGUNTAS} aria-valuenow={n} aria-valuetext={`Pergunta ${n} de ${TOTAL_PERGUNTAS}`}>
     {Array.from({ length: TOTAL_PERGUNTAS }, (_, i) => <span key={i} className={i < n ? 'is-on' : undefined} />)}
    </div>
    {temPular ? <button type="button" className="pa-pular" onClick={pular}>Pular</button> : <span className="pa-espaco" />}
   </div>
   {corpo}
   {mostrarErro && erro ? <p className="pa-erro" role="alert">{erro}</p> : null}
  </div>
  <div className="pa-rodape">
   <button type="button" className="v2-btn" aria-disabled={!respondida(passo) ? true : undefined} onClick={avancar}>{passo === 7 ? 'Montar meu plano' : 'Continuar'}</button>
  </div>
 </div>;
}
