// T5.5 (última rodada antes de publicar). Um teste por item; as regras puras estão em tests/unit/t55Inicio.test.ts
// (item 1) e tests/unit/t55Acabamento.test.ts (itens 4, 5, 6 e 9). Rotina da fixture T3: academia na segunda, terça,
// quinta e sexta; jiu-jitsu na quarta; vôlei no sábado.
import { expect, test, type Page } from '@playwright/test';
import { responderT3 } from '../fixtures/desenho/t3';
import { lista, pedirConclusao } from './acoes-execucao-r1';

const TERCA = '2026-12-08', SABADO = '2026-12-12', DOMINGO = '2026-12-13';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

/** Responde o primeiro acesso (Boas-vindas já abertas) e começa o plano hoje ("Começa em: Hoje"). */
async function montarPlano(page: Page, antes?: (tela: string) => Promise<void>) {
 await page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' }).getByRole('button', { name: /^Montar meu plano/ }).click();
 await responderT3(page, antes);
 await expect(page.getByRole('button', { name: /^Começa em/ })).toContainText('Hoje');
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 await expect(page.locator('main h1.ini-h1')).toBeVisible();
}
/** Primeiro acesso em `dia` (relógio fixo às 9h). */
async function comecarEm(page: Page, dia: string, antes?: (tela: string) => Promise<void>) {
 await page.clock.install({ time: new Date(`${dia}T09:00:00`) });
 await page.goto('./');
 await montarPlano(page, antes);
}
const estadoDoDia = (page: Page, i: number) => page.locator('.ini-semana li').nth(i).locator('.visually-hidden');

/** Treino de hoje com 1 série feita, concluído pela confirmação. */
async function fazerTreinoDeHoje(page: Page) {
 await page.goto('#treino');
 await page.locator('.tm-card.hoje .tm-card-link').click();
 await page.getByRole('link', { name: /^(Começar treino|Continuar treino)$/ }).click();
 await expect(page).toHaveURL(/\/executar\?dia=/);
 // T5.6: espera a série 1 aparecer antes de ver se há campo de carga (count() não espera; sem isso a carga ficava vazia).
 await expect(page.getByRole('button', { name: 'Série 1 concluída' })).toBeVisible();
 const kg = page.getByLabel('Carga (kg), série 1');
 if (await kg.count()) await kg.fill('20');
 const reps = page.getByLabel('Repetições, série 1');
 if (await reps.count()) await reps.fill('10');
 await page.getByRole('button', { name: 'Série 1 concluída' }).click();
 await page.getByRole('button', { name: 'Pular descanso', exact: true }).click();
 await pedirConclusao(page);
 await page.getByRole('dialog', { name: 'Concluir o treino?' }).getByRole('button', { name: 'Concluir assim mesmo', exact: true }).click();
 await expect(page).toHaveURL(/\/concluido\?dia=/);
}

