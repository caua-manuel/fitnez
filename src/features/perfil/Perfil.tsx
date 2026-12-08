import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import type { ImportPreview } from '../../application/repository';
import { useData } from '../../app/DataProvider';
import { hrefFor } from '../../app/router';
import { formatInstant } from '../../ui/components';
import { ExitDemoSheet, isDemo } from '../../app/demo';
import type { Payload } from '../../application/repository';
import { showToast } from '../../ui/UndoToast';
import { IconeV2 } from '../../ui/v2/v2';
import { phaseOf, rirSequence, weekLabel } from '../../domain/calendar';

import { planConsistency } from '../../domain/evolution';
import { validateProfile } from '../../domain/profile';
import { isExampleTarget, resolveDietTargets } from '../../domain/dietTargets';
import { diaLocal, refeicoesRegistradas, treinosConcluidos } from './metricas';
import { DataInicioSheet } from './DataInicioSheet';
import { ConfirmSheet } from '../../ui/Sheet';
import { canUndoOnboarding } from '../../application/onboardingUndo';
import { undoAssistantPlan } from '../assistente/undo';
import { InstalarApp } from './InstalarApp';
import { exportacao } from './exportar';
import { CountUp } from '../../ui/motion';
import './perfil.css';

const persistenceLabels = { granted:'Concedido', denied:'Não concedido pelo navegador', unavailable:'Não disponível neste navegador', error:'Não foi possível consultar', 'not-requested':'Ainda não concedido' };
const NO_FILE = 'Nenhum arquivo selecionado';
const NUMBER = new Intl.NumberFormat('pt-BR');

const SETA = <span className="pv2-seta" aria-hidden="true"><IconeV2 nome="direita" size={18} /></span>;
/** Linha do Perfil v2: título, linha de baixo (e mais o que vier) e a seta. */
function Linha({ titulo, sub, extra, seta = true }: { titulo: string; sub?: string; extra?: ReactNode; seta?: boolean }) {
 return <><span className="pv2-txt"><span className="pv2-titulo">{titulo}</span>{sub ? <span className="pv2-sub">{sub}</span> : null}{extra}</span>{seta ? SETA : null}</>;
}

/** Linha que abre e fecha um bloco dentro do mesmo cartão (Dados neste aparelho, Backup e restauração). */
function Disclosure({ id, title, subtitle, open, onToggle, children }: { id: string; title: string; subtitle: string; open: boolean; onToggle: () => void; children: ReactNode }) {
 return <>
  <button type="button" className="pv2-linha" aria-expanded={open} aria-controls={`${id}-corpo`} id={`${id}-cabeca`} onClick={onToggle}>
   <span className="pv2-txt"><span className="pv2-titulo">{title}</span><span className="pv2-sub">{subtitle}</span></span>
   <span className={open ? 'pv2-seta pm-girar' : 'pv2-seta'} aria-hidden="true"><IconeV2 nome="direita" size={18} /></span>
  </button>
  {open ? <div className="pm-corpo" id={`${id}-corpo`} role="region" aria-labelledby={`${id}-cabeca`}>{children}</div> : null}
 </>;
}

/** Aviso curto sob as metas numéricas: os valores do plano são exemplos, não uma prescrição. */
const META_EXEMPLO = 'Metas de exemplo, para ajustar ao seu perfil.';

/**
 * Seção "Mais" do Perfil v2 (T5): o que o Perfil antigo tinha e o desenho html/r4/04 não mostra (editar perfil, objetivo,
 * dados físicos, metas da dieta, data de início, voltar ao plano anterior, dados neste aparelho e instalar, restaurar
 * backup, demonstração). Tema, lembretes, plano, backup, planilhas e apagar dados foram para PerfilV2.
 */
