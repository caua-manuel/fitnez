/**
 * Há uma versão nova esperando? Só quando outra já está em uso. Na primeira visita, a versão recém-instalada também passa
 * um instante "esperando", e no Safari isso mostrava "Atualização disponível" para quem acabou de chegar.
 */
export const ehAtualizacao = ({ waiting, active }: Pick<ServiceWorkerRegistration, 'waiting' | 'active'>): boolean =>
 waiting !== null && active !== null && waiting !== active;
