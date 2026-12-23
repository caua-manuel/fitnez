import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useData } from '../../../app/DataProvider';
import { hrefFor } from '../../../app/router';
import type { DayIso } from '../../../domain/calendar';
import { applyAdjustments, editDietOption, type DietOption, type DietOptionFields, type MealKey } from '../../../domain/diet';
import { HORARIO, comiOutraCoisa, detalheDaOutra, fotoDoPrato, nomeDaOpcao, opcaoParaRegistrar, opcoesDoDia, porcaoTexto, resumoDasOpcoes } from '../../../domain/dietaV2';
import { Frango } from '../../../ui/Frango';
import { showToast } from '../../../ui/UndoToast';
import { BotaoVoltar, Confirmar, Folha, IconeV2 } from '../../../ui/v2/v2';
import { LABEL_NOTE, MENU_NOTE, catalogOf, fmt, hasAllergy, nextKey, parseDecimal, showDecimal } from '../../dieta/dietData';
import { useDietDay } from '../../dieta/useDietDay';
import { NOME } from './comum';

// Refeição (html/r3/02) e Editar opção (html/r3/03). A escolha, o registro, a troca de alimento (ADR 013) e a edição
// são os de hoje; só a tela é nova.
type OpcaoGerada = DietOption & { foods?: { id: string; qty: number }[] };
const semVerificar = (t: string) => t.replace(' (a verificar)', '');

/** Itens da opção marcada, cada um com "Trocar" quando o cardápio é do assistente (a troca de hoje, com confirmação se editada). */
function Itens({ meal, op, nome, hoje }: { meal: MealKey; op: OpcaoGerada; nome: string; hoje: DayIso }) {
 const { state, repository, run, commit, busy } = useData();
 const [pendente, setPendente] = useState<{ i: number; revision: number } | null>(null);
 // Ids já mostrados em cada posição, para a sequência de trocas não voltar ao anterior.
 const vistos = useRef(new Map<number, string[]>());
 const foods = op.foods ?? [];
 const trocar = async (j: number, expectedRevision: number) => {
  if (!state) return;
  const id = foods[j]?.id;
  if (!id) return;
  const antes = structuredClone(catalogOf(state)[meal]);
  const exclude = [...new Set([...(vistos.current.get(j) ?? []), id])];
  const r = await run(async () => {
   const gd = await import('../../../application/generatedDiet');
   return gd.swapDietFood(repository, { meal, optionKey: op.key, foodId: id, expectedRevision, today: hoje, exclude });
  });
  if (r === undefined) return;
  if (r === null) { showToast('Não há troca parecida para este alimento.'); return; }
  const agora = (r.catalog.diet as Record<string, OpcaoGerada[] | undefined>)[meal]?.find(o => o.key === op.key)?.foods?.[j]?.id;
  vistos.current.set(j, agora ? [...exclude, agora] : exclude);
  showToast('Alimento trocado', () => void commit(s => { s.catalog.diet = { ...s.catalog.diet, [meal]: antes }; return s; }));
 };
 return <>
  <ul className="dv2-itens" aria-label={`Alimentos de ${nome}`}>
   {op.items.map((t, j) => <li key={j} className="dv2-item">
    <span>{porcaoTexto(semVerificar(t))}</span>
    {foods[j] ? <button type="button" className="dv2-trocar" aria-disabled={busy} aria-label={`Trocar este alimento: ${semVerificar(t)}`} onClick={() => {
     if (busy || !state) return;
     if (op.edited) setPendente({ i: j, revision: state.revision }); else void trocar(j, state.revision);
    }}>Trocar</button> : null}
   </li>)}
  </ul>
  {pendente ? <Confirmar titulo="Trocar alimento?" texto="Trocar vai refazer a lista desta opção e descartar a sua edição. Você pode desfazer logo depois." confirmar="Trocar mesmo"
   onConfirmar={() => void trocar(pendente.i, pendente.revision)} onClose={() => setPendente(null)} /> : null}
 </>;
}

