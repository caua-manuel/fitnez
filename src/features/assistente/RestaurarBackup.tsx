import { useRef, useState, type ChangeEvent } from 'react';
import { useData } from '../../app/DataProvider';
import type { ImportPreview } from '../../application/repository';
import { Sheet } from '../../ui/Sheet';

// T5.6: sem plano, o app fica nas Boas-vindas em qualquer rota. Quem já tem um backup (celular novo, ou o app instalado
// no iPhone, que não vê os dados do Safari) restaura por aqui, com a mesma prévia e a mesma confirmação do Perfil.
const SEM_ARQUIVO = 'Nenhum arquivo selecionado';
const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export function RestaurarBackup({ onClose, onRestaurado }: { onClose: () => void; onRestaurado: () => void }) {
 const { repository, busy, run } = useData();
 const [preview, setPreview] = useState<ImportPreview | null>(null);
 const [nome, setNome] = useState(SEM_ARQUIVO);
 const [erro, setErro] = useState('');
 const input = useRef<HTMLInputElement>(null);

 async function escolher(event: ChangeEvent<HTMLInputElement>) {
  const file = event.target.files?.[0]; setPreview(null); setErro(''); setNome(file?.name ?? SEM_ARQUIVO); if (!file) return;
  const prepared = await run(async () => {
   if (file.size > 10 * 1024 * 1024) { setErro('Este arquivo tem mais de 10 MB. Escolha um backup menor.'); return undefined; }
   try { return await repository.prepareImport(await file.text()); }
   catch { setErro('Este arquivo não é um backup do Fitnez ou está corrompido. Escolha outro arquivo.'); return undefined; }
  });
  if (prepared) setPreview(prepared);
 }
 async function confirmar() {
  if (!preview) return;
  // Mesmo aviso do Perfil (aparece no topo do app, que volta a aparecer assim que há dados).
  const ok = await run(() => repository.confirmImport({ token: preview.token, expectedRevision: preview.expectedRevision }), 'Backup importado. Os dados anteriores estão preservados para recuperação.');
  if (ok === undefined) { setErro('Não foi possível restaurar. Nada mudou. Tente de novo.'); return; }
  onClose(); onRestaurado();
 }

 return <Sheet title="Restaurar um backup" onClose={onClose} initialFocus="#bv-backup-escolher">
  <p>Escolha o arquivo de backup do Fitnez (JSON). Você vê um resumo antes de confirmar.</p>
  <button type="button" id="bv-backup-escolher" className="button secondary block" disabled={busy} aria-describedby="bv-backup-nome" onClick={() => input.current?.click()}>Escolher arquivo</button>
  <input className="visually-hidden" ref={input} id="backup-file" type="file" tabIndex={-1} aria-hidden="true" accept=".json,application/json" onChange={e => void escolher(e)} />
  <p id="bv-backup-nome" className="muted">{nome}</p>
  {erro ? <p className="in-error" role="alert">{erro}</p> : null}
  {preview ? <section aria-labelledby="bv-backup-previa">
   <h3 id="bv-backup-previa">Prévia</h3>
   <p>{n(preview.summary.days, 'dia', 'dias')} com dados, {n(preview.summary.sessions, 'treino', 'treinos')} e {n(preview.summary.exercises, 'exercício', 'exercícios')}.</p>
   {preview.warnings.map((w, i) => <p className="muted" key={i}>{w}</p>)}
  </section> : null}
  <div className="sheet-actions stack">
   {preview ? <button type="button" className="button block" disabled={busy} onClick={() => void confirmar()}>Confirmar importação</button> : null}
   <button type="button" className="button secondary block" onClick={onClose}>Cancelar</button>
  </div>
 </Sheet>;
}
