import { hrefFor } from '../../../app/router';
import { muscleGroupOf } from '../../../domain/muscleGroups';
import { exerciseFrames, exerciseImageId } from '../../../domain/exerciseImages';
import type { Exercise } from '../../../application/repository';
import { Thumb } from '../../../ui/Thumb';
import { Icon } from '../../../ui/icons';
import './elementos.css';

export function TopoExecucao({ title, detail, onList, minimize }: { title: string; detail: string; onList: () => void; minimize: () => void }) {
 return <header className="r1-top r1-row">
  <a className="r1-round r1-unadorned" href={hrefFor({ tab: 'inicio' })} aria-label="Minimizar treino e voltar ao Início" onClick={e => { e.preventDefault(); minimize(); }}><Icon name="chevron" size={20} /></a>
  <div><strong>{title}</strong><small className="num r1-muted">{detail}</small></div>
  <button type="button" className="r1-round r1-unadorned" aria-label="Ver lista do treino" aria-haspopup="dialog" data-focus-fallback onClick={onList}>
   <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></svg>
  </button>
 </header>;
}

const illustrated = new Set([
 'afundo_livre', 'afundo', 'agach_livre', 'agach', 'barra', 'bulg', 'copen_l',
 'cruc', 'deadbug', 'face_elastico', 'face', 'farmer', 'flexao_fechada', 'flexao',
 'goblet', 'hip_l', 'inclinado', 'inverso', 'joelhos', 'lat_a', 'lat_b',
 'leg', 'med', 'mesa', 'nordic', 'pallof', 'pant_degrau', 'pant_pe',
 'pant_sent', 'pescoco', 'pike', 'ponte_h', 'ponte_uni', 'ponte', 'prancha',
 'press_a', 'press_b', 'puxada_elastico', 'puxada', 'remada_a', 'remada_b', 'remada_mochila',
 'roll', 'rosca_a', 'rosca_b', 'salto_l', 'sentar_levantar', 'stiff_uni', 'stiff',
 'supino_chao', 'supino', 'tri_a', 'tri_b', 'ytw',
]);

export function FotoExercicio({ id, ex, size, second = false }: { id: string; ex: Exercise; size: number; second?: boolean }) {
 const files = exerciseFrames(id);
 const file = illustrated.has(exerciseImageId(id)) ? files[second ? 1 : 0] ?? files[0] : undefined;
 return <span className="r1-foto" style={{ width: size, height: size }}>
  {file ? <img src={`${import.meta.env.BASE_URL}img/exercise/${file}`} alt="" className="r1-art-image" width={size} height={size} decoding="async" />
   : <Thumb kind="exercise" id={id} group={muscleGroupOf(id, ex) ?? undefined} size={size} />}
 </span>;
}

export function clock(totalSec: number): string {
 const s = Math.max(0, Math.floor(totalSec));
 return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function spoken(seconds: number): string {
 const min = Math.floor(seconds / 60), sec = seconds % 60;
 return [min ? `${min} ${min === 1 ? 'minuto' : 'minutos'}` : '', sec || !min ? `${sec} ${sec === 1 ? 'segundo' : 'segundos'}` : ''].filter(Boolean).join(' e ');
}