/** Detalhe opcional do "Comi fora": nome e calorias. */
export function OutraCoisa({ nome, inicial, onRegistrar, onClose }: { nome: string; inicial?: { nome: string; kcal: number }; onRegistrar: (n: string, kcal: number | null) => void; onClose: () => void }) {
 const [texto, setTexto] = useState(inicial?.nome ?? '');
 const [kcal, setKcal] = useState(inicial?.kcal ? String(inicial.kcal) : '');
 const [erro, setErro] = useState('');
 const enviar = (e: FormEvent) => {
  e.preventDefault();
  const k = kcal.trim() ? parseDecimal(kcal) : null;
  if (kcal.trim() && k === null) { setErro('Calorias: use só números.'); return; }
  onRegistrar(texto, k); onClose();
 };
 return <Folha titulo={`O que você comeu no ${nome.toLowerCase()}?`} onClose={onClose} rotuloFechar="Cancelar"
  rodape={<button type="submit" form="dv2-outra" className="v2-btn">Salvar</button>}>
  <form id="dv2-outra" className="dv2-form" onSubmit={enviar} noValidate>
   <label className="dv2-campo">O que foi<input type="text" maxLength={120} autoComplete="off" value={texto} onChange={e => setTexto(e.target.value)} placeholder="Ex.: pizza" /></label>
   <label className="dv2-campo">Calorias (kcal, opcional)<input type="text" inputMode="numeric" autoComplete="off" value={kcal} aria-invalid={erro ? true : undefined} aria-describedby={erro ? 'dv2-outra-erro' : undefined} onChange={e => { setKcal(e.target.value); setErro(''); }} /></label>
   {erro ? <p className="dv2-erro" id="dv2-outra-erro">{erro}</p> : null}
  </form>
 </Folha>;
}

