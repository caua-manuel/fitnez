// V2 da semana (issues #22 em diante). Relógio e dados do desenho da T2: quinta, 4/12/2025, com segunda e terça feitas.
import { expect, test, type Page } from '@playwright/test';
import { DATA_QUINTA, backupT2 } from '../fixtures/desenho/t2';
import { responderT3 } from '../fixtures/desenho/t3';
import { readDb } from './support/adr011';
import { abrirImportacao } from './support/importacao';

test.use({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });

async function semear(page: Page, backup = backupT2('quinta'), quando = DATA_QUINTA) {
 await page.clock.install({ time: quando });
 await page.goto('#perfil');
 await abrirImportacao(page);
 await page.locator('#backup-file').setInputFiles({ name: 'v2.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText(/Backup importado/)).toBeVisible();
 await page.goto('#inicio');
 await expect(semana(page)).toBeVisible();
}
const semana = (page: Page) => page.getByRole('region', { name: 'Sua semana' });
const outra = (page: Page) => page.getByRole('region', { name: 'Fiz outra coisa' });
const dia = async (page: Page, d: string) => (await readDb(page)).history.days[d];

test('#23: jiu-jitsu de hoje, fora da agenda, em 1 toque; desfazer e desmarcar', async ({ page }) => {
 await semear(page);
 const antes = await dia(page, '2025-12-04');
 const jiu = outra(page).getByRole('button', { name: 'Jiu-jitsu' });
 await jiu.click();
 await expect(semana(page)).toContainText('3 de 5');
 await expect(jiu).toHaveAttribute('aria-pressed', 'true');
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expect(semana(page)).toContainText('2 de 5');
 await expect.poll(() => dia(page, '2025-12-04')).toEqual(antes);
 await jiu.click();
 await jiu.click();
 await expect(semana(page)).toContainText('2 de 5');
 await expect(page.locator('.ui-toast')).toContainText('Hoje: Jiu-jitsu desmarcado');
});

test('#23: ontem em 2 toques, esporte ou treino, sem alterar hoje', async ({ page }) => {
 await semear(page);
 const hoje = await dia(page, '2025-12-04');
 await outra(page).getByRole('button', { name: 'Ontem…' }).click();
 const folha = page.getByRole('dialog', { name: 'O que você fez ontem?' });
 await folha.getByRole('button', { name: 'Vôlei' }).click();
 await expect(semana(page)).toContainText('3 de 5');
 await expect(semana(page).getByRole('listitem').nth(2)).toContainText('Quarta: Vôlei');
 await outra(page).getByRole('button', { name: 'Ontem…' }).click();
 await folha.getByRole('button', { name: 'Superior A' }).click();
 // Vôlei e treino no mesmo dia: continua 1 para a meta, com os dois guardados.
 await expect(semana(page)).toContainText('3 de 5');
 await expect(semana(page).getByRole('listitem').nth(2)).toContainText('Quarta: Academia e Vôlei');
 const ontem = await dia(page, '2025-12-03');
 expect(ontem.workouts.SA).toMatchObject({ status: 'done', sets: 0, volume: 0 });
 expect(ontem.log).toBeUndefined();
 expect(await dia(page, '2025-12-04')).toEqual(hoje);
 // O treino já feito ontem não pode ser marcado de novo.
 await outra(page).getByRole('button', { name: 'Ontem…' }).click();
 await expect(folha.getByRole('button', { name: /Superior A/ })).toBeDisabled();
});

test('#23: o esporte do cartão do dia não se repete; botões com 48 px', async ({ page }) => {
 const arquivo = JSON.parse(backupT2('quinta'));
 arquivo.state.settings.sched[3] = { k: 'bjj', gi: true };
 arquivo.state.settings.sched[5] = { k: 'esporte', label: 'Corrida' };
 await semear(page, JSON.stringify(arquivo));
 await expect(outra(page).getByRole('button')).toHaveText(['Vôlei', 'Corrida', 'Ontem…']);
 for (const b of await outra(page).getByRole('button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
});

// ---------- #24: "E hoje?" ----------
// Rotina do desenho: seg Superior A, ter Pernas B, qui Pernas A, sex Superior B. Feitos: seg 1/12 e ter 2/12.
const cartao = (page: Page, nome: string) => page.getByRole('region', { name: nome, exact: true });

test('#24: sugere o treino com o motivo; começar em 1 toque', async ({ page }) => {
 await semear(page);
 const c = cartao(page, 'Pernas A');
 await expect(c).toContainText('E hoje?');
 await expect(c).toContainText(/Parado há \d+ dias\./);
 await c.getByRole('link', { name: 'Começar treino' }).click();
 await expect(page).toHaveURL(/#treino\/PA\/executar\?dia=2025-12-04/);
});

test('#24: trocar e começar outro custa 2 toques', async ({ page }) => {
 await semear(page);
 await cartao(page, 'Pernas A').getByRole('button', { name: 'Trocar' }).click();
 await page.getByRole('dialog', { name: 'Treinar hoje' }).getByRole('link', { name: /^Superior B/ }).click();
 await expect(page).toHaveURL(/#treino\/SB\/executar\?dia=2025-12-04/);
});

test('#24: faltou na quinta: na sexta e no sábado livre o treino volta, e a aba Treino diz o mesmo', async ({ page }) => {
 await semear(page, backupT2('quinta'), new Date('2025-12-05T12:00:00'));
 await expect(cartao(page, 'Pernas A')).toBeVisible();
 await page.goto('#treino');
 await expect(page.locator('.tm-card.hoje')).toContainText('Pernas A');
 await page.clock.setFixedTime(new Date('2025-12-06T12:00:00'));
 await page.goto('#inicio');
 await page.reload();
 await expect(cartao(page, 'Pernas A')).toBeVisible();
 // O atalho do ícone abre o mesmo treino.
 await page.goto('#treino/_/hoje');
 await expect(page).toHaveURL(/#treino\/PA\/executar\?dia=2025-12-06/);
});

test('#24: a carga sugerida e as séries não mudam por causa da sugestão', async ({ page }) => {
 await semear(page);
 await page.goto('#treino/PA');
 const antes = await page.locator('.td-lista').innerText();
 await page.clock.setFixedTime(new Date('2025-12-06T12:00:00'));
 await page.reload();
 await expect(page.locator('.td-lista')).toBeVisible();
 expect(await page.locator('.td-lista').innerText()).toBe(antes);
});

// ---------- #25: "Hoje não" e "Amanhã" ----------
const amanha = (page: Page) => page.getByRole('region', { name: 'Amanhã' });
const SEXTA = new Date('2025-12-05T12:00:00');
async function abrirEm(page: Page, quando: Date) { await page.clock.setFixedTime(quando); await page.goto('#inicio'); await page.reload(); await expect(semana(page)).toBeVisible(); }

test('#25: "Hoje não" em 1 toque, continua ao reabrir, não muda a semana e dá para reabrir', async ({ page }) => {
 await semear(page);
 await page.getByRole('button', { name: 'Hoje não', exact: true }).click();
 const fechado = page.getByRole('button', { name: /Fechado\. Até amanhã\./ });
 await expect(fechado).toBeVisible();
 await expect(semana(page)).toContainText('2 de 5');
 await page.reload();
 await expect(fechado).toBeVisible();
 await expect(cartao(page, 'Pernas A')).toHaveCount(0);
 await fechado.click();
 await expect(cartao(page, 'Pernas A')).toBeVisible();
});

test('#25: "Hoje não" tem o mesmo tamanho de "Trocar"', async ({ page }) => {
 await semear(page);
 const [a, b] = await Promise.all(['Trocar', 'Hoje não'].map(n => page.getByRole('button', { name: n, exact: true }).evaluate(e => { const s = getComputedStyle(e); return [Math.round(e.getBoundingClientRect().height), s.fontSize, s.fontWeight, s.color, s.backgroundColor, s.borderColor]; })));
 expect(b).toEqual(a);
 expect(Number(a![0])).toBeGreaterThanOrEqual(48);
});

test('#25: combinar amanhã custa 1 toque; no dia seguinte aparece no lugar da sugestão e marca em 1 toque', async ({ page }) => {
 await semear(page);
 await amanha(page).getByRole('button', { name: 'Jiu-jitsu' }).click();
 await expect(amanha(page).getByRole('button', { name: 'Jiu-jitsu' })).toHaveAttribute('aria-pressed', 'true');
 await expect.poll(async () => (await dia(page, '2025-12-04')).amanha).toBe('bjj');
 await abrirEm(page, SEXTA); // sexta é dia de academia na rotina
 const jiu = cartao(page, 'Jiu-jitsu');
 await expect(jiu).toContainText('Combinado');
 await jiu.getByRole('button', { name: 'Fiz a aula' }).click();
 await expect(semana(page)).toContainText('3 de 5');
 await expect(jiu).toContainText('Feito');
});

test('#25: não cumprir o combinado não gera cobrança; "Amanhã não" já fecha o dia', async ({ page }) => {
 await semear(page);
 await amanha(page).getByRole('button', { name: 'Vôlei' }).click();
 await abrirEm(page, new Date('2025-12-06T12:00:00'));
 await expect(page.locator('main')).not.toContainText(/combinado|faltou|não foi|perdeu/i);
 await amanha(page).getByRole('button', { name: 'Não', exact: true }).click();
 await abrirEm(page, new Date('2025-12-07T12:00:00'));
 await expect(page.getByRole('button', { name: /Fechado\. Até amanhã\./ })).toBeVisible();
});

test('#25: com outra atividade feita hoje, o cartão encolhe e não pede treino', async ({ page }) => {
 await semear(page);
 await outra(page).getByRole('button', { name: 'Vôlei' }).click();
 await expect(page.getByRole('link', { name: 'Começar treino' })).toHaveCount(0);
 await page.getByRole('button', { name: /Dia feito\./ }).click();
 await expect(page.getByRole('dialog', { name: 'Treinar hoje' }).getByRole('link', { name: /^Pernas A/ })).toBeVisible();
});

test('#25: em dia de descanso também dá para responder "Hoje não"', async ({ page }) => {
 await semear(page, backupT2('sabado'), new Date('2025-12-06T12:00:00'));
 const cartaoDescanso = page.getByRole('region', { name: 'Hoje é dia de descanso' });
 await cartaoDescanso.getByRole('button', { name: 'Hoje não', exact: true }).click();
 await expect(page.getByRole('button', { name: /Fechado\. Até amanhã\./ })).toBeVisible();
});

// ---------- #26: dias de abertura ----------
const uso = (page: Page) => page.getByRole('region', { name: 'Dias no app' });
const aberturas = async (page: Page) => (await readDb(page)).meta.aberturas;

test('#26: abrir duas vezes no dia conta 1; o total aparece em 1 toque; só conta com resposta e sem rede', async ({ page }) => {
 const fora: string[] = [];
 page.on('request', r => { if (new URL(r.url()).hostname !== '127.0.0.1' && r.url().startsWith('http')) fora.push(r.url()); });
 await semear(page);
 await expect.poll(() => aberturas(page)).toEqual({ '2025-12-04': 'icone' });
 await page.reload();
 await expect(semana(page)).toBeVisible();
 await page.getByRole('link', { name: 'Evolução' }).click();
 await expect(uso(page)).toContainText('0 dos últimos 7 dias');
 await expect(uso(page)).toContainText('abriu o app em 1 dia.');
 await page.goto('#inicio');
 await page.getByRole('button', { name: 'Hoje não', exact: true }).click();
 await page.goto('#evolucao');
 await expect(uso(page)).toContainText('1 dos últimos 7 dias');
 expect(await aberturas(page)).toEqual({ '2025-12-04': 'icone' });
 expect(fora).toEqual([]);
});

test('#26: abertura por lembrete aparece separada e o endereço fica limpo', async ({ page }) => {
 await semear(page);
 await expect.poll(() => aberturas(page)).toEqual({ '2025-12-04': 'icone' });
 await page.clock.setFixedTime(SEXTA);
 await page.goto('?via=aviso#dieta/fim-do-dia');
 await expect.poll(async () => (await aberturas(page))['2025-12-05']).toBe('aviso');
 expect(page.url()).not.toContain('via=');
 await page.goto('#evolucao');
 await expect(uso(page)).toContainText('abriu o app em 2 dias, 1 por lembrete');
});

test('#26: app vazio continua nas Boas-vindas e não registra nada', async ({ page }) => {
 await page.goto('./');
 await expect(page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' })).toBeVisible();
 await page.reload();
 await expect(page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' })).toBeVisible();
 expect((await readDb(page)).meta.aberturas).toBeUndefined();
});

// ---------- #29: "Comi fora" ----------
test('#29: com a Dieta aberta, "Comi fora" registra em 1 toque, sem 0 kcal, e dá para desfazer', async ({ page }) => {
 await semear(page);
 await page.goto('#dieta');
 const anel = page.locator('.dv2-anel');
 const antes = await anel.getAttribute('aria-label');
 await page.getByRole('button', { name: 'Comi fora: jantar' }).click();
 const linha = page.getByRole('listitem').filter({ has: page.getByRole('img', { name: 'Jantar: registrada' }) });
 await expect(linha).toContainText('sem estimativa');
 await expect(linha).not.toContainText(/\b0 (kcal|g)/);
 await expect(page.getByText('1 refeição sem estimativa')).toBeVisible();
 await expect(anel).toHaveAttribute('aria-label', antes!);
 await expect(page.locator('main')).not.toContainText(/compens|comeu pouco|comeu menos/i);
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expect(page.getByRole('button', { name: 'Comi fora: jantar' })).toBeVisible();
});

// Regressão: o registro de abertura gravava entre o plano e o cardápio do primeiro acesso. Com a máquina lenta, as leituras
// se cruzavam e o cardápio era recusado por conflito. A ordem certa é plano, cardápio e só então a abertura.
test('#26: no primeiro acesso, a abertura só é gravada depois do plano e do cardápio', async ({ page }) => {
 await page.addInitScript(() => {
  const w = window as unknown as { __ordem: { abertura: boolean; cardapio: boolean }[] }, orig = IDBObjectStore.prototype.put;
  w.__ordem = [];
  IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...a: Parameters<typeof orig>) {
   if (this.name === 'state') w.__ordem.push({ abertura: Boolean(a[0].meta.aberturas), cardapio: Boolean(a[0].catalog.diet.jantar?.[0]?.foods) });
   return orig.apply(this, a);
  };
 });
 await page.goto('./');
 await page.getByRole('button', { name: /^Montar meu plano/ }).click();
 await responderT3(page);
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 await expect.poll(async () => Object.values((await readDb(page)).meta.aberturas ?? {})).toEqual(['icone']);
 const ordem = await page.evaluate(() => (window as unknown as { __ordem: { abertura: boolean; cardapio: boolean }[] }).__ordem);
 expect(ordem.filter(g => g.abertura && !g.cardapio)).toEqual([]);
 await expect(page.getByRole('alert')).toHaveCount(0);
});

// ---------- #30: próxima refeição ----------
const refeicao = (page: Page, nome: string) => page.getByRole('region', { name: `Próxima refeição: ${nome}` });

test('#30: as opções aparecem em 0 toque com nome de prato; registrar custa 1 e dá lugar à próxima', async ({ page }) => {
 await semear(page);
 const lanche = refeicao(page, 'Lanche'); // o almoço dos dados já está registrado
 await expect(lanche.getByRole('button')).toHaveText(['Esconder', 'Panqueca de banana e aveia', 'Sanduíche de peru e queijo', 'Iogurte com aveia e whey', 'Comi fora']);
 await expect(page.locator('main')).not.toContainText(/Opção [A-Z]\b|falta|kcal|calorias/i);
 await lanche.getByRole('button', { name: 'Iogurte com aveia e whey' }).click();
 await expect(refeicao(page, 'Jantar')).toBeVisible();
 await expect.poll(async () => (await dia(page, '2025-12-04')).diet.consumed.lanche.name).toBe('Iogurte com aveia e whey');
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expect(lanche).toBeVisible();
 await lanche.getByRole('button', { name: 'Comi fora' }).click();
 await refeicao(page, 'Jantar').getByRole('button', { name: 'Comi fora' }).click();
 await expect(page.getByRole('region', { name: /^Próxima refeição/ })).toHaveCount(0);
});

test('#30: esconder vale ao reabrir e volta pelo Perfil', async ({ page }) => {
 await semear(page);
 await refeicao(page, 'Lanche').getByRole('button', { name: 'Esconder' }).click();
 await page.reload();
 await expect(semana(page)).toBeVisible();
 await expect(page.getByRole('region', { name: /^Próxima refeição/ })).toHaveCount(0);
 await page.goto('#perfil');
 const chave = page.getByRole('switch', { name: 'Próxima refeição no Início' });
 await expect(chave).toHaveAttribute('aria-checked', 'false');
 await chave.click();
 await page.goto('#inicio');
 await expect(refeicao(page, 'Lanche')).toBeVisible();
});

test('#30: com alergia marcada, o aviso dos rótulos fica junto das opções e nada tem o alimento', async ({ page }) => {
 await page.clock.install({ time: DATA_QUINTA });
 await page.goto('./');
 await page.getByRole('button', { name: /^Montar meu plano/ }).click();
 await responderT3(page, async tela => { if (tela === 'Q8') await page.getByRole('button', { name: 'Amendoim', exact: true }).click(); });
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 const cartao = page.getByRole('region', { name: /^Próxima refeição/ });
 await expect(cartao.getByRole('note')).toContainText('Confira os rótulos.');
 await expect(cartao.getByRole('note')).toContainText('siga a orientação do seu médico');
 expect(JSON.stringify((await readDb(page)).catalog.diet)).not.toMatch(/amendoim/i);
});

// ---------- #33: Frango por semanas alcançadas ----------
test('#33: no fim do plano, a mensagem é a do que foi feito; sem treinar, não diz que completou', async ({ page }) => {
 await semear(page, backupT2('quinta'), new Date('2026-03-02T12:00:00'));
 const fim = page.getByRole('region', { name: 'Fim das 12 semanas' });
 await expect(fim).toContainText(/Você tem \d+ semanas? alcançadas?\. Seus registros continuam guardados\./);
 await expect(page.locator('main')).not.toContainText(/completou/i);
});

test('#33: plano terminado sem nenhum treino não ganha comemoração', async ({ page }) => {
 const vazio = JSON.parse(backupT2('quinta'));
 vazio.state.history.days = {};
 await semear(page, JSON.stringify(vazio), new Date('2026-03-02T12:00:00'));
 const fim = page.getByRole('region', { name: 'Fim das 12 semanas' });
 await expect(fim).toContainText('Seus registros continuam guardados.');
 await expect(fim).not.toContainText(/alcançad|completou/);
 await expect(fim.locator('img')).toHaveAttribute('src', /frango-acenando/);
});

// ---------- #34: primeiro acesso em duas telas ----------
async function comecarLeve(page: Page) {
 await page.clock.install({ time: new Date('2026-12-22T12:00:00') });
 await page.goto('./');
 let toques = 0; const tocar = async (nome: string | RegExp) => { await page.getByRole('button', typeof nome === 'string' ? { name: nome, exact: true } : { name: nome }).click(); toques++; };
 await tocar(/^Começar/); await tocar('Academia'); await tocar('Jiu-jitsu'); await tocar('Continuar'); await tocar('4 vezes por semana');
 await expect(semana(page)).toContainText('0 de 4');
 return toques;
}
const fiz = (page: Page) => page.getByRole('region', { name: 'O que você fez hoje?' });

test('#34: semana pronta em 5 toques, sem digitar; a primeira atividade custa 1', async ({ page }) => {
 await page.goto('./');
 await page.getByRole('button', { name: /^Começar/ }).click();
 for (const b of await page.getByRole('group', { name: 'Atividades' }).getByRole('button').all()) expect(Math.round((await b.boundingBox())!.height)).toBeGreaterThanOrEqual(48);
 expect(await comecarLeve(page)).toBe(5);
 await fiz(page).getByRole('button', { name: 'Academia' }).click();
 await expect(semana(page)).toContainText('1 de 4');
 // Sem plano, a academia é só uma marca: nada de "0 exercícios" nem de resultado vazio.
 await expect(page.locator('main')).toContainText('Dia feito.');
 await expect(page.locator('main')).not.toContainText(/0 exercícios|Treino livre|Ver resultado/);
 await fiz(page).getByRole('button', { name: 'Academia' }).click();
 await expect(semana(page)).toContainText('0 de 4');
 await fiz(page).getByRole('button', { name: 'Jiu-jitsu' }).click();
 // A gravação leva uns 20 ms; recarregar antes dela é coisa de robô.
 await expect.poll(async () => Object.values((await readDb(page)).history.days as Record<string, { acts?: { bjj?: boolean } }>).some(d => d.acts?.bjj)).toBe(true);
 await page.reload();
 await expect(semana(page)).toContainText('1 de 4');
 await expect(page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' })).toHaveCount(0);
});

test('#34: sem plano, nenhuma tela mostra treino ou cardápio de exemplo', async ({ page }) => {
 await comecarLeve(page);
 await expect(page.getByRole('region', { name: /^Próxima refeição/ })).toHaveCount(0);
 for (const [rota, texto] of [['#inicio', 'Marque o que você fizer'], ['#treino', 'Quer um plano de treino?'], ['#dieta', 'Você ainda não tem cardápio']] as const) {
  await page.goto(rota);
  await expect(page.locator('main')).toContainText(texto);
  await expect(page.locator('main')).not.toContainText(/Upper [AB]|Lower( B)? *·|Hoje é|kcal|Ovos, pão/);
 }
 // Doze semanas depois continua a mesma tela: não há plano para terminar.
 await page.clock.setFixedTime(new Date('2027-04-20T12:00:00'));
 await page.goto('#inicio'); await page.reload();
 await expect(page.locator('main')).toContainText('Marque o que você fizer');
});

test('#34: pedir um treino passa pelas 8 perguntas, com as de segurança, e mantém a meta', async ({ page }) => {
 await comecarLeve(page);
 await page.getByRole('button', { name: 'Montar um treino' }).click();
 await expect(page.getByRole('heading', { level: 1, name: 'Qual é o seu objetivo?' })).toBeVisible();
 let seguranca = false;
 await responderT3(page, async tela => { if (tela === 'Q6') seguranca = await page.getByRole('heading', { name: 'Alguma dessas se aplica a você?' }).isVisible(); });
 expect(seguranca).toBe(true);
 await expect(page.getByRole('button', { name: /^Começa em/ })).toContainText('Hoje, 22/12');
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(semana(page)).toContainText('0 de 4');
 await expect(page.getByRole('region', { name: /^Próxima refeição/ })).toBeVisible();
 await page.goto('#treino');
 await expect(page.locator('.tm-card-link').first()).toBeVisible();
});

test('#34: a meta muda no Perfil; quem já usava o app não vê o primeiro acesso e fica com 5', async ({ page }) => {
 await semear(page);
 await expect(semana(page)).toContainText('2 de 5');
 await page.goto('#perfil');
 await page.getByRole('button', { name: /^Sua semana/ }).click();
 const folha = page.getByRole('dialog', { name: 'Sua semana' });
 await folha.getByRole('button', { name: '3 vezes por semana' }).click();
 await folha.getByRole('button', { name: 'Salvar' }).click();
 await expect(page.getByText('2 de 3 nesta semana')).toBeVisible();
 await page.goto('#inicio');
 await expect(semana(page)).toContainText('2 de 3');
});
