import { useState } from 'react';
import { useData } from '../../../app/DataProvider';
import { hrefFor } from '../../../app/router';
import type { AnyDayType } from '../../../domain/dayActivity';
import { ANY_DAY_TYPE_LABEL, LIMITS, effectiveDietTargets, isExampleTarget, validateDietTargets, type DietTargetDays } from '../../../domain/dietTargets';
import { PASSO, TIPOS_DO_GRUPO, metaDoGrupo, mudarAgua, mudarGordura, mudarNoGrupo, mudarProteina, outrosTiposDoGrupo, type GrupoMeta } from '../../../domain/dietaV2';
import { buildDietTargetsFromAnswers, type OnboardingAnswers } from '../../../domain/onboarding';
import { localDayOf } from '../../../domain/planStart';
import { proteinTargetG } from '../../../domain/profile';
import { BotaoVoltar, Segmentado } from '../../../ui/v2/v2';
import { dayTypeFor, fmt } from '../../dieta/dietData';
import { useMetasActions } from '../../dieta/metasActions';
import { litrosTexto } from './comum';

// Metas de dieta (html/r3/04): "Dia de treino | Dia de descanso" e "−  valor  +". As regras, os limites, as versões
// por data e os avisos são os de hoje (src/domain/dietTargets.ts). Calorias e carboidrato mudam todos os tipos de
// dia do grupo pelo mesmo passo; proteína, gordura e água valem para todos os dias, como hoje.
const SAUDE_CURTO = 'Estas metas são estimativas e valores de exemplo. O app não substitui nutricionista ou médico. Antes de mudar muito a sua alimentação, converse com um profissional.';
const SAUDE = 'Estas metas são estimativas e valores de exemplo. O app não substitui nutricionista ou médico. Procure um profissional antes de mudar muito a sua alimentação, e também se você tem alguma condição de saúde, usa medicamentos, está grávida ou amamentando, tem menos de 18 anos ou já teve transtorno alimentar. Dor persistente, tontura ou outros sintomas também pedem avaliação profissional.';
const GRUPOS = [{ id: 'treino', label: 'Dia de treino' }, { id: 'descanso', label: 'Dia de descanso' }] as const;

interface Form { days: DietTargetDays; proteinG: number | null; fatG: number; waterL: number }

function Controle({ nome, valor, onMenos, onMais, podeMenos, podeMais }: { nome: string; valor: string; onMenos: () => void; onMais: () => void; podeMenos: boolean; podeMais: boolean }) {
 return <span className="dv2-ctr">
  <button type="button" aria-label={`Diminuir ${nome}`} disabled={!podeMenos} onClick={onMenos}>−</button>
  <span className="dv2-ctr-v num" aria-live="polite">{valor}</span>
  <button type="button" aria-label={`Aumentar ${nome}`} disabled={!podeMais} onClick={onMais}>+</button>
 </span>;
}

