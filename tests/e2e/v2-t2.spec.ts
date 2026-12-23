// T2 do redesenho v2 (docs/redesenho-v2/T2-inicio.md): correções da R1, Início (treino e descanso), Boas-vindas e barra de abas.
import { expect, test, type Page } from '@playwright/test';
import { DATA_QUINTA, DATA_SABADO, QUINTA, backupT2 } from '../fixtures/desenho/t2';
import { minimizar, retomar, saltarDescanso } from './acoes-execucao-r1';
import { abrirImportacao } from './support/importacao';

test.use({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });

async function importar(page: Page, backup: string) {
 await page.goto('#perfil');
 await abrirImportacao(page);
 await page.locator('#backup-file').setInputFiles({ name: 't2.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText(/Backup importado/)).toBeVisible();
}

async function semear(page: Page, dia: 'quinta' | 'sabado' = 'quinta') {
 await page.clock.install({ time: dia === 'quinta' ? DATA_QUINTA : DATA_SABADO });
 await importar(page, backupT2(dia));
 await page.goto('#inicio');
 await expect(page.getByRole('heading', { level: 1 })).toHaveText(dia === 'quinta' ? 'Bora, Cauã' : 'Dia de recarregar');
}

const hoje = (page: Page) => page.getByRole('region', { name: 'Pernas A', exact: true });
const abas = (page: Page) => page.getByRole('navigation', { name: 'Navegação principal' });

/** Começa Pernas A pelo Início, conclui a série 1 do 1º exercício e volta ao Início com o treino aberto. */
async function abrirTreino(page: Page) {
 await hoje(page).getByRole('link', { name: 'Começar treino', exact: true }).click();
 await expect(page).toHaveURL(/#treino\/PA\/executar\?dia=2025-12-04/);
 await page.getByLabel('Carga (kg), série 1').fill('60');
 await page.getByLabel('Repetições, série 1').fill('8');
 await page.getByRole('button', { name: 'Série 1 concluída' }).click();
 await saltarDescanso(page);
 await minimizar(page).click();
 await expect(page).toHaveURL(/#inicio$/);
 await expect(retomar(page)).toBeVisible();
}

/** Rola até o fim: o elemento fica acima das barras e é ele que recebe o toque no centro (nada por cima). */
async function tocavel(page: Page, alvo: ReturnType<Page['locator']>) {
 await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
 await expect.poll(() => alvo.evaluate(el => {
  const r = el.getBoundingClientRect();
  const topo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return r.bottom <= innerHeight && !!topo && (topo === el || el.contains(topo));
 })).toBe(true);
}

test('1. com treino aberto, o último elemento de cada aba pode ser tocado (barra de abas + barra do treino)', async ({ page }) => {
 await semear(page);
 await abrirTreino(page);
 const ultimo = (p: Page) => p.locator('main a, main button').filter({ visible: true }).last();
 // T5.9: o título de cada aba confirma que a tela nova abriu antes de procurar o último elemento dela.
 const titulos: Record<string, string> = { '#inicio': 'Bora, Cauã', '#treino': 'Treino', '#dieta': 'Dieta', '#evolucao': 'Evolução', '#perfil': 'Perfil' };
 for (const [rota, titulo] of Object.entries(titulos)) {
  await page.goto(rota);
  await expect(page.getByRole('heading', { level: 1, name: titulo, exact: true })).toBeVisible();
  await expect(retomar(page)).toBeVisible();
  await expect(abas(page)).toBeVisible();
  await page.waitForTimeout(300);
  await tocavel(page, ultimo(page));
 }
});

test('2. o cartão Hoje usa a mesma fonte da barra: exercício atual e "Continuar treino"', async ({ page }) => {
 await semear(page);
 await abrirTreino(page);
 await expect(retomar(page)).toHaveAccessibleName(/exercício 1 de 6, Agachamento com barra/);
 await expect(hoje(page)).toContainText('Agora: Agachamento com barra · exercício 1 de 6');
 await expect(hoje(page).getByRole('link', { name: 'Continuar treino', exact: true })).toBeVisible();
 await expect(hoje(page).getByText('Começar treino')).toHaveCount(0);
 await hoje(page).getByRole('link', { name: 'Continuar treino', exact: true }).click();
 await expect(page).toHaveURL(/#treino\/PA\/executar\?dia=2025-12-04/);
});

test('3. Execução sem "números em cinza" e sem "Dicas do exercício"; a explicação fica em "Como fazer"', async ({ page }) => {
 await semear(page);
 await page.goto(`#treino/PA/executar?dia=${QUINTA}`);
 await expect(page.getByRole('heading', { level: 2, name: 'Agachamento com barra' })).toBeVisible();
 await expect(page.getByText(/Os números em cinza/)).toHaveCount(0);
 await expect(page.getByText('Dicas do exercício')).toHaveCount(0);
 await page.getByRole('button', { name: 'Como fazer', exact: true }).click();
 const folha = page.getByRole('dialog', { name: 'Como fazer' });
 await expect(folha.getByRole('region', { name: 'Como registrar' })).toContainText('Os números em cinza são a sugestão.');
 await expect(folha.getByRole('region', { name: 'Dicas do exercício' })).toContainText(/ainda sobrando/);
});

test('4. "Concluir série" fica preso no rodapé, visível, e o conteúdo termina antes dele', async ({ page }) => {
 await page.setViewportSize({ width: 390, height: 600 });
 await semear(page);
 await page.goto(`#treino/PA/executar?dia=${QUINTA}`);
 const botao = page.getByRole('button', { name: /^Concluir série 1/ });
 await expect(botao).toBeVisible();
 for (const y of [0, 200, 100000]) {
  await page.evaluate(v => window.scrollTo(0, v), y);
  await expect.poll(async () => { const r = await botao.boundingBox(); return !!r && r.y >= 0 && r.y + r.height <= 600; }).toBe(true);
 }
 // No fim da rolagem, o último conteúdo acima do rodapé não fica coberto.
 const r = (await page.locator('.r1-previous').boundingBox())!, rodape = (await page.locator('.r1-bottom').boundingBox())!;
 expect(r.y + r.height).toBeLessThanOrEqual(rodape.y + 1);
});

test('Início, dia de treino: topo, sua semana, cartão Hoje e resumos', async ({ page }) => {
 await semear(page);
 await expect(page.getByText('Quinta, 4 de dezembro')).toBeVisible();
 const semana = page.getByRole('region', { name: 'Sua semana' });
 await expect(semana).toContainText('2 de 5');
 const feitas = semana.getByRole('list', { name: 'Atividades da semana' }).getByRole('listitem');
 await expect(feitas).toHaveCount(2);
 await expect(feitas.nth(0)).toContainText('Segunda: Academia');
 await expect(feitas.nth(1)).toContainText('Terça: Academia');
 // ADR 024: a ofensiva saiu, e nada fala de falta.
 await expect(page.locator('main')).not.toContainText(/ofensiva|perdido|protegido/i);
 await expect(hoje(page)).toContainText('6 exercícios · cerca de 50 min');
 await expect(hoje(page)).toContainText('Quadríceps, posterior e panturrilha');
 // Desenho r2/01: o cartão Hoje mostra o Frango do estágio atual (o mesmo do Perfil), não miniaturas dos exercícios.
 const frango = hoje(page).locator('.ini-arte img');
 await expect(hoje(page).locator('img')).toHaveCount(1);
 await expect(frango).toHaveAttribute('src', /img\/frango\/frango-estagio-2\.webp$/);
 await expect.poll(() => frango.evaluate(e => (e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 await expect(page.getByText('70,0 kg')).toBeVisible();
 await expect(page.getByRole('img', { name: 'Calorias: 1.180 de 2.300' })).toBeVisible();
 await expect(page.getByText('Faltam o lanche e o jantar')).toBeVisible();
 // Saíram (Funções sem lugar): logo, segunda faixa, próxima refeição.
 await expect(page.getByLabel(/Fitnez, ir para o início/)).toHaveCount(0);
 await expect(page.getByText('Próxima refeição')).toHaveCount(0);
});

test('Início: "+" da água soma 500 ml e aparece na Dieta', async ({ page }) => {
 await semear(page);
 const agua = page.locator('.ini-resumo').filter({ hasText: 'Água' });
 await expect(agua).toContainText('1,5 L');
 await page.getByRole('button', { name: 'Adicionar 500 ml de água' }).click();
 await expect(agua).toContainText('2 L de'); // T5.2: água no mesmo formato da Dieta ("2 L", não "2,0 L")
 await page.getByRole('link', { name: /Calorias de hoje/ }).click();
 await expect(page).toHaveURL(/#dieta/);
 // T4: a água da Dieta fica no cartão "Água" (html/r3/01).
 await expect(page.getByRole('region', { name: 'Água' })).toContainText('2 de 2,5 L');
});

test('Início: faixa "Atualização disponível" fica visível, sem "Agora não", e chama a atualização', async ({ page }) => {
 await page.addInitScript(() => {
  const w = window as unknown as { __aplicou: string[] };
  w.__aplicou = [];
  const waiting = { postMessage: (m: { type: string }) => { w.__aplicou.push(m.type); } };
  Object.defineProperty(navigator.serviceWorker, 'register', { value: () => Promise.resolve({ waiting, active: null, installing: null, addEventListener: () => undefined }) });
 });
 await semear(page);
 const faixa = page.getByRole('status').filter({ hasText: 'Atualização disponível' });
 await expect(faixa).toContainText('Leva 2 segundos. Seus dados ficam.');
 await expect(page.getByRole('button', { name: /Agora não|Depois/ })).toHaveCount(0);
 await page.goto('#dieta');
 await page.goto('#inicio');
 await expect(faixa).toBeVisible();
 await faixa.getByRole('button', { name: 'Atualizar', exact: true }).click();
 await expect.poll(() => page.evaluate(() => (window as unknown as { __aplicou: string[] }).__aplicou)).toEqual(['APPLY_UPDATE']);
});

test('Início, dia de descanso: Frango, texto do dono, "Treinar hoje" abre a escolha e o próximo treino', async ({ page }) => {
 await semear(page, 'sabado');
 await expect(page.getByRole('region', { name: 'Sua semana' })).toContainText('4 de 5');
 const cartao = page.getByRole('region', { name: 'Hoje é dia de descanso' });
 await expect(cartao).toContainText('Recuperar também faz parte do plano.');
 await expect(page.getByRole('button', { name: 'Alongar 10 min' })).toHaveCount(0);
 await expect(page.getByRole('link', { name: /Segunda Superior A · 6 exercícios/ })).toBeVisible();
 await expect(page.locator('.ini-resumos')).toHaveCount(0);
 await cartao.getByRole('button', { name: 'Treinar hoje', exact: true }).click();
 const folha = page.getByRole('dialog', { name: 'Treinar hoje' });
 await expect(folha.getByRole('link')).toHaveCount(5);
 await folha.getByRole('link', { name: /^Pernas B/ }).click();
 await expect(page).toHaveURL(/#treino\/PB\/executar\?dia=2025-12-06/);
});

test('Início, dia de atividade fixa: "Fiz a aula" e a sensação do jiu-jitsu', async ({ page }) => {
 await page.clock.install({ time: DATA_QUINTA });
 // A quinta vira jiu-jitsu na rotina (como um backup com essa rotina faria).
 const arquivo = JSON.parse(backupT2('quinta'));
 arquivo.state.settings.sched[3] = { k: 'bjj', gi: true };
 await importar(page, JSON.stringify(arquivo));
 await page.goto('#inicio');
 const aula = page.getByRole('region', { name: 'Jiu-jitsu', exact: true });
 await expect(aula).toContainText('Com kimono');
 await aula.getByRole('button', { name: 'Fiz a aula', exact: true }).click();
 await expect(aula.getByRole('status')).toHaveText('Aula registrada.');
 const sensacao = aula.getByRole('group', { name: 'Como terminou' });
 await sensacao.getByRole('button').nth(2).click();
 await expect(sensacao.getByRole('button').nth(2)).toHaveAttribute('aria-pressed', 'true');
 await expect(page.getByRole('region', { name: 'Sua semana' })).toContainText('3 de 5');
 await expect(page.getByRole('region', { name: 'Sua semana' }).getByRole('list', { name: 'Atividades da semana' }).getByRole('listitem').nth(2)).toContainText('Quinta: Jiu-jitsu');
});

test('Barra de abas flutuante do desenho em todas as abas', async ({ page }) => {
 await semear(page);
 for (const [rota, nome, titulo] of [['#inicio', 'Início', 'Bora, Cauã'], ['#treino', 'Treino', 'Treino'], ['#dieta', 'Dieta', 'Dieta'], ['#evolucao', 'Evolução', 'Evolução'], ['#perfil', 'Perfil', 'Perfil']] as const) {
  await page.goto(rota);
  // T5.9: mede a barra com a aba já aberta (o título dela na tela), não durante o "Abrindo…".
  await expect(page.getByRole('heading', { level: 1, name: titulo, exact: true })).toBeVisible();
  const nav = abas(page);
  await expect(nav).toHaveCSS('border-radius', '32px');
  await expect(nav).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(nav).toHaveCSS('position', 'fixed');
  const caixa = (await nav.boundingBox())!;
  expect(Math.round(caixa.x)).toBe(16);
  expect(Math.round(844 - caixa.y - caixa.height)).toBe(24);
  const ativo = nav.getByRole('link', { name: nome, exact: true });
  await expect(ativo).toHaveAttribute('aria-current', 'page');
  await expect(ativo).toHaveCSS('background-color', 'rgb(236, 234, 254)');
 }
});

test('Boas-vindas: Frango, 3 cartões de opção, nada cortado e "Eu mesmo monto" abre as divisões', async ({ page }) => {
 await page.clock.install({ time: DATA_QUINTA });
 await page.goto('./');
 const bv = page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' });
 await expect(bv).toBeVisible();
 await expect(bv.getByText('Todo mundo começa frango. Eu cresço junto com a sua constância.')).toBeVisible();
 await expect(bv.getByRole('button', { name: /^Montar meu plano/ })).toBeVisible();
 await expect(bv.getByRole('button', { name: /^Eu mesmo monto Escolho os exercícios, séries e dias/ })).toBeVisible();
 await expect(bv.getByRole('button', { name: /^Ver plano de exemplo Explorar o app antes de responder/ })).toBeVisible();
 await expect(bv.getByRole('button', { name: /Usar o plano padrão|Decidir depois/ })).toHaveCount(0);
 await expect(bv.getByText('Seus dados ficam só neste aparelho.')).toBeVisible();
 // Nenhum texto cortado: nada passa da largura da própria caixa nem da tela, e nenhuma caixa esconde texto que sobra.
 const cortados = await bv.evaluate(el => [...el.querySelectorAll('h1, p, span')].filter(n => {
  const s = getComputedStyle(n), r = n.getBoundingClientRect();
  const esconde = s.overflow !== 'visible' || s.textOverflow === 'ellipsis';
  return n.scrollWidth > n.clientWidth + 1 || r.left < 0 || r.right > innerWidth || (esconde && n.scrollHeight > n.clientHeight + 1);
 }).map(n => n.textContent));
 expect(cortados).toEqual([]);
 expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 await bv.getByRole('button', { name: /^Eu mesmo monto/ }).click();
 await expect(page).toHaveURL(/#treino\/divisoes$/);
 await expect(page.getByRole('heading', { name: 'Como você quer dividir seus treinos?' })).toBeVisible();
});

test('Boas-vindas: "Montar meu plano" abre as perguntas e "Voltar" volta para a tela', async ({ page }) => {
 await page.goto('./');
 await page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' }).getByRole('button', { name: /^Montar meu plano/ }).click();
 // T3: as perguntas são as 8 do primeiro acesso v2 (html/r6, ADR 023).
 const wiz = page.locator('.pa[role=dialog]');
 await expect(wiz.getByRole('progressbar', { name: 'Progresso' })).toHaveAttribute('aria-valuetext', 'Pergunta 1 de 8');
 await wiz.getByRole('button', { name: 'Voltar', exact: true }).click();
 await expect(page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' })).toBeVisible();
});

test('Frango sem internet: a imagem vem do cache offline e nada vai para o console', async ({ page, context }) => {
 const erros: string[] = [];
 page.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
 await semear(page, 'sabado');
 // T5.9: só desliga a internet depois do app guardado para uso offline (precache pronto e a página sob o service worker);
 // numa máquina lenta, desligar antes faz o código da aba Treino falhar ao carregar.
 await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
 await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
 await context.setOffline(true);
 await page.goto('#treino');
 await page.goto('#inicio');
 await expect(page.getByRole('heading', { level: 1, name: 'Dia de recarregar' })).toBeVisible();
 // As poses do Frango estão no precache: sem internet o mascote continua na tela, carregado do cache.
 const img = page.locator('.ini-descanso-arte img');
 await expect(img).toBeVisible();
 await expect.poll(() => img.evaluate(e => (e as HTMLImageElement).complete && (e as HTMLImageElement).naturalWidth > 0)).toBe(true);
 expect(erros).toEqual([]);
});
