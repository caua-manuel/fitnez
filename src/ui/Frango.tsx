import { useState } from 'react';

export type FrangoPose = 'acenando' | 'academia' | 'agua' | 'comemorando' | 'corrida'
  | 'cronometro' | 'descansando' | 'escudo' | 'estagio-1' | 'estagio-2' | 'estagio-3'
  | 'estagio-4' | 'frente' | 'futebol' | 'icone' | 'jiujitsu' | 'ofensiva' | 'ofensiva-perdida'
  | 'pensando' | 'recorde' | 'refeicao' | 'saudade' | 'volei' | 'yoga';

/** As imagens do Frango não entram no cache offline: sem internet (ou se falhar) a imagem some, sem erro no console. */
export function Frango({ pose, size, className, alt = '' }: { pose: FrangoPose; size: number; className?: string; alt?: string }) {
  const [falhou, setFalhou] = useState(false);
  if (falhou || (typeof navigator !== 'undefined' && navigator.onLine === false)) return null;
  return <img
    src={`${import.meta.env.BASE_URL}img/frango/frango-${pose}.webp`}
    alt={alt} width={size} height={size} loading="lazy" decoding="async" className={className}
    onError={() => setFalhou(true)}
  />;
}