export function MetasV2() {
 const { state, busy } = useData();
 const actions = useMetasActions();
 const hoje = localDayOf(Date.now());
 const [grupo, setGrupo] = useState<GrupoMeta>('treino');
 const [form, setForm] = useState<Form | null>(() => {
  if (!state) return null;
  const t = effectiveDietTargets(state.settings, hoje);
  return { days: structuredClone(t.days), proteinG: t.proteinG, fatG: t.fatG, waterL: t.waterL };
 });
 const [salvando, setSalvando] = useState(false);
 const [falhou, setFalhou] = useState(false);
 const [saude, setSaude] = useState(false);
 if (!state || !form) return null;
 const voltar = hrefFor({ tab: 'dieta' });
 const settings = state.settings;
 if (settings.onboarding?.hideDietNumbers === true) return <div className="v2-pagina dv2"><div className="v2-tela dv2-tela">
  <div className="v2-topo"><BotaoVoltar href={voltar} label="Voltar para a Dieta" /><span className="v2-topo-titulo">Metas de dieta</span><span className="v2-topo-espaco" /></div>
  <h1 className="visually-hidden">Metas de dieta</h1>
  <p className="dv2-aviso">Por escolha do seu plano, a Dieta mostra só as refeições e as marcações, sem números de metas.</p>
 </div></div>;

 const tipoHoje = dayTypeFor(state, hoje);
 const usados = [...new Set(Array.from({ length: 7 }, (_, i) => dayTypeFor(state, addDaysIso(hoje, i))))] as AnyDayType[];
 const linha = metaDoGrupo(form.days, grupo, tipoHoje);
 const mostrado: AnyDayType = grupo === 'descanso' ? 'descanso' : (['academia', 'perna', 'jiujitsu', 'volei', 'esporte'] as AnyDayType[]).includes(tipoHoje) ? tipoHoje : 'academia';
 const outros = outrosTiposDoGrupo(form.days, grupo, mostrado, usados);
 const protAuto = proteinTargetG(settings.profile?.weightKg);
 const prot = form.proteinG ?? protAuto;
 const exemplo = isExampleTarget(settings), semMetas = settings.onboarding?.dietTargetsDisabled === true;
 // "Calculado pelo assistente": as metas que as respostas guardadas do primeiro acesso dão para este tipo de dia.
 let assistente: number | null = null;
 try {
  const a = settings.onboarding?.answers as OnboardingAnswers | undefined;
  const r = a ? buildDietTargetsFromAnswers(a) : null;
  if (r?.kind === 'targets') assistente = metaDoGrupo(r.targets.days as DietTargetDays, grupo, mostrado).kcal;
 } catch { assistente = null; }

 const muda = (fn: (f: Form) => Form) => { setForm(f => (f ? fn(f) : f)); setFalhou(false); };
 const pct = (kcal: number) => (linha.kcal > 0 ? Math.round((kcal / linha.kcal) * 100) : 0);
 const resultado = validateDietTargets({ days: form.days, proteinG: form.proteinG === null ? 'auto' : String(form.proteinG), fatG: String(form.fatG), waterL: String(form.waterL) }, { weightKg: settings.profile?.weightKg });
 // Avisos do grupo aberto (os de cada tipo de dia, sem repetir); a soma dos macros só do tipo mostrado.
 const avisos = resultado.ok ? resultado.warnings
  .filter(w => !w.day || (w.code === 'macros-incoerentes' ? w.day === mostrado : TIPOS_DO_GRUPO[grupo].includes(w.day)))
  .filter((w, i, todos) => todos.findIndex(x => x.message === w.message) === i) : [];
 const salvar = async () => {
  if (!resultado.ok) { setFalhou(true); return; }
  setSalvando(true);
  const ok = await actions.save(resultado.value);
  setSalvando(false);
  if (ok) window.location.hash = voltar; else setFalhou(true);
 };
 const macro = (cor: string, nome: string, g: number, kcal: number, ctrl: { menos: () => void; mais: () => void; min: number; max: number }) => <div className="dv2-meta-linha">
  <span className={`dv2-bola cor-${cor}`} aria-hidden="true" />
  <span className="dv2-meta-textos"><span className="dv2-meta-nome">{nome}</span><span className="dv2-mudo dv2-p num">{fmt(kcal)} kcal · {pct(kcal)}%</span></span>
  <Controle nome={nome} valor={`${fmt(g)} g`} onMenos={ctrl.menos} onMais={ctrl.mais} podeMenos={g > ctrl.min} podeMais={g < ctrl.max} />
 </div>;

 return <div className="v2-pagina dv2">
  <div className="v2-tela com-rodape dv2-tela dv2-tela-metas">
   <div className="v2-topo"><BotaoVoltar href={voltar} label="Voltar para a Dieta" /><span className="v2-topo-titulo" aria-hidden="true">Metas de dieta</span><span className="v2-topo-espaco" /></div>
   <h1 className="visually-hidden">Metas de dieta</h1>
   {semMetas ? <p className="dv2-aviso">Pelas respostas do seu plano, o app não calcula metas para você. Estes são valores de exemplo; procure um nutricionista para definir as suas.</p>
    : exemplo ? <p className="dv2-aviso">Estes são valores de exemplo do plano. Ajuste para o seu caso: ao salvar, eles passam a ser as suas metas.</p> : null}
   <Segmentado rotulo="Tipo de dia" opcoes={GRUPOS} valor={grupo} onChange={setGrupo} cheio />
   <section className="dv2-card dv2-kcal" aria-label="Calorias por dia">
    <span className="dv2-mudo dv2-kcal-r">Calorias por dia</span>
    <div className="dv2-kcal-linha">
     <button type="button" className="dv2-kcal-btn" aria-label="Diminuir calorias" disabled={linha.kcal <= LIMITS.kcal.min} onClick={() => muda(f => ({ ...f, days: mudarNoGrupo(f.days, grupo, 'kcal', -1) }))}>−</button>
     <span className="dv2-kcal-v num" aria-live="polite">{fmt(linha.kcal)}</span>
     <button type="button" className="dv2-kcal-btn" aria-label="Aumentar calorias" disabled={linha.kcal >= LIMITS.kcal.max} onClick={() => muda(f => ({ ...f, days: mudarNoGrupo(f.days, grupo, 'kcal', 1) }))}>+</button>
    </div>
    {assistente !== null ? <span className="dv2-mudo dv2-p">Calculado pelo assistente: {fmt(assistente)} kcal</span> : null}
    {outros.length ? <span className="dv2-mudo dv2-p">Também muda: {outros.map(o => `${ANY_DAY_TYPE_LABEL[o.tipo].toLowerCase()} ${fmt(o.kcal)}`).join(', ')} kcal</span> : null}
   </section>
   <section className="dv2-card dv2-metas-lista" aria-label="Macros e água">
    {macro('brand', 'Proteína', prot, prot * 4, { menos: () => muda(f => ({ ...f, proteinG: mudarProteina(f.proteinG ?? protAuto, -1) })), mais: () => muda(f => ({ ...f, proteinG: mudarProteina(f.proteinG ?? protAuto, 1) })), min: LIMITS.protein.min, max: LIMITS.protein.max })}
    {macro('lime', 'Carboidrato', linha.carbs, linha.carbs * 4, { menos: () => muda(f => ({ ...f, days: mudarNoGrupo(f.days, grupo, 'carbs', -1) })), mais: () => muda(f => ({ ...f, days: mudarNoGrupo(f.days, grupo, 'carbs', 1) })), min: LIMITS.carbs.min, max: LIMITS.carbs.max })}
    {macro('pink', 'Gordura', form.fatG, form.fatG * 9, { menos: () => muda(f => ({ ...f, fatG: mudarGordura(f.fatG, -1) })), mais: () => muda(f => ({ ...f, fatG: mudarGordura(f.fatG, 1) })), min: LIMITS.fat.min, max: LIMITS.fat.max })}
    <div className="dv2-meta-linha">
     <span className="dv2-bola cor-sky" aria-hidden="true" />
     <span className="dv2-meta-textos"><span className="dv2-meta-nome">Água</span><span className="dv2-mudo dv2-p">todos os dias</span></span>
     <Controle nome="Água" valor={`${litrosTexto(form.waterL)} L`} onMenos={() => muda(f => ({ ...f, waterL: mudarAgua(f.waterL, -1) }))} onMais={() => muda(f => ({ ...f, waterL: mudarAgua(f.waterL, 1) }))} podeMenos={form.waterL > LIMITS.water.min} podeMais={form.waterL < LIMITS.water.max} />
    </div>
   </section>
   {avisos.length ? <div className="dv2-avisos">{avisos.map(w => <p key={`${w.code}-${w.day ?? ''}`} className="dv2-aviso">{w.message}</p>)}</div> : null}
   <p className="dv2-centro dv2-mudo">As mudanças valem a partir de hoje. Os dias anteriores não mudam.</p>
   <section className="dv2-saude" aria-label="Aviso de saúde">
    <p>{SAUDE_CURTO}</p>
    <button type="button" className="dv2-link" aria-expanded={saude} aria-controls="dv2-saude-completo" onClick={() => setSaude(v => !v)}>{saude ? 'Mostrar menos' : 'Saiba mais'}</button>
    <p id="dv2-saude-completo" hidden={!saude}>{SAUDE}</p>
   </section>
   <span className="visually-hidden">Passos: calorias de {PASSO.kcal} em {PASSO.kcal}, gramas de {PASSO.protein} em {PASSO.protein}, água de 0,5 em 0,5 L.</span>
  </div>
  <div className="v2-rodape">
   {falhou ? <p className="dv2-erro" role="alert">Não foi possível salvar as metas. Tente de novo.</p> : null}
   <button type="button" className="v2-btn" disabled={salvando || busy} onClick={() => void salvar()}>Salvar metas</button>
  </div>
 </div>;
}

function addDaysIso(d: string, n: number): string {
 const [y, m, day] = d.split('-').map(Number);
 const x = new Date(Date.UTC(y, m - 1, day + n));
 return x.toISOString().slice(0, 10);
}