export function RefeicaoV2({ meal, dia, hoje }: { meal: MealKey; dia: DayIso; hoje: DayIso }) {
 const { state } = useData();
 const { dd, catalog, type, update, choose, mark, unmark, snapshotMeal, restoreMeal } = useDietDay(dia);
 const [outra, setOutra] = useState(false);
 const [semFoto, setSemFoto] = useState(false);
 if (!state) return null;
 const esconder = state.settings.onboarding?.hideDietNumbers === true;
 // T5.1 a: só as opções do tipo de dia de hoje, com o nome de cada uma (ou "Opção A/B/C").
 const ops = opcoesDoDia(catalog[meal], type) as OpcaoGerada[];
 const nomeDe = (o: DietOption) => nomeDaOpcao(o, Math.max(0, ops.findIndex(x => x.key === o.key)), ops.length);
 const gerado = ops.some(o => Array.isArray(o.foods));
 // T5.2: com uma opção só, ela já vale (sem seletor); com mais de uma, a escolhida.
 const escolhida = opcaoParaRegistrar(ops, dd.pick[meal]);
 const uma = ops.length === 1;
 const comida = Boolean(dd.eaten[meal]);
 const diaQ = dia === hoje ? undefined : dia;
 const voltar = hrefFor({ tab: 'dieta', day: diaQ });
 const nota = escolhida ? applyAdjustments(escolhida, type, meal).note : ops[0] ? applyAdjustments(ops[0], type, meal).note : undefined;
 const escolher = (o: DietOption) => {
  if (o.key === dd.pick[meal]) return;
  const foto = snapshotMeal(meal);
  choose(meal, o);
  // Trocar a opção de uma refeição já registrada muda o registro na hora: avisa e deixa desfazer.
  if (comida) showToast(`Opção trocada: ${nomeDe(o)}`, () => restoreMeal(meal, foto));
 };
 const comi = () => { if (!escolhida) return; const foto = snapshotMeal(meal); mark(meal, escolhida); showToast(`${NOME[meal]}: registrado`, () => restoreMeal(meal, foto)); window.location.hash = voltar; };
 const desmarcar = () => { const foto = snapshotMeal(meal); unmark(meal); showToast(`${NOME[meal]}: registro desfeito`, () => restoreMeal(meal, foto)); };
 const outraCoisa = (n: string, kcal: number | null) => { const foto = snapshotMeal(meal); update(d => comiOutraCoisa(d, meal, n, kcal)); showToast(`${NOME[meal]}: registrado`, () => restoreMeal(meal, foto)); window.location.hash = voltar; };
 const comiFora = () => { const foto = snapshotMeal(meal); update(d => comiOutraCoisa(d, meal, '', null)); showToast(`${NOME[meal]}: comi fora`, () => restoreMeal(meal, foto)); };
 const registroOutra = comida && dd.consumed?.[meal]?.key === 'outra' ? dd.consumed[meal] : null;
 // T5.3: a foto segue o prato em foco (o escolhido, ou o primeiro); sem foto que combine, o Frango da refeição.
 const prato = registroOutra ? null : escolhida ?? ops[0] ?? null;
 const foto = prato ? fotoDoPrato(prato.items) : null;

 return <div className="v2-pagina dv2">
  <div className="v2-tela com-rodape dv2-tela dv2-tela-ref">
   <div className="v2-topo">
    <BotaoVoltar href={voltar} label="Voltar para a Dieta" />
    <a className="dv2-pilula" href={hrefFor({ tab: 'dieta', meal, manage: true, day: diaQ, option: escolhida?.key })}>Gerenciar opções</a>
   </div>
   <div className="dv2-ref-cabeca">
    <div className="dv2-ref-titulos">
     <span className="dv2-mudo dv2-sub">{HORARIO[meal]}{esconder || !ops.length ? '' : ` · ${resumoDasOpcoes(ops).replace(/^\d+ opç(ão|ões) · /, '')}`}</span>
     <h1 className="v2-h1 v2-h1-34">{NOME[meal]}</h1>
    </div>
    <div className="dv2-foto">{foto && !semFoto ? <img src={`${import.meta.env.BASE_URL}img/meal/${foto}.jpg`} alt="" onError={() => setSemFoto(true)} /> : <Frango pose="refeicao" size={84} className="dv2-foto-frango" />}</div>
   </div>
   {nota ? <p className="dv2-aviso" role="note">{nota}</p> : null}
   {registroOutra ? <div className="dv2-aviso dv2-fora" role="status"><span>Registrado: {registroOutra.name}{esconder ? '' : ` · ${detalheDaOutra(registroOutra)}`}.</span><button type="button" aria-haspopup="dialog" onClick={() => setOutra(true)}>Dizer o que foi</button></div> : null}
   {ops.length === 0 ? <p className="dv2-aviso">Esta refeição não tem opções. Use "Comi fora" para registrar.</p> : <>
    {uma ? null : <span className="dv2-rotulo" id="dv2-escolha">Escolha uma opção</span>}
    <div className="dv2-opcoes" {...(uma ? {} : { role: 'radiogroup', 'aria-labelledby': 'dv2-escolha' })}>
     {ops.map(o => {
      const on = uma || o.key === dd.pick[meal];
      const macros = `${fmt(o.kcal)} kcal · ${fmt(o.p)} g proteína`;
      return <div key={o.key} className={`dv2-card dv2-op${on ? ' on' : ''}`}>
       {uma ? <h2 className="dv2-op-cabeca dv2-op-nome">{nomeDe(o)}</h2> : <button type="button" role="radio" aria-checked={on} className="dv2-op-cabeca" onClick={() => escolher(o)}>
        <span className="dv2-op-textos"><span className="dv2-op-nome">{nomeDe(o)}</span>{on || esconder ? null : <span className="dv2-mudo dv2-p num">{macros}</span>}</span>
        <span className="dv2-radio" aria-hidden="true" />
       </button>}
       {on ? <>
        {esconder ? null : <span className="dv2-mudo dv2-p num">{macros} · {fmt(o.c)} g carbo · {fmt(o.g)} g gordura</span>}
        {gerado ? <Itens meal={meal} op={o} nome={nomeDe(o)} hoje={hoje} /> : <ul className="dv2-itens" aria-label={`Itens de ${nomeDe(o)}`}>{o.items.map((t, j) => <li key={j} className="dv2-item"><span>{t}</span></li>)}</ul>}
       </> : null}
      </div>;
     })}
    </div>
    {!escolhida && !comida ? <p className="dv2-mudo dv2-p" id="dv2-ajuda">Escolha uma opção para registrar.</p> : null}
   </>}
   {gerado ? <>{hasAllergy(state) ? <p className="dv2-nota" role="note">{LABEL_NOTE}</p> : null}<p className="dv2-nota">{MENU_NOTE}</p></> : null}
  </div>
  <div className="v2-rodape dv2-rodape-ref">
   {comida ? <>
    <p className="dv2-comido"><IconeV2 nome="check" size={18} peso={3} />Registrado neste dia</p>
    <button type="button" className="dv2-btn-contorno" onClick={desmarcar}>Desmarcar</button>
   </> : <>
    <button type="button" className="dv2-btn-lima" aria-disabled={!escolhida} aria-describedby={escolhida ? undefined : 'dv2-ajuda'} onClick={comi}><IconeV2 nome="check" size={20} peso={3} />{uma ? 'Comi isso' : 'Comi esta opção'}</button>
    <button type="button" className="dv2-btn-contorno" onClick={comiFora}>Comi fora</button>
   </>}
  </div>
  {outra ? <OutraCoisa nome={NOME[meal]} inicial={registroOutra ? { nome: registroOutra.name === 'Comi fora' ? '' : registroOutra.name, kcal: registroOutra.kcal } : undefined} onRegistrar={outraCoisa} onClose={() => setOutra(false)} /> : null}
 </div>;
}

