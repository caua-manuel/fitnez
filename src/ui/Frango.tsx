export type FrangoPose = 'acenando' | 'academia' | 'agua' | 'comemorando' | 'corrida'
  | 'cronometro' | 'descansando' | 'escudo' | 'estagio-1' | 'estagio-2' | 'estagio-3'
  | 'estagio-4' | 'frente' | 'futebol' | 'icone' | 'jiujitsu' | 'ofensiva' | 'ofensiva-perdida'
  | 'pensando' | 'recorde' | 'refeicao' | 'saudade' | 'volei' | 'yoga';

export function Frango({ pose, size }: { pose: FrangoPose; size: number }) {
  return <img
    src={`${import.meta.env.BASE_URL}img/frango/frango-${pose}.webp`}
    alt="" width={size} height={size} loading="lazy" decoding="async"
  />;
}
