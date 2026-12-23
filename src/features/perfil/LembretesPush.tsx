import { useRef, useState } from 'react';
import type { PushSettings, ReminderType } from '../../application/repository';
import { useData } from '../../app/DataProvider';
import { enableNotifications, notifySupport } from '../../pwa/notifications';
import { newPushCode, savePush, testPush } from '../../pwa/push';
import { temLembrete } from '../../pwa/renovarLembrete';

const reminders = [
 ['treino', 'Treino', '10:00', 'O treino parado há mais tempo; à noite, o de amanhã'],
 ['dieta', 'Próxima refeição', '11:30', 'As opções, pelo nome do prato'],
 ['semana', 'Resumo da semana', '19:00', 'No domingo'],
] as const;
const hours = Array.from({ length: 96 }, (_, index) =>
 `${String(Math.floor(index / 4)).padStart(2, '0')}:${String(index % 4 * 15).padStart(2, '0')}`);

export default function LembretesPush({ locked }: { locked: boolean }) {
 const { state, commit } = useData();
 const settings = state?.settings.notifications?.push ?? { times: {} };
 const active = temLembrete(settings.times);
 const [note, setNote] = useState<{ text: string; error?: boolean }>();
 const [pending, setPending] = useState(false);
 const running = useRef(false);

 async function run(action: () => Promise<void>) {
  if (locked || running.current) return;
  running.current = true;
  setPending(true);
  setNote(undefined);
  try {
   await action();
  } catch (error) {
   setNote({ text: error instanceof Error ? error.message + ' Tente novamente.' : 'Não foi possível atualizar os lembretes. Tente novamente.', error: true });
  } finally {
   running.current = false;
   setPending(false);
  }
 }

 async function store(push: PushSettings) {
  const ok = await commit(draft => {
   draft.settings.notifications = { enabled: false, restEnd: true, ...draft.settings.notifications, push };
   return draft;
  });
  if (!ok) throw new Error('Não foi possível salvar as preferências neste aparelho.');
 }

 function change(kind: ReminderType, checked: boolean, time: string) {
  void run(async () => {
   const times = { ...settings.times };
   if (checked) times[kind] = time;
   else delete times[kind];
   const next: PushSettings = { ...settings, times, hours: { ...settings.hours, [kind]: time } };
   if (!active && !checked) {
    await store(next);
    return;
   }

   if (!active && notifySupport() !== 'granted' && await enableNotifications() !== 'granted') {
    throw new Error('Permita notificações neste aparelho para ligar os lembretes.');
   }
   const code = next.code ?? newPushCode();
   next.code = code;
   if (!settings.code) await store({ ...settings, code });
   if (!temLembrete(times)) {
    try {
     await savePush(code, times, active);
    } catch {
     await store(next);
     throw new Error('Os lembretes foram desligados no app. Não foi possível confirmar a exclusão no servidor.');
    }
   } else {
    await savePush(code, times, active);
   }
   await store(next);
  });
 }

 const disabled = locked || pending || notifySupport() === 'unsupported' || !('PushManager' in window);
 // Linhas do card "Lembretes" do Perfil v2 (html/r4/04): nome, horário em pílula e interruptor.
 return <fieldset className="pv2-push" disabled={locked}>
  <legend className="visually-hidden">Lembretes diários</legend>
  {reminders.map(([kind, label, fallback, sub]) => {
   const checked = !!settings.times[kind];
   const time = settings.times[kind] ?? settings.hours?.[kind] ?? fallback;
   return <div className="pv2-linha" key={kind}>
    <label className="pv2-txt" htmlFor={`push-${kind}`}><span className="pv2-titulo">{label}</span><span className="pv2-sub">{sub}</span></label>
    <select id={`push-${kind}`} className="pv2-hora" aria-label={`Horário de ${label}`} value={time} disabled={disabled} onChange={event => change(kind, checked, event.target.value)}>
     {hours.map(hour => <option key={hour}>{hour}</option>)}
    </select>
    <button className="pv2-switch" type="button" role="switch" aria-label={label} aria-checked={checked} aria-disabled={disabled} onClick={() => { if (!disabled) change(kind, !checked, time); }} />
   </div>;
  })}
  {active ? <div className="pv2-linha"><span className="pv2-txt"><span className="pv2-titulo">Testar os lembretes</span></span><button type="button" className="pv2-pilula" aria-disabled={disabled || !active} onClick={() => {
   if (disabled || !active || !settings.code) return;
   const code = settings.code;
   void run(async () => {
    await testPush(code);
    setNote({ text: 'Teste enviado.' });
   });
  }}>Enviar teste</button></div> : null}
  {note ? <p className={note.error ? 'pv2-nota-linha pv2-erro' : 'pv2-nota-linha'} role={note.error ? 'alert' : 'status'}>{note.text}</p> : null}
 </fieldset>;
}