test.describe('390 × 844', () => {
 test.use({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });

 for (const [nome, dia, antes] of [['terça', TERCA, 1], ['sábado', SABADO, 5], ['domingo', DOMINGO, 6]] as const) {
  test(`1. começo no ${nome}: os dias antes do início ficam neutros e o escudo da semana continua`, async ({ page }) => {
   test.setTimeout(120_000);
   await comecarEm(page, dia);
   for (let i = 0; i < antes; i++) await expect(estadoDoDia(page, i)).toHaveText(`${DIAS[i]}: livre`);
   await expect(page.locator('.ini-semana')).not.toContainText('protegido pelo escudo');
   await expect(page.locator('.ini-semana')).not.toContainText('perdido');
   await page.goto('#evolucao/frango');
   await expect(page.locator('.ev2-numero').filter({ hasText: 'escudo esta semana' }).locator('dd')).toHaveText('1');
  });
 }

 test('1, 2, 3 e 5. terça: Concluído com a segunda neutra; Início com o círculo de hoje preenchido; aba Treino com "Feito" e "na próxima segunda"', async ({ page }) => {
  test.setTimeout(120_000);
  await comecarEm(page, TERCA);
  await fazerTreinoDeHoje(page);
  // 1. Concluído: a segunda (antes do início) fica neutra, não "pendente".
  const faixa = page.getByRole('list', { name: 'Sua semana' }).getByRole('listitem');
  await expect(faixa.nth(0)).toHaveAttribute('class', /in-sem-livre/);
  await expect(faixa.nth(1)).toHaveAttribute('class', /in-sem-feito/);
  // 8. O convite para instalar fica no cartão do Treino concluído.
  await expect(page.getByRole('region', { name: 'Deixe o Fitnez na tela inicial' })).toBeVisible();
  // 3. Início: o círculo do dia feito é preenchido com a cor da marca, igual ao Concluído.
  const corConcluido = await faixa.nth(1).locator('.in-sem-bola').evaluate(e => getComputedStyle(e).backgroundColor);
  await page.goto('#inicio');
  await expect(estadoDoDia(page, 1)).toHaveText('Terça, hoje: feito');
  const bola = page.locator('.ini-semana li').nth(1).locator('.ini-bola');
  await expect(bola).toHaveClass(/e-feito/);
  expect(await bola.evaluate(e => getComputedStyle(e).backgroundColor)).toBe(corConcluido);
  // 2. Aba Treino: o treino feito hoje troca "Hoje" por "Feito".
  await page.goto('#treino');
  await expect(page.locator('.tm-card.hoje .tm-hoje')).toHaveText('Feito');
  // 5. O treino de segunda (antes do início do plano): "na próxima segunda", não "ainda não feito".
  await expect(page.locator('.tm-card').filter({ hasText: 'Lower A' }).locator('.tm-quando')).toHaveText('na próxima segunda');
 });

 test('7. sem histórico de carga: "Primeira vez" uma vez no topo, sem "–" em cada exercício e sem o selo de letra', async ({ page }) => {
  test.setTimeout(120_000);
  await comecarEm(page, TERCA);
  await page.goto('#treino');
  await page.locator('.tm-card-link').filter({ hasText: 'Lower B' }).first().click();
  const aviso = page.getByRole('note').filter({ hasText: 'Primeira vez: escolha uma carga em que sobrem 2 repetições' });
  await expect(aviso).toHaveCount(1);
  await expect(page.locator('.td-kg')).toHaveCount(0);
  await expect(page.locator('.td-lista').getByText('–', { exact: true })).toHaveCount(0);
  await expect(page.getByText('A carga ao lado é a sugestão para hoje.')).toHaveCount(0);
  // Sem ilustração (como a Extensão de quadril), a miniatura mostra um halter neutro, não a inicial do nome.
  await expect(page.locator('.v2-mini-inicial')).not.toContainText(/[A-ZÀ-Ú]/);
  const quadril = page.locator('.td-linha').filter({ hasText: 'Extensão de quadril' });
  await expect(quadril).toHaveCount(1);
  await expect(quadril.locator('.v2-mini')).toHaveText('');
  await page.screenshot({ path: 'test-results/v2-t5-5/lower-b-primeira-vez.png', fullPage: true });
 });

 test('9. pergunta 6 com Masculino: sem "Estou grávida" nem "Estou amamentando", e sem a frase repetida', async ({ page }) => {
  test.setTimeout(120_000);
  let conferiu = false;
  await comecarEm(page, TERCA, async tela => {
   if (tela !== 'Q6') return;
   await expect(page.getByRole('checkbox', { name: /^Estou grávida/ })).toHaveCount(0);
   await expect(page.getByRole('checkbox', { name: /^Estou amamentando/ })).toHaveCount(0);
   await expect(page.getByRole('checkbox', { name: /^Tenho menos de 18 anos/ })).toBeVisible();
   await expect(page.getByText('Marque todas que valem', { exact: false })).toHaveCount(0);
   conferiu = true;
  });
  expect(conferiu).toBe(true);
 });
});

