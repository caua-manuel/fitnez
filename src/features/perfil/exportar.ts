import type { StateV3 } from '../../application/repository';
import type { DataContextValue } from '../../app/DataProvider';
import { csvFilename, exportDietCsv, exportLoadsCsv, exportMeasuresCsv } from '../../domain/csv';
import type { CsvKind } from '../../domain/csv';
import { showToast } from '../../ui/UndoToast';
import { catalogOf } from '../dieta/dietData';

/** Baixa um texto como arquivo, gerado neste aparelho. */
function baixar(partes: BlobPart[], tipo: string, nome: string) {
 const url = URL.createObjectURL(new Blob(partes, { type: tipo }));
 const link = document.createElement('a'); link.href = url; link.download = nome; document.body.append(link); link.click(); link.remove();
 window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

/** Backup (baixar ou copiar) e planilhas CSV, usados pelo Perfil (T5). As regras são as de antes da T5. */
export function exportacao({ repository, run, state, today }: Pick<DataContextValue, 'repository' | 'run'> & { state: StateV3; today: string }) {
 async function exportBackup(copy: boolean): Promise<boolean> {
  const ok = await run(async () => {
   if (copy && !navigator.clipboard?.writeText) throw new Error('A cópia não está disponível neste endereço. Use Baixar backup.');
   const backup = await repository.export();
   if (copy) {
    try { await navigator.clipboard.writeText(backup.text); } catch { throw new Error('Não foi possível copiar. Use Baixar backup para guardar o arquivo.'); }
   } else baixar([backup.text], 'application/json;charset=utf-8', backup.filename);
   return true;
  }, copy ? 'Backup copiado. Guarde a cópia fora deste aparelho e confirme abaixo.' : 'Arquivo de backup gerado. Confira se você o guardou e confirme abaixo.');
  return ok === true;
 }
 /** Gera o CSV no aparelho e baixa com BOM (o Excel abre os acentos). Nada sai do aparelho além do arquivo que a pessoa guarda. */
 function exportCsv(kind: CsvKind) {
  const text = kind === 'cargas' ? exportLoadsCsv(state.history.days, state.catalog.plan)
   : kind === 'medidas' ? exportMeasuresCsv(state.history.measurements)
   : exportDietCsv(state.history.days, catalogOf(state));
  const name = csvFilename(kind, today);
  baixar(['\uFEFF', text], 'text/csv;charset=utf-8', name);
  showToast(`Planilha gerada: ${name}`);
 }
 return { exportBackup, exportCsv };
}
