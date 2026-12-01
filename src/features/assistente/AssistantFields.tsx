import type { ReactNode } from 'react';
import type { Duration, Experience, Goal, Lifestyle, SafetyAnswer, Sex } from '../../domain/onboarding';

const SAFETY: [SafetyAnswer, string][] = [['menor18', 'Tenho menos de 18 anos'], ['gestacao', 'Estou grávida'], ['amamentacao', 'Estou amamentando'], ['condicao', 'Tenho uma condição de saúde (coração, pressão alta, diabetes, rins, lesão ou cirurgia recente, ou outra em acompanhamento)'], ['transtorno', 'Tenho ou já tive transtorno alimentar'], ['nenhum', 'Nenhuma dessas']];
export const GOALS: [Goal, string][] = [['perder', 'Perder gordura'], ['massa', 'Ganhar massa muscular'], ['recomp', 'Perder gordura e ganhar massa'], ['saude', 'Saúde e condicionamento']];
export const EXPS: [Experience, string][] = [['nunca', 'Nunca treinei'], ['iniciante', 'Pouco (menos de 1 ano, ou parado há mais de 6 meses)'], ['intermediario', 'Treino há 1 ano ou mais']];
export const DURS: [Duration, string][] = [['curto', '30 a 45 min'], ['medio', '45 a 60 min'], ['longo', '60 a 90 min']];
const SEXES: [Sex, string][] = [['m', 'Masculino'], ['f', 'Feminino'], ['nao_informar', 'Prefiro não informar']];
const LIFE: [Lifestyle, string][] = [['pouco', 'Sentado a maior parte do tempo'], ['moderado', 'Em pé ou andando parte do dia'], ['muito', 'Trabalho físico']];

export interface Body { sex?: Sex; lifestyle?: Lifestyle; age: string; heightCm: string; weightKg: string }
export function Choice({ type = 'radio', name, checked, onChange, children }: { type?: 'radio' | 'checkbox'; name: string; checked: boolean; onChange: () => void; children: ReactNode }) {
 return <label className="source-choice as-opt"><input type={type} name={name} checked={checked} onChange={onChange} /><span>{children}</span></label>;
}

export function toggleSafetyAnswer(selected: SafetyAnswer[], option: SafetyAnswer): SafetyAnswer[] {
 const has = selected.includes(option);
 if (option === 'nenhum') return has ? [] : ['nenhum'];
 return has ? selected.filter(value => value !== option) : [...selected.filter(value => value !== 'nenhum'), option];
}

export function SafetyFields({ selected, onToggle }: { selected: SafetyAnswer[]; onToggle: (option: SafetyAnswer) => void }) {
 return <fieldset aria-labelledby="as-h">{SAFETY.map(([key, label]) => <Choice key={key} type="checkbox" name="seguranca" checked={selected.includes(key)} onChange={() => onToggle(key)}>{label}</Choice>)}</fieldset>;
}

export function BodyFields({ body: b, onChange: setBody, errors, tried }: { body: Body; onChange: (patch: Partial<Body>) => void; errors: Record<string, string>; tried: boolean }) {
 const num = (k: 'age' | 'heightCm' | 'weightKg', label: string, mode: 'numeric' | 'decimal') => {
  const err = tried ? errors[`body.${k}`] : undefined;
  return <div className="as-field as-num"><label htmlFor={`as-${k}`}>{label}</label>
   <input id={`as-${k}`} type="text" inputMode={mode} autoComplete="off" value={b[k]} aria-invalid={err ? true : undefined} aria-describedby={err ? `as-${k}-erro` : undefined} onChange={e => setBody({ [k]: e.target.value })} />
   {err ? <p className="in-error" id={`as-${k}-erro`}>{err}</p> : null}</div>;
 };
 return <>
  <fieldset><legend>Sexo (só para a conta das calorias; não é guardado)</legend>{SEXES.map(([k, t]) => <Choice key={k} name="sexo" checked={b.sex === k} onChange={() => setBody({ sex: k })}>{t}</Choice>)}</fieldset>
  <div className="as-nums">{num('age', 'Idade', 'numeric')}{num('heightCm', 'Altura (cm)', 'numeric')}{num('weightKg', 'Peso (kg)', 'decimal')}</div>
  <fieldset><legend>Como é seu dia fora do treino?</legend>{LIFE.map(([k, t]) => <Choice key={k} name="rotina" checked={(b.lifestyle ?? 'pouco') === k} onChange={() => setBody({ lifestyle: k })}>{t}</Choice>)}</fieldset>
 </>;
}
