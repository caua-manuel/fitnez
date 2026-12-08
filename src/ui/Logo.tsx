export function Logo({ size = 36, withTagline }: { size?: number; withTagline?: boolean }) {
  const base = `${import.meta.env.BASE_URL}img/marca/`;
  const width = size * 4;
  const height = Math.round(width * 124 / 330);
  return (
    <span className="logo" role="img" aria-label="Fitnez">
      <img className="logo-light" src={`${base}fitnez-logo.svg`} width={width} height={height} alt="" />
      <img className="logo-dark" src={`${base}fitnez-logo-claro.svg`} width={width} height={height} alt="" />
      {withTagline ? <span className="logo-tagline">TREINO + DIETA</span> : null}
    </span>
  );
}
