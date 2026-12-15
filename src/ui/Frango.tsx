import { useState } from 'react';

export type FrangoPose = 'acenando' | 'academia' | 'agua' | 'comemorando' | 'corrida'
  | 'cronometro' | 'descansando' | 'escudo' | 'estagio-1' | 'estagio-2' | 'estagio-3'
  | 'estagio-4' | 'frente' | 'futebol' | 'icone' | 'jiujitsu' | 'ofensiva' | 'ofensiva-perdida'
  | 'pensando' | 'recorde' | 'refeicao' | 'saudade' | 'volei' | 'yoga';

/**
 * As poses do Frango entram no cache offline (precache), então o mascote aparece também sem internet.
 * Se a imagem falhar mesmo assim (cache ainda não pronto e sem rede), ela some, sem ícone quebrado nem erro no console.
 */
export function Frango({ pose, size, className, alt = '' }: { pose: FrangoPose; size: number; className?: string; alt?: string }) {
  const [falhou, setFalhou] = useState(false);
  if (falhou) return null;
  return <img
    src={`${import.meta.env.BASE_URL}img/frango/frango-${pose}.webp`}
    alt={alt} width={size} height={size} loading="lazy" decoding="async" className={className}
    // As poses não são quadradas (de 213 × 320 a 320 × 286): o quadrado reserva o espaço e o desenho não estica.
    style={{ objectFit: 'contain' }}
    onError={() => setFalhou(true)}
  />;
}