// ---------- Editar opção (html/r3/03) ----------
interface Campos { name: string; items: string; kcal: string; p: string; c: string; g: string }
type Erros = Partial<Record<keyof Campos, string>>;
const ROTULO: Record<keyof Campos, string> = { name: 'Nome', items: 'Itens, um por linha', kcal: 'Calorias (kcal)', p: 'Proteína (g)', c: 'Carboidrato (g)', g: 'Gordura (g)' };
const camposDe = (o: DietOption): Campos => ({ name: o.name, items: o.items.join('\n'), kcal: showDecimal(o.kcal), p: showDecimal(o.p), c: showDecimal(o.c), g: showDecimal(o.g) });

/** Mesmas regras da tela de hoje: nome, ao menos um item e os quatro números (vírgula ou ponto). */
export function validarOpcao(f: Campos): { erros: Erros; valor?: DietOptionFields } {
 const erros: Erros = {};
 const name = f.name.trim();
 const items = f.items.split('\n').map(x => x.trim()).filter(Boolean);
 if (!name) erros.name = 'Informe o nome da opção.';
 if (!items.length) erros.items = 'Informe pelo menos um item, um por linha.';
 const num = (k: 'kcal' | 'p' | 'c' | 'g', rotulo: string) => {
  const v = parseDecimal(f[k]);
  if (v === null) erros[k] = f[k].trim() ? `${rotulo}: use só números, com vírgula ou ponto.` : `Informe ${rotulo.toLowerCase()}.`;
  return v;
 };
 const kcal = num('kcal', 'As calorias'), p = num('p', 'A proteína'), c = num('c', 'O carboidrato'), g = num('g', 'A gordura');
 if (Object.keys(erros).length || kcal === null || p === null || c === null || g === null) return { erros };
 return { erros, valor: { name, items, kcal, p, c, g } };
}