export function PerfilMais({ now = Date.now, offlineStatus = '' }: { now?: () => number; offlineStatus?: string }) {
 const { repository, state, initialization, protection, busy, run, requestPersistence, commit } = useData();
 const [preview, setPreview] = useState<ImportPreview | null>(null);
 const [source, setSource] = useState('');
 const [filename, setFilename] = useState(NO_FILE);
 const [editing, setEditing] = useState<null | 'name' | 'goal' | 'body'>(null);
 const [nameDraft, setNameDraft] = useState('');
 const [goalDraft, setGoalDraft] = useState('');
 const [ageDraft, setAgeDraft] = useState('');
 const [weightDraft, setWeightDraft] = useState('');
 const [heightDraft, setHeightDraft] = useState('');
 const [errors, setErrors] = useState<Record<string, string>>({});
 const [dataOpen, setDataOpen] = useState(false);
 const [startOpen, setStartOpen] = useState(false);
 const [undoOpen, setUndoOpen] = useState(false);
 const [backupOpen, setBackupOpen] = useState(false);
 const [exitOpen, setExitOpen] = useState(false);
 const [shareUndoOpen, setShareUndoOpen] = useState(false);
 const [importError, setImportError] = useState('');
 const importErrorRef = useRef<HTMLDivElement>(null);
 const previewHeading = useRef<HTMLHeadingElement>(null);
 const fileInput = useRef<HTMLInputElement>(null);
 const nameInput = useRef<HTMLInputElement>(null);
 const goalInput = useRef<HTMLInputElement>(null);
 const ageInput = useRef<HTMLInputElement>(null);
 const conflict = initialization?.status === 'migration-conflict';
 useEffect(() => { if (preview) previewHeading.current?.focus(); }, [preview]);
 useEffect(() => { if (importError) { importErrorRef.current?.scrollIntoView({ block: 'center' }); importErrorRef.current?.focus({ preventScroll: true }); } }, [importError]);
 useEffect(() => { if (editing === 'name') nameInput.current?.focus(); if (editing === 'goal') goalInput.current?.focus(); if (editing === 'body') ageInput.current?.focus(); }, [editing]);
 useEffect(() => { if (conflict) setBackupOpen(true); }, [conflict]);
 if (!state) return null;
 const locked = busy || conflict;
 const demo = isDemo();
 // Mesmo critério de canUndoPlanShare (src/application/planShare.ts), sem trazer o módulo para a carga inicial.
 const shareUndoKey = state.settings.planImport?.undoKey;
 const canUndoShare = typeof shareUndoKey === 'string' && (state.recovery[shareUndoKey] as Payload | undefined)?.kind === 'plan-import-undo';
 const undoShare = () => run(async () => { const { undoPlanShare } = await import('../../application/planShare'); return undoPlanShare(repository, { expectedRevision: (await repository.read()).revision }); }, 'Plano anterior restaurado.');
 const profile = state.settings.profile;
 const name = (profile?.name ?? '').trim();
 const goal = (profile?.goal ?? '').trim();
 const today = diaLocal(now());
 const phase = phaseOf(state.settings.start, today, rirSequence(state.catalog.plan));
 const days = state.history.days;
 const feitos = treinosConcluidos(days);
 const refeicoes = refeicoesRegistradas(days);
 // Mesma fonte da Evolução (src/domain/evolution.ts): previsto = atividades da rotina até hoje; hoje só conta se já feito.
 const consist = planConsistency(days, state.settings.sched, state.settings.start, today);
 // Sem nenhum registro concluído mostra '—' (como Treinos e Refeições), em vez de 0%.
 const taxa = consist.pct !== null && (consist.done > 0 || feitos > 0 || refeicoes > 0) ? consist.pct : null;
 const hasWeight = typeof profile?.weightKg === 'number';
 const bodyParts = [profile?.age !== undefined ? `${profile.age} anos` : '', hasWeight ? `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(profile!.weightKg!)} kg` : '', profile?.heightCm !== undefined ? `${profile.heightCm} cm` : ''].filter(Boolean);
 const lastMeasure = (() => {
  let best: { date: string; kg: number } | null = null;
  for (const [date, m] of Object.entries(state.history.measurements ?? {})) {
   const raw = String((m as { p?: unknown } | null)?.p ?? '').trim().replace(',', '.');
   const kg = Number(raw);
   if (!raw || !Number.isFinite(kg) || kg < 30 || kg > 300) continue;
   if (!best || date > best.date) best = { date, kg };
  }
  return best;
 })();
 const kgFmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
 const useMeasured = async () => {
  if (!lastMeasure) return;
  const previous = profile?.weightKg;
  const kg = lastMeasure.kg;
  const ok = await commit(s => { s.settings.profile = { ...(s.settings.profile ?? { name: '', goal: '' }), weightKg: kg }; return s; });
  if (ok) showToast(`Peso do perfil: ${kgFmt.format(kg)} kg`, () => void commit(s => {
   const p = { ...(s.settings.profile ?? { name: '', goal: '' }) };
   if (previous === undefined) delete p.weightKg; else p.weightKg = previous;
   s.settings.profile = p; return s;
  }));
 };
 const { exportBackup } = exportacao({ repository, run, state, today });
 const metas = resolveDietTargets(state.settings, today);
 const exampleTargets = isExampleTarget(state.settings);
 // Sem metas salvas o texto é o de sempre: só aparece com peso. Manual aparece sempre.
 const proteinText = !metas.proteinAuto ? `Meta de proteína: ${NUMBER.format(metas.protein)} g por dia (definida por você)`
  : hasWeight ? `Meta de proteína: ${NUMBER.format(metas.protein)} g por dia, 2,4 g por kg` : '';
 const pct = phase.kind === 'week' ? Math.round(phase.progress * 100) : phase.kind === 'done' ? 100 : 0;
 const planText = phase.kind === 'week' ? weekLabel(phase.week) : phase.kind === 'done' ? 'Plano concluído' : `Começa em ${phase.daysUntil} ${phase.daysUntil === 1 ? 'dia' : 'dias'}`;

 function openEditor(target: 'name' | 'goal' | 'body') {
  setNameDraft(name); setGoalDraft(goal); setErrors({});
  setAgeDraft(profile?.age !== undefined ? String(profile.age) : '');
  setWeightDraft(profile?.weightKg !== undefined ? String(profile.weightKg).replace('.', ',') : '');
  setHeightDraft(profile?.heightCm !== undefined ? String(profile.heightCm) : '');
  setEditing(target);
 }
 async function saveProfile(event: FormEvent) {
  event.preventDefault();
  const result = validateProfile({ name: nameDraft, goal: goalDraft, age: ageDraft, weightKg: weightDraft, heightCm: heightDraft });
  if (!result.ok) { setErrors(result.errors); window.setTimeout(() => (document.querySelector('.perfil-edit [aria-invalid="true"]') as HTMLElement | null)?.focus(), 0); return; }
  setErrors({});
  const value = result.value;
  const ok = await commit(s => {
   const next: NonNullable<typeof s.settings.profile> = { name: value.name, goal: value.goal };
   if (value.age !== undefined) next.age = value.age;
   if (value.weightKg !== undefined) next.weightKg = value.weightKg;
   if (value.heightCm !== undefined) next.heightCm = value.heightCm;
   s.settings.profile = next; return s;
  });
  if (ok) { setEditing(null); showToast('Perfil salvo'); }
 }
 async function selectFile(event: ChangeEvent<HTMLInputElement>) {
  const file = event.target.files?.[0]; setPreview(null); setImportError(''); setFilename(file?.name ?? NO_FILE); if (!file) return;
  // O erro de arquivo inválido aparece junto ao campo (não no aviso global do topo da página).
  const prepared = await run(async () => {
   if (file.size > 10 * 1024 * 1024) { setImportError('Este arquivo tem mais de 10 MB. Escolha um backup menor. Seus dados atuais continuam intactos.'); return undefined; }
   try { return await repository.prepareImport(await file.text()); }
   catch { setImportError('Este arquivo não é um backup do Fitnez ou está corrompido. Seus dados atuais continuam intactos.'); return undefined; }
  });
  if (prepared) setPreview(prepared);
 }
 function clearFile(focus: boolean) { setPreview(null); setImportError(''); setFilename(NO_FILE); if (fileInput.current) { fileInput.current.value = ''; if (focus) fileInput.current.focus(); } }

 // T5.1 (resposta 1 do dono): a seção "Mais" fica, no visual do Perfil novo: grupo com título, cartões e linhas
 // (título e linha de baixo, seta à direita), sem os ícones em quadrado nem a tipografia das telas antigas.
 return <section className="pv2-grupo pm" id="perfil-mais" aria-labelledby="perfil-mais-t">
  <h2 id="perfil-mais-t" className="pv2-grupo-t">Mais</h2>
  {demo ? <div className="pv2-card pv2-lista"><button type="button" className="pv2-linha" aria-haspopup="dialog" onClick={() => setExitOpen(true)}>
   <Linha titulo="Sair da demonstração" sub="Volta ao app com seus dados; os de exemplo somem." />
  </button></div> : null}
  {exitOpen ? <ExitDemoSheet repository={repository} onCancel={() => setExitOpen(false)} /> : null}
  {conflict ? <section className="pv2-card pm-bloco" aria-labelledby="pm-origem-t"><h3 id="pm-origem-t">Escolher origem dos dados</h3><p>Encontramos duas fontes diferentes do protótipo. Escolha qual histórico será usado. As duas fontes originais serão preservadas para recuperação.</p><fieldset disabled={busy}><legend>Histórico a usar</legend>{initialization.sources.map(s => <label className="source-choice" key={s.id}><input type="radio" name="migration-source" value={s.id} checked={source === s.id} onChange={() => setSource(s.id)} /><span><strong>Protótipo (versão {s.version})</strong><small>{s.days} dias · {s.measurements} datas com medidas</small></span></label>)}</fieldset><button type="button" className="v2-btn" disabled={busy || !source} onClick={() => void run(() => repository.selectMigration({ sourceId: source, expectedRevision: state.revision }), 'Origem escolhida. Seus dados foram migrados e os originais preservados.')}>Confirmar origem escolhida</button><p className="pm-mudo">Tema, importação e confirmação de backup ficam bloqueados até essa escolha.</p></section> : null}

  {editing ? <form className="pv2-card pm-bloco perfil-edit" noValidate aria-labelledby="perfil-edit-titulo" onSubmit={e => void saveProfile(e)}>
   <h3 id="perfil-edit-titulo">Editar perfil</h3>
   <label htmlFor="perfil-nome">Seu nome</label>
   <input id="perfil-nome" ref={nameInput} type="text" maxLength={60} autoComplete="given-name" placeholder="Seu nome" value={nameDraft} aria-invalid={errors.name ? true : undefined} aria-describedby={errors.name ? 'perfil-nome-erro' : undefined} onChange={e => setNameDraft(e.target.value)} />
   {errors.name ? <p id="perfil-nome-erro" className="pm-erro">{errors.name}</p> : null}
   <label htmlFor="perfil-objetivo">Seu objetivo</label>
   <input id="perfil-objetivo" ref={goalInput} type="text" maxLength={140} placeholder="Defina seu objetivo" value={goalDraft} aria-invalid={errors.goal ? true : undefined} aria-describedby={errors.goal ? 'perfil-objetivo-erro' : undefined} onChange={e => setGoalDraft(e.target.value)} />
   {errors.goal ? <p id="perfil-objetivo-erro" className="pm-erro">{errors.goal}</p> : null}
   <div className="pm-fisico">
    <div><label htmlFor="perfil-idade">Idade (anos)</label>
     <input id="perfil-idade" ref={ageInput} type="text" inputMode="numeric" autoComplete="off" value={ageDraft} aria-invalid={errors.age ? true : undefined} aria-describedby={errors.age ? 'perfil-idade-erro' : undefined} onChange={e => setAgeDraft(e.target.value)} /></div>
    <div><label htmlFor="perfil-peso">Peso (kg)</label>
     <input id="perfil-peso" type="text" inputMode="decimal" autoComplete="off" value={weightDraft} aria-invalid={errors.weightKg ? true : undefined} aria-describedby={errors.weightKg ? 'perfil-peso-erro' : undefined} onChange={e => setWeightDraft(e.target.value)} /></div>
    <div><label htmlFor="perfil-altura">Altura (cm)</label>
     <input id="perfil-altura" type="text" inputMode="numeric" autoComplete="off" value={heightDraft} aria-invalid={errors.heightCm ? true : undefined} aria-describedby={errors.heightCm ? 'perfil-altura-erro' : undefined} onChange={e => setHeightDraft(e.target.value)} /></div>
   </div>
   {errors.age ? <p id="perfil-idade-erro" className="pm-erro">{errors.age}</p> : null}
   {errors.weightKg ? <p id="perfil-peso-erro" className="pm-erro">{errors.weightKg}</p> : null}
   {errors.heightCm ? <p id="perfil-altura-erro" className="pm-erro">{errors.heightCm}</p> : null}
   {proteinText ? <><p className="pm-mudo">{proteinText}</p>{exampleTargets ? <p className="pm-mudo">{META_EXEMPLO}</p> : null}</> : null}
   <div className="pv2-acoes"><button type="submit" className="v2-btn" disabled={busy}>Salvar</button><button type="button" className="pm-contorno" onClick={() => setEditing(null)}>Cancelar</button></div>
  </form> : null}

  <dl className="pv2-card pm-numeros" aria-label="Seus números">
   <div><dd className="num">{feitos ? <CountUp value={feitos} duration={350} /> : '—'}</dd><dt>Treinos<span className="visually-hidden"> concluídos</span></dt></div>
   <div><dd className="num">{refeicoes ? <CountUp value={refeicoes} duration={350} /> : '—'}</dd><dt>Refeições<span className="visually-hidden"> registradas</span></dt></div>
   <div><dd className="num">{taxa === null ? '—' : <CountUp value={taxa} suffix="%" duration={350} />}</dd><dt>Constância</dt></div>
  </dl>

  <div className="pv2-card pv2-lista">
   <button type="button" className="pv2-linha" aria-expanded={editing !== null} onClick={() => openEditor('name')}><Linha titulo="Editar perfil" sub={name || 'Seu nome'} /></button>
   <button type="button" className="pv2-linha" onClick={() => openEditor('goal')}><Linha titulo="Meu objetivo" sub={goal || 'Defina seu objetivo'} /></button>
   <button type="button" className="pv2-linha" onClick={() => openEditor('body')}><Linha titulo="Dados físicos" sub={bodyParts.length ? bodyParts.join(' · ') : 'Idade, peso e altura'} extra={proteinText ? <><span className="pv2-sub">{proteinText}</span>{exampleTargets ? <span className="pv2-sub">{META_EXEMPLO}</span> : null}</> : null} /></button>
   {/* T4: o atalho abre a tela nova de Metas (#dieta/metas). */}
   <a className="pv2-linha" href={hrefFor({ tab: 'dieta', view: 'metas' })}><Linha titulo="Metas de dieta" sub={exampleTargets ? 'Meta de exemplo' : 'Metas personalizadas'} /></a>
   <a className="pv2-linha" href={hrefFor({ tab: 'evolucao', view: 'mais' })}><Linha titulo="Mais dados da Evolução" sub="Medidas, força, constância e resumo da semana" /></a>
   <button type="button" className="pv2-linha" aria-haspopup="dialog" onClick={() => setStartOpen(true)}><Linha titulo="Meu plano" sub={planText} extra={<span className="pm-progresso"><span className="pm-barra" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`Progresso do plano: ${pct}%`}><span style={{ width: `${pct}%` }} /></span><span className="pv2-sub num">{pct}%</span></span>} /></button>
   {canUndoShare ? <button type="button" className="pv2-linha" aria-haspopup="dialog" onClick={() => setShareUndoOpen(true)}><Linha titulo="Voltar ao plano anterior" sub="Desfaz o último plano aplicado (seu ou de um amigo)" /></button>
    : canUndoOnboarding(state) ? <button type="button" className="pv2-linha" aria-haspopup="dialog" onClick={() => setUndoOpen(true)}><Linha titulo="Voltar ao plano anterior" sub="Desfaz o último plano montado pelo assistente" /></button> : null}
  </div>
  {lastMeasure ? <div className="pv2-card pm-bloco"><p>Última medida de peso: {kgFmt.format(lastMeasure.kg)} kg em {lastMeasure.date.slice(8, 10)}/{lastMeasure.date.slice(5, 7)}. O peso do perfil e o peso medido na Evolução são independentes.</p>{profile?.weightKg !== lastMeasure.kg ? <button type="button" className="pm-contorno" disabled={busy} onClick={() => void useMeasured()}>Usar como peso do perfil</button> : null}</div> : null}
  {undoOpen ? <ConfirmSheet title="Voltar ao plano anterior?" confirmLabel="Voltar ao plano anterior" destructive={false} onCancel={() => setUndoOpen(false)} onConfirm={() => { setUndoOpen(false); void run(() => undoAssistantPlan(repository), 'Plano anterior restaurado.'); }}>
   <p>Treinos, rotina, data de início, metas e cardápio voltam ao que eram antes do último plano montado. Seus registros, notas e medidas não mudam.</p>
  </ConfirmSheet> : null}
  {shareUndoOpen ? <ConfirmSheet title="Voltar ao plano anterior?" confirmLabel="Voltar" destructive={false} onCancel={() => setShareUndoOpen(false)} onConfirm={() => { setShareUndoOpen(false); void undoShare(); }}>
   <p>O plano atual sai e o anterior volta. Seus registros continuam.</p>
  </ConfirmSheet> : null}
  {startOpen ? <DataInicioSheet today={today} onClose={() => setStartOpen(false)} /> : null}

  <div className="pv2-card pv2-lista">
   <Disclosure id="dados" title="Dados neste aparelho" subtitle={offlineStatus || 'Armazenamento, instalação e uso offline'} open={dataOpen} onToggle={() => setDataOpen(o => !o)}>
    <dl className="pv2-datas"><div><dt>Armazenamento persistente</dt><dd>{protection ? persistenceLabels[protection.persistence] : 'Consultando…'}</dd></div>{protection?.usage !== undefined ? <div><dt>Espaço estimado em uso</dt><dd>{new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(protection.usage / 1048576)} MB{protection.quota !== undefined ? ` de ${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(protection.quota / 1048576)} MB` : ''}</dd></div> : null}</dl>
    {demo ? <p className="pm-mudo">Indisponível na demonstração. Saia para usar com seus dados.</p> : <button type="button" className="pm-contorno" disabled={busy} onClick={() => void requestPersistence()}>Pedir armazenamento persistente</button>}
    {protection?.message ? <p className="pv2-aviso">{protection.message}</p> : null}
    <p className="pm-mudo">A limpeza do navegador ou a perda do aparelho pode apagar seus dados. A persistência não substitui um backup externo.</p>
    <h3>Instalar e usar offline</h3>
    <p>Instale o app para abri-lo pelo ícone, como qualquer outro. O uso offline estará pronto quando aparecer “Disponível offline” aqui, em Dados neste aparelho.</p>
    {demo ? null : <InstalarApp />}
    <p className="pm-mudo">Cada navegador e aparelho guarda seus próprios dados. Para mudar de endereço ou aparelho, baixe e importe o backup. Não há login nem sincronização.</p>
   </Disclosure>

   {demo ? <div className="pv2-linha"><Linha titulo="Backup e restauração" sub="Indisponível na demonstração. Saia para usar com seus dados." seta={false} /></div> : <Disclosure id="backup" title="Backup e restauração" subtitle="Salve e restaure seus dados" open={backupOpen} onToggle={() => setBackupOpen(o => !o)}>
    <h3>Backup dos seus dados</h3>
    <p>Baixe ou copie o backup completo, incluindo o histórico e os originais preservados. O backup é um arquivo de texto com todos os seus dados de saúde. Guarde em lugar seguro.</p>
    <div className="pv2-acoes"><button type="button" className="v2-btn" disabled={busy} onClick={() => void exportBackup(false)}>Baixar backup</button><button type="button" className="pm-contorno" disabled={busy} onClick={() => void exportBackup(true)}>Copiar backup</button></div>
    <dl className="pv2-datas backup-dates"><div><dt>Último backup gerado</dt><dd>{formatInstant(protection?.lastBackupGeneratedAt)}</dd></div><div><dt>Último backup confirmado</dt><dd>{formatInstant(protection?.lastBackupConfirmedAt)}</dd></div></dl>
    <p className="pm-mudo">Gerar ou copiar o arquivo não confirma que ele foi guardado. Confirme somente depois de conferir sua cópia.</p>
    <button type="button" className="pm-contorno" disabled={locked || !protection?.lastBackupGeneratedAt} onClick={() => void run(() => repository.confirmBackup({ expectedRevision: state.revision }), 'Backup confirmado. O lembrete volta em 7 dias.')}>Já guardei o backup</button>

    <h3>Importar backup</h3>
    <p>Escolha um backup JSON do protótipo ou desta versão. Você verá um resumo antes de substituir qualquer dado.</p>
    <p id="file-help" className="pm-mudo">Arquivo de backup JSON (até 10 MB)</p>
    <div className="pm-arquivo"><label className="pm-contorno" htmlFor="backup-file">Escolher arquivo JSON</label><input className="visually-hidden" ref={fileInput} id="backup-file" type="file" aria-describedby="file-help file-name" accept=".json,application/json" disabled={locked} onChange={e => void selectFile(e)} /><span id="file-name" className="pm-mudo">{filename}</span></div>
    {importError ? <div ref={importErrorRef} className="pv2-aviso pm-erro-bloco" role="alert" tabIndex={-1}><p>{importError}</p><button type="button" className="pm-contorno" onClick={() => { clearFile(false); fileInput.current?.click(); }}>Escolher outro arquivo</button></div> : null}
    {preview ? <section className="pm-previa" aria-labelledby="preview-title"><h3 ref={previewHeading} id="preview-title" tabIndex={-1}>Prévia da importação</h3><p>Backup versão {preview.sourceVersion}</p><dl className="pv2-datas"><div><dt>Dias com dados</dt><dd>{preview.summary.days}</dd></div><div><dt>Datas com medidas</dt><dd>{preview.summary.measurements}</dd></div><div><dt>Exercícios</dt><dd>{preview.summary.exercises}</dd></div><div><dt>Treinos</dt><dd>{preview.summary.sessions}</dd></div></dl>{preview.warnings.map((w, i) => <p className="pm-mudo" key={i}>{w}</p>)}<p className="pv2-aviso"><strong>Os dados atuais serão substituídos.</strong> Uma cópia de recuperação será preservada neste aparelho na mesma operação.</p><div className="pv2-acoes"><button type="button" className="v2-btn pm-perigo" disabled={locked} onClick={async () => { const result = await run(() => repository.confirmImport({ token: preview.token, expectedRevision: preview.expectedRevision }), 'Backup importado. Os dados anteriores estão preservados para recuperação.'); if (result) clearFile(false); }}>Confirmar importação</button><button type="button" className="pm-contorno" disabled={busy} onClick={() => clearFile(true)}>Cancelar</button></div></section> : null}
   </Disclosure>}
  </div>
  <p className="pv2-privacidade">Calorias, cargas e metas são estimativas e não substituem nutricionista, médico ou educador físico.</p>
 </section>;
}
