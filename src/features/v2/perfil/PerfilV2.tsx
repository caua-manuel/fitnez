import { lazy, Suspense, useState } from 'react';
import type { ReactNode } from 'react';
import { useData } from '../../../app/DataProvider';
import { isDemo } from '../../../app/demo';
import { hrefFor } from '../../../app/router';
import type { DayIso } from '../../../domain/calendar';
import { linhaDoEstagio } from '../../../domain/frango';
import { metaDaSemana, semPlanoMontado } from '../../../domain/metaSemana';
import { SuaSemanaPerfil } from './SuaSemanaPerfil';
import { resumoDaSemana, semanaDeAtividades } from '../../../domain/semanaAtividades';
import { shouldShowBackupReminder } from '../../../domain/userData';
import { enableNotifications, notifySupport, type NotifySupport } from '../../../pwa/notifications';
import { BackupReminder, formatInstant } from '../../../ui/components';
import { Frango } from '../../../ui/Frango';
import { Folha, IconeV2 } from '../../../ui/v2/v2';
import { openAssistant } from '../../assistente/store';
import { ApagarDados } from '../../perfil/ApagarDados';
import { exportacao } from '../../perfil/exportar';
import { LinhasDoPlano, PerfilMais, PerfilVoce, RestaurarBackup } from '../../perfil/Perfil';
import { todayIso } from '../../treino/util';
import { gravarComida, mostraComida } from '../inicio/comidaNoInicio';
import { progressoDoFrango } from '../evolucao/progresso';
import './perfil-v2.css';

// Perfil do redesenho v2 (T5, html/r4/04): cabeçalho com o Frango e a semana, Plano, Lembretes, Aparência, Seus dados
// e o texto de privacidade. "Você" (dados da pessoa) e o que é do plano ou dos dados ficam no grupo do assunto; "Mais" guarda só o resto.

const LembretesPush = import.meta.env.VITE_PUSH_URL && import.meta.env.VITE_PUSH_PUBLIC_KEY
 ? lazy(() => import('../../perfil/LembretesPush'))
 : null;

const TEMAS = [['light', 'Claro'], ['dark', 'Escuro'], ['auto', 'Auto']] as const;
const DIA = 86400000;