test.describe('8. sem o passo de instalar no começo (iPhone)', () => {
 test.use({ viewport: { width: 390, height: 844 }, userAgent: IPHONE, hasTouch: true, isMobile: true, locale: 'pt-BR' });
 test('no Safari do iPhone, o app abre nas boas-vindas e segue para o Início sem o passo de instalar', async ({ page }) => {
  test.setTimeout(120_000);
  await page.clock.install({ time: new Date(`${TERCA}T09:00:00`) });
  await page.goto('./');
  await expect(page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Instale o app primeiro' })).toHaveCount(0);
  await montarPlano(page);
  await expect(page.getByRole('heading', { name: 'Instale o app primeiro' })).toHaveCount(0);
  // O convite no cartão do Treino concluído é conferido no teste da terça ("1, 2, 3 e 5").
 });
});

test.describe('10. 375 × 667', () => {
 test.use({ viewport: { width: 375, height: 667 }, locale: 'pt-BR' });

 /** T5.9: espera as animações com fim (entrada de folha, menu, descanso) terminarem antes de medir posição. */
 async function semAnimacao(page: Page) {
  await page.evaluate(() => Promise.all(document.getAnimations()
   .filter(a => a.effect?.getComputedTiming().iterations !== Infinity)
   .map(a => a.finished.catch(() => undefined))));
 }

 /** O botão fica inteiro na tela (depois de rolar a própria folha ou página, se precisar). */
 async function alcancavel(page: Page, nome: string | RegExp, dentro = page.locator('body')) {
  const botao = dentro.getByRole('button', { name: nome }).first();
  await expect(botao).toBeVisible();
  await semAnimacao(page);
  await botao.scrollIntoViewIfNeeded();
  const box = (await botao.boundingBox())!;
  expect(box.y, `${nome}: topo na tela`).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height, `${nome}: inteiro na tela`).toBeLessThanOrEqual(667);
 }

 test('execução, descanso e folhas: tabela de séries e botões de confirmar visíveis', async ({ page }) => {
  test.setTimeout(150_000);
  await comecarEm(page, TERCA);
  await page.goto('#treino');
  await page.locator('.tm-card.hoje .tm-card-link').click();
  await page.getByRole('link', { name: /^(Começar treino|Continuar treino)$/ }).click();
  await expect(page).toHaveURL(/\/executar\?dia=/);
  await page.evaluate(() => window.scrollTo(0, 0));
  // Execução: as duas séries do primeiro exercício cabem acima do rodapé preso, sem rolar.
  const rodape = (await page.locator('.r1-execution .r1-bottom').boundingBox())!;
  for (const n of [1, 2]) {
   const caixa = (await page.getByRole('button', { name: `Série ${n} concluída` }).boundingBox())!;
   expect(caixa.y + caixa.height, `série ${n} acima do rodapé`).toBeLessThanOrEqual(rodape.y);
  }
  await alcancavel(page, 'Concluir série 1');
  await page.screenshot({ path: 'test-results/v2-t5-5/execucao-375.png' });

  // Menu da série: abre para cima (ou rola por dentro); nenhum item fica fora da tela.
  await page.getByRole('button', { name: 'Opções da série 1', exact: true }).click();
  await expect(page.getByRole('menu', { name: 'Opções da série 1' })).toBeVisible();
  await semAnimacao(page);
  const m = (await page.getByRole('menu', { name: 'Opções da série 1' }).boundingBox())!;
  expect(m.y).toBeGreaterThanOrEqual(0);
  expect(m.y + m.height).toBeLessThanOrEqual(667);
  await page.keyboard.press('Escape');

  // Trocar só hoje: o "Fechar" ao alcance.
  await page.getByRole('button', { name: 'Trocar só hoje' }).click();
  await alcancavel(page, 'Fechar', page.getByRole('dialog'));
  await page.keyboard.press('Escape');

  // Lista do treino: "Concluir treino" preso no pé.
  await lista(page).click();
  await alcancavel(page, 'Concluir treino', page.getByRole('dialog'));
  await page.keyboard.press('Escape');

  // Descanso: "Começar série 2 agora" preso no pé da tela.
  const kg = page.getByLabel('Carga (kg), série 1');
  if (await kg.count()) await kg.fill('20');
  const reps = page.getByLabel('Repetições, série 1');
  if (await reps.count()) await reps.fill('10');
  await page.getByRole('button', { name: 'Série 1 concluída' }).click();
  await expect(page.getByRole('button', { name: 'Começar série 2 agora' })).toBeVisible();
  await semAnimacao(page);
  const comecar = (await page.getByRole('button', { name: 'Começar série 2 agora' }).boundingBox())!;
  expect(comecar.y + comecar.height).toBeLessThanOrEqual(667);
  await page.screenshot({ path: 'test-results/v2-t5-5/descanso-375.png' });
  await page.getByRole('button', { name: 'Pular descanso', exact: true }).click();

  // Concluir o treino?: a lista de exercícios rola dentro da folha e os dois botões ficam fixos embaixo dela, terminando
  // pelo menos 16 px acima da borda de baixo da tela, sem rolar (T5.8). Mede depois da animação de entrada da folha.
  await pedirConclusao(page);
  const confirmar = page.getByRole('dialog', { name: 'Concluir o treino?' });
  await confirmar.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
  const pendentes = confirmar.locator('.r1-pending');
  expect(await pendentes.evaluate(el => el.scrollHeight > el.clientHeight), 'a lista rola por dentro').toBe(true);
  expect(await confirmar.evaluate(el => el.scrollHeight <= el.clientHeight), 'a folha não rola').toBe(true);
  const caixaLista = (await pendentes.boundingBox())!;
  for (const nome of ['Voltar e terminar', 'Concluir assim mesmo']) {
   const box = (await confirmar.getByRole('button', { name: nome, exact: true }).boundingBox())!;
   expect(box.y, `${nome}: abaixo da lista`).toBeGreaterThanOrEqual(caixaLista.y + caixaLista.height);
   expect(box.y + box.height, `${nome}: 16 px acima da borda de baixo`).toBeLessThanOrEqual(667 - 16);
  }
  await page.screenshot({ path: 'test-results/v2-t5-5/concluir-375.png' });
 });
});