export function EditarOpcao({ meal, dia, hoje, opcao }: { meal: MealKey; dia: DayIso; hoje: DayIso; opcao?: string }) {
 const { state, commit } = useData();
 const ops = state ? catalogOf(state)[meal] : [];
 const op = ops.find(o => o.key === opcao) ?? ops.find(o => o.key === readPick(state, dia, meal)) ?? ops[0];
 const [f, setF] = useState<Campos | null>(op ? camposDe(op) : null);
 const [erros, setErros] = useState<Erros>({});
 const [excluir, setExcluir] = useState(false);
 const diaQ = dia === hoje ? undefined : dia;
 const voltar = hrefFor({ tab: 'dieta', meal, day: diaQ });
 // Escape fecha a folha (volta para a refeição), menos quando a confirmação de excluir está aberta.
 useEffect(() => {
  if (excluir) return;
  const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); window.location.hash = voltar; } };
  document.addEventListener('keydown', tecla);
  return () => document.removeEventListener('keydown', tecla);
 }, [excluir, voltar]);
 if (!state) return null;
 const gravar = (lista: DietOption[]) => commit(s => { s.catalog.diet = { ...s.catalog.diet, [meal]: lista }; s.catalog.revision = (s.catalog.revision ?? 0) + 1; return s; });
 const fechar = () => { window.location.hash = voltar; };
 const campos = f ?? (op ? camposDe(op) : null);
 const salvar = (e: FormEvent) => {
  e.preventDefault();
  if (!op || !campos) return;
  const r = validarOpcao(campos);
  setErros(r.erros);
  if (!r.valor) { requestAnimationFrame(() => document.querySelector<HTMLElement>('.dv2-editar [aria-invalid=true]')?.focus()); return; }
  const editada = editDietOption(op, r.valor);
  if (editada === op) { fechar(); return; }
  const antes = ops;
  void gravar(ops.map(o => (o.key === op.key ? editada : o)));
  showToast('Opção salva', () => void gravar(antes));
  fechar();
 };
 const duplicar = () => {
  if (!op) return;
  const i = ops.findIndex(o => o.key === op.key), antes = ops;
  const copia = { ...op, key: nextKey(ops), name: `${op.name} (cópia)`, items: [...op.items] };
  void gravar([...ops.slice(0, i + 1), copia, ...ops.slice(i + 1)]);
  showToast('Opção duplicada', () => void gravar(antes));
 };
 const remover = () => {
  if (!op) return;
  const antes = ops;
  void gravar(ops.filter(o => o.key !== op.key));
  showToast('Opção excluída', () => void gravar(antes));
  fechar();
 };
 const nk = campos ? parseDecimal(campos.kcal) : null, np = campos ? parseDecimal(campos.p) : null, nc = campos ? parseDecimal(campos.c) : null, ng = campos ? parseDecimal(campos.g) : null;
 const soma = nk !== null && np !== null && nc !== null && ng !== null ? Math.round(np * 4 + nc * 4 + ng * 9) : null;
 const diferente = soma !== null && nk !== null && nk > 0 && Math.abs(soma - nk) / nk > 0.1 ? soma : null;
 const set = (k: keyof Campos) => (e: { target: { value: string } }) => setF(prev => ({ ...(prev ?? campos!), [k]: e.target.value }));
 const props = (k: keyof Campos) => ({ id: `dv2-e-${k}`, value: campos?.[k] ?? '', onChange: set(k), 'aria-invalid': erros[k] ? true : undefined, 'aria-describedby': erros[k] ? `dv2-e-${k}-erro` : undefined });
 const erro = (k: keyof Campos) => (erros[k] ? <span className="dv2-erro" id={`dv2-e-${k}-erro`}>{erros[k]}</span> : null);
 const gerada = Boolean(op && Array.isArray((op as OpcaoGerada).foods));

 return <div className="dv2-fundo">
  <a className="dv2-fundo-fechar" href={voltar} aria-label="Fechar" tabIndex={-1} />
  <div className="dv2-folha dv2-editar" role="dialog" aria-modal="true" aria-labelledby="dv2-e-titulo">
   <span className="dv2-alca" aria-hidden="true" />
   <div className="dv2-folha-topo"><h1 id="dv2-e-titulo" className="dv2-folha-h">Editar opção</h1><a className="dv2-fechar" href={voltar}>Fechar</a></div>
   {!op || !campos ? <p className="dv2-aviso">Esta refeição não tem opções para editar.</p> : <form className="dv2-form" onSubmit={salvar} noValidate>
    <label className="dv2-campo" htmlFor="dv2-e-name">{ROTULO.name}</label><input type="text" maxLength={120} autoComplete="off" {...props('name')} />{erro('name')}
    <label className="dv2-campo" htmlFor="dv2-e-items">{ROTULO.items}</label><textarea rows={4} {...props('items')} />{erro('items')}
    <div className="dv2-grade">
     {(['kcal', 'p', 'c', 'g'] as const).map(k => <div key={k} className="dv2-campo-num"><label className="dv2-campo" htmlFor={`dv2-e-${k}`}>{ROTULO[k]}</label><input type="text" inputMode="decimal" {...props(k)} />{erro(k)}</div>)}
    </div>
    {diferente !== null ? <p className="dv2-aviso" role="note">Os macros somam cerca de {diferente} kcal, diferente das calorias informadas. Você pode salvar assim.</p> : null}
    {gerada || op.edited ? <p className="dv2-aviso">Opção editada por você: se usar Trocar em um alimento, o app pergunta antes de refazer a lista.</p> : null}
    <div className="dv2-cresce" />
    <button type="submit" className="v2-btn">Salvar</button>
    <div className="dv2-grade">
     <button type="button" className="dv2-btn-contorno dv2-btn-44" onClick={duplicar} disabled={ops.length >= 26}>Duplicar</button>
     <button type="button" className="dv2-btn-perigo" aria-haspopup="dialog" disabled={ops.length <= 1} aria-describedby={ops.length <= 1 ? 'dv2-e-uma' : undefined} onClick={() => setExcluir(true)}>Excluir</button>
    </div>
    {ops.length <= 1 ? <p className="dv2-mudo dv2-p" id="dv2-e-uma">Mantenha ao menos uma opção: com uma só, Excluir fica desligado.</p> : null}
   </form>}
  </div>
  {excluir && op ? <Confirmar titulo={`Excluir ${op.name}?`} texto={`A opção sai do cardápio de ${NOME[meal].toLowerCase()}. Os dias que você já registrou continuam como estão. Você poderá desfazer por 5 segundos.`} confirmar="Excluir opção" onConfirmar={remover} onClose={() => setExcluir(false)} /> : null}
 </div>;
}

function readPick(state: ReturnType<typeof useData>['state'], dia: DayIso, meal: MealKey): string | undefined {
 const d = state?.history.days[dia]?.diet as { pick?: Partial<Record<MealKey, string>> } | undefined;
 return d?.pick?.[meal];
}