/** "Último: hoje", "Último: ontem", "Último: há 3 dias"; sem backup, "Nenhum backup ainda". */
export function ultimoBackup(gerado: number | null | undefined, hoje: DayIso): string {
 if (gerado == null) return 'Nenhum backup ainda';
 const d = new Date(gerado);
 const dia = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
 const [y, m, n] = hoje.split('-').map(Number);
 const dias = Math.round((Date.UTC(y!, m! - 1, n!) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / DIA);
 return dia >= hoje || dias <= 0 ? 'Último: hoje' : dias === 1 ? 'Último: ontem' : `Último: há ${dias} dias`;
}

const Seta = () => <span className="pv2-seta" aria-hidden="true"><IconeV2 nome="direita" size={18} /></span>;
function Grupo({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
 return <section className="pv2-grupo" aria-labelledby={id}><h2 className="pv2-grupo-t" id={id}>{titulo}</h2><div className="pv2-card pv2-lista">{children}</div></section>;
}
const Texto = ({ titulo, sub, perigo = false, id }: { titulo: string; sub?: string; perigo?: boolean; id?: string }) =>
 <span className="pv2-txt"><span className={perigo ? 'pv2-titulo perigo' : 'pv2-titulo'} id={id}>{titulo}</span>{sub ? <span className="pv2-sub">{sub}</span> : null}</span>;

export default function PerfilV2({ offlineStatus }: { offlineStatus: string }) {
 const { state, protection, busy, run, repository, commit, initialization } = useData();
 const [folha, setFolha] = useState<null | 'backup' | 'csv' | 'semana'>(null);
 const [notify, setNotify] = useState<NotifySupport>(() => notifySupport());
 const [comida, setComida] = useState(mostraComida);
 const [notifyNote, setNotifyNote] = useState('');
 const [notifyBusy, setNotifyBusy] = useState(false);
 if (!state) return null;
 const hoje = todayIso();
 const demo = isDemo();
 const conflict = initialization?.status === 'migration-conflict';
 const locked = busy || conflict;
 const { semanas, estagio } = progressoDoFrango(state, hoje);
 const nome = (state.settings.profile?.name ?? '').trim();
 const { exportBackup, exportCsv } = exportacao({ repository, run, state, today: hoje });
 const tema = state.settings.theme ?? 'auto';
 const ligado = state.settings.notifications?.enabled === true && notify === 'granted';
 const descansoSub = demo ? 'Indisponível na demonstração' : notify === 'unsupported' ? 'Indisponível neste aparelho' : notify === 'denied' ? 'Bloqueado no navegador' : 'Aviso entre as séries';

 const setTema = (value: 'auto' | 'light' | 'dark') => void commit(s => { s.settings.theme = value; return s; });
 // Mesma regra do Perfil antigo: liga pedindo permissão; desliga sem perguntar.
 async function alternarDescanso() {
  if (notifyBusy) return;
  setNotifyBusy(true); setNotifyNote('');
  try {
   if (ligado) { await commit(s => { s.settings.notifications = { ...s.settings.notifications, restEnd: s.settings.notifications?.restEnd ?? true, enabled: false }; return s; }); return; }
   const result = await enableNotifications();
   setNotify(result);
   if (result === 'granted') { await commit(s => { s.settings.notifications = { ...s.settings.notifications, restEnd: true, enabled: true }; return s; }); return; }
   setNotifyNote(result === 'denied' ? 'As notificações estão bloqueadas neste navegador. Libere nas configurações do site e tente de novo.'
    : result === 'unsupported' ? 'Este navegador não oferece notificações aqui. No iPhone, instale o app na tela inicial para ativá-las.'
    : 'A permissão não foi concedida. Toque no interruptor para tentar de novo.');
  } finally { setNotifyBusy(false); }
 }

 return <div className="v2-pagina pv2">
  <div className="pv2-brilho" aria-hidden="true" />
  <div className="v2-tela pv2-tela">
   <h1 className="v2-h1 v2-h1-34">Perfil</h1>
   {conflict ? <p className="pv2-aviso" role="alert">Encontramos duas fontes diferentes dos seus dados. <a href="#perfil-mais">Escolha a origem em Mais</a>.</p> : null}
   {!demo && shouldShowBackupReminder(state, protection?.backupDue) ? <BackupReminder /> : null}
   <a className="pv2-card pv2-cabeca" href={hrefFor({ tab: 'evolucao', view: 'frango' })}>
    <span className="pv2-cabeca-img"><Frango pose={estagio.pose} size={84} alt={estagio.nome} /></span>
    <span className="pv2-txt pv2-gap2">
     <span className={nome ? 'pv2-nome' : 'pv2-nome vazio'}>{nome || 'Seu nome'}</span>
     <span className="pv2-sub pv2-13">{linhaDoEstagio(semanas)}</span>
     <span className="pv2-semana">{resumoDaSemana(semanaDeAtividades({ days: state.history.days, today: hoje, meta: metaDaSemana(state.settings, hoje) }))} nesta semana</span>
    </span>
   </a>

   <Grupo id="pv2-plano" titulo="Plano">
    <button type="button" className="pv2-linha" aria-haspopup="dialog" onClick={() => setFolha('semana')}><Texto titulo="Sua semana" sub={`Meta de ${metaDaSemana(state.settings, hoje)} por semana, e o que você faz`} /><Seta /></button>
    <LinhasDoPlano />
    <button type="button" className="pv2-linha" onClick={() => openAssistant('refazer')}>
     {state.settings.onboarding ? <Texto titulo="Refazer meu plano" sub="Responder as perguntas de novo" /> : <Texto titulo="Montar meu plano" sub="Responder algumas perguntas" />}<Seta />
    </button>
    <a className="pv2-linha" href={hrefFor({ tab: 'treino', view: 'divisoes' })}><Texto titulo="Eu mesmo monto" sub="Escolher exercícios e dias" /><Seta /></a>
    {demo || semPlanoMontado(state.settings) ? null : <a className="pv2-linha" href={hrefFor({ tab: 'perfil', view: 'compartilhar' })}><Texto titulo="Compartilhar plano" sub="Gerar link para um amigo" /><Seta /></a>}
   </Grupo>

   <PerfilVoce />

   <Grupo id="pv2-lembretes" titulo="Lembretes">
    {LembretesPush && !demo ? <Suspense fallback={null}><LembretesPush locked={locked} /></Suspense> : <>
     <div className="pv2-linha"><Texto titulo="Treino" sub="O treino parado há mais tempo" /><span className="pv2-indisponivel">Indisponível nesta versão</span></div>
     <div className="pv2-linha"><Texto titulo="Próxima refeição" sub="As opções, pelo nome do prato" /><span className="pv2-indisponivel">Indisponível nesta versão</span></div>
    </>}
    <div className="pv2-linha">
     <Texto titulo="Fim do descanso" sub={descansoSub} id="pv2-descanso" />
     <button type="button" role="switch" className="pv2-switch" aria-checked={ligado && !demo} aria-labelledby="pv2-descanso" disabled={demo || notifyBusy || notify === 'unsupported' || notify === 'denied'} onClick={() => void alternarDescanso()} />
    </div>
   </Grupo>
   {notifyNote ? <p className="pv2-aviso" role="status">{notifyNote}</p> : null}

   <Grupo id="pv2-aparencia" titulo="Aparência">
    <div className="pv2-linha">
     <Texto titulo="Tema" />
     <div className="pv2-tema" role="group" aria-label="Tema">
      {TEMAS.map(([valor, rotulo]) => <button key={valor} type="button" aria-pressed={tema === valor} disabled={locked} onClick={() => setTema(valor)}>{rotulo}</button>)}
     </div>
    </div>
    {semPlanoMontado(state.settings) ? null : <div className="pv2-linha"><Texto titulo="Próxima refeição no Início" sub="Neste aparelho" id="pv2-comida" />
     <button type="button" role="switch" className="pv2-switch" aria-checked={comida} aria-labelledby="pv2-comida" onClick={() => { gravarComida(!comida); setComida(!comida); }} /></div>}
   </Grupo>

   <Grupo id="pv2-dados" titulo="Seus dados">
    <button type="button" className="pv2-linha" aria-haspopup="dialog" disabled={demo} onClick={() => setFolha('backup')}><Texto titulo="Fazer backup" sub={demo ? 'Indisponível na demonstração. Saia para usar com seus dados.' : ultimoBackup(protection?.lastBackupGeneratedAt, hoje)} /><Seta /></button>
    {demo ? null : <RestaurarBackup />}
    <button type="button" className="pv2-linha" aria-haspopup="dialog" onClick={() => setFolha('csv')}><Texto titulo="Exportar planilha (CSV)" /><Seta /></button>
    {demo ? null : <ApagarDados onDownloadBackup={() => exportBackup(false)} gatilho={(abrir, ocupado) =>
     <button type="button" className="pv2-linha" aria-haspopup="dialog" disabled={ocupado} onClick={abrir}><Texto titulo="Apagar todos os dados" sub="Não dá para desfazer" perigo /><Seta /></button>} />}
   </Grupo>
   <p className="pv2-privacidade">Seus dados ficam só neste aparelho. Se você ligar os lembretes, o servidor guarda só o endereço de notificação, os horários, o último dia em que o app foi aberto e até que dia ficar em silêncio.</p>

   <PerfilMais offlineStatus={offlineStatus} />
  </div>

  {folha === 'backup' ? <Folha titulo="Fazer backup" onClose={() => setFolha(null)}>
   <p className="v2-folha-texto">Baixe ou copie o backup completo, incluindo o histórico e os originais preservados. O backup é um arquivo de texto com todos os seus dados de saúde. Guarde em lugar seguro.</p>
   <div className="pv2-acoes">
    <button type="button" className="v2-btn" disabled={busy} onClick={() => void exportBackup(false)}>Baixar backup</button>
    <button type="button" className="v2-btn-contorno" disabled={busy} onClick={() => void exportBackup(true)}>Copiar backup</button>
   </div>
   <dl className="pv2-datas"><div><dt>Último backup gerado</dt><dd>{formatInstant(protection?.lastBackupGeneratedAt)}</dd></div><div><dt>Último backup confirmado</dt><dd>{formatInstant(protection?.lastBackupConfirmedAt)}</dd></div></dl>
   <p className="pv2-sub">Gerar ou copiar o arquivo não confirma que ele foi guardado. Confirme somente depois de conferir sua cópia.</p>
   <button type="button" className="v2-btn-contorno pv2-largo" disabled={locked || !protection?.lastBackupGeneratedAt} onClick={() => void run(() => repository.confirmBackup({ expectedRevision: state.revision }), 'Backup confirmado. O lembrete volta em 7 dias.')}>Já guardei o backup</button>
   <p className="pv2-sub">Para trazer os dados de volta, use “Restaurar um backup”, logo abaixo no Perfil.</p>
  </Folha> : null}
  {folha === 'semana' ? <SuaSemanaPerfil state={state} hoje={hoje} onClose={() => setFolha(null)} /> : null}
  {folha === 'csv' ? <Folha titulo="Exportar planilha (CSV)" onClose={() => setFolha(null)}>
   <p className="v2-folha-texto">Baixe suas cargas, medidas ou dieta em CSV para abrir numa planilha. O arquivo é gerado neste aparelho e só sai dele se você o enviar. Não substitui o backup, e não dá para importá-lo de volta.</p>
   <div className="pv2-acoes pv2-coluna">
    <button type="button" className="v2-btn-contorno" disabled={busy} onClick={() => exportCsv('cargas')}>Exportar cargas</button>
    <button type="button" className="v2-btn-contorno" disabled={busy} onClick={() => exportCsv('medidas')}>Exportar medidas</button>
    <button type="button" className="v2-btn-contorno" disabled={busy} onClick={() => exportCsv('dieta')}>Exportar dieta</button>
   </div>
  </Folha> : null}
 </div>;
}
