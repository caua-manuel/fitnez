// T1 do redesenho v2 (docs/redesenho-v2/T1-treinos.md, seção 6): treinos com autonomia e as 6 divisões do dono.
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { DATA, HOJE, backupDesenho } from '../fixtures/desenho/t1';
import { readDb } from './support/adr011';
import { abrirImportacao } from './support/importacao';

interface ExJson { nome: string; series: string; reps: string | null; rir: string | null; alternativas: string[]; nota?: string }
interface DivJson { id: string; nome: string; treinos: { nome: string; ex: ExJson[] }[] }
const divisoes: DivJson[] = JSON.parse(readFileSync(new URL('../../src/data/divisoes-padrao.json', import.meta.url), 'utf8')).divisoes;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const exato = (s: string) => new RegExp(`^${esc(s)}$`);
/** O texto do Detalhe para séries e repetições do JSON ("2 × 5 a 8", "1–2 × 12 a 15", "2 séries"). */
const prescricao = (e: ExJson) => e.reps ? `${e.series} × ${e.reps.replace(/(\d)\s*[–-]\s*(\d)/, '$1 a $2')}` : `${e.series} séries`;

test.use({ viewport: { width: 390, height: 844 } });

async function semear(page: Page, backup = backupDesenho()) {
 await page.clock.install({ time: DATA });
 await page.goto('#perfil');
 await abrirImportacao(page);
 await page.locator('#backup-file').setInputFiles({ name: 't1-desenho.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText(/Backup importado/)).toBeVisible();
 await page.goto('#treino');
 await expect(page.getByRole('heading', { name: 'Treino', exact: true })).toBeVisible();
}

const cartao = (page: Page, nome: string) => page.locator('.tm-card-link').filter({ has: page.locator('.tm-card-nome', { hasText: exato(nome) }) });
const nomesDosCartoes = (page: Page) => page.locator('.tm-card-link .tm-card-nome');

/** Da Revisão: "Salvar plano" e a folha de segurança. */
async function salvarComSeguranca(page: Page, opcao = 'Nenhuma dessas') {
 await page.getByRole('button', { name: 'Salvar plano', exact: true }).click();
 const folha = page.getByRole('dialog');
 await expect(folha).toBeVisible();
 await folha.getByLabel(opcao, { exact: true }).check();
 await folha.getByRole('button', { name: 'Salvar plano', exact: true }).click();
}

/** Aba Treino → Divisões prontas → a divisão → Usar → Montar (todos) → Semana → Revisão (sem salvar). */
async function ateRevisao(page: Page, div: DivJson) {
 await page.goto('#treino');
 await page.getByRole('link', { name: /Divisões prontas/ }).click();
 await expect(page).toHaveURL(/#treino\/divisoes$/);
 await page.getByRole('radio', { name: new RegExp(`^${esc(div.nome)},`) }).click();
 await page.getByRole('button', { name: `Usar ${div.nome}`, exact: true }).click();
 await expect(page).toHaveURL(/#treino\/montar\/0$/);
 await expect(page.getByRole('heading', { level: 1 })).toContainText(div.treinos[0]!.nome);
 for (let i = 1; i < div.treinos.length; i++) {
  await page.getByRole('link', { name: `Próximo: ${div.treinos[i]!.nome}`, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(div.treinos[i]!.nome);
 }
 await page.getByRole('link', { name: 'Escolher os dias', exact: true }).click();
 await expect(page.getByRole('heading', { name: 'Quando você treina?' })).toBeVisible();
 await page.getByRole('link', { name: 'Revisar plano', exact: true }).click();
 await expect(page.getByRole('heading', { name: div.nome, exact: true })).toBeVisible();
}

async function aplicar(page: Page, div: DivJson) {
 await ateRevisao(page, div);
 await salvarComSeguranca(page);
 await expect(page).toHaveURL(/#treino$/);
 await expect(page.getByText('Plano salvo. Bom treino.').first()).toBeVisible();
}

const ULE = divisoes.find(d => d.id === 'upper-lower-esporte')!;

test('1. as 6 divisões: Usar → Semana → Revisão → Salvar; a aba Treino e o Detalhe mostram os números do JSON', async ({ page }) => {
 test.setTimeout(180_000);
 await semear(page);
 expect(divisoes).toHaveLength(6);
 for (const div of divisoes) {
  await aplicar(page, div);
  await expect(nomesDosCartoes(page)).toHaveText(div.treinos.map(t => t.nome));
  const t = div.treinos[0]!;
  await cartao(page, t.nome).click();
  await expect(page.getByRole('heading', { name: t.nome, exact: true })).toBeVisible();
  const linhas = page.locator('.td-linha');
  await expect(linhas).toHaveCount(t.ex.length);
  for (const [i, e] of t.ex.entries()) {
   await expect(linhas.nth(i).locator('.td-nome')).toHaveText(e.nome);
   await expect(linhas.nth(i).locator('.td-presc')).toContainText(prescricao(e));
   if (e.rir) await expect(linhas.nth(i).locator('.td-presc')).toContainText(`RIR ${e.rir}`);
  }
 }
});

test('2. criar minha divisão do zero: 3 treinos, + Core, renomear, 4 exercícios pela Biblioteca, séries e RIR, reordenar e salvar', async ({ page }) => {
 test.setTimeout(120_000);
 await semear(page);
 await page.getByRole('link', { name: 'Criar minha divisão', exact: true }).click();
 await expect(page).toHaveURL(/#treino\/criar$/);
 await expect(page.getByRole('button', { name: /, toque para renomear$/ })).toHaveCount(3);
 await page.getByRole('button', { name: 'Remover Treino C', exact: true }).click();
 await page.getByRole('button', { name: 'Treino A, toque para renomear', exact: true }).click();
 await page.getByRole('dialog').getByLabel('Nome do treino').fill('Peito');
 await page.getByRole('button', { name: 'Salvar nome', exact: true }).click();
 await page.getByRole('button', { name: '+ Core', exact: true }).click();
 await expect(page.getByRole('button', { name: /, toque para renomear$/ })).toHaveCount(3);
 await page.getByRole('link', { name: 'Continuar com 3 treinos', exact: true }).click();
 await expect(page.getByRole('heading', { level: 1 })).toHaveText('Peito');

 await page.getByRole('link', { name: '+ Adicionar exercício', exact: true }).click();
 await expect(page.getByRole('heading', { name: 'Adicionar ao Peito', exact: true })).toBeVisible();
 for (const n of ['Supino reto', 'Supino inclinado', 'Crucifixo', 'Face pull']) await page.getByRole('button', { name: n, exact: true }).click();
 await page.getByRole('button', { name: 'Adicionar 4', exact: true }).click();
 await expect(page).toHaveURL(/#treino\/montar\/0$/);
 await expect(page.locator('.mo-nome')).toHaveText(['Supino reto', 'Supino inclinado', 'Crucifixo', 'Face pull']);

 await page.getByRole('button', { name: /^Supino reto: .*Ajustar séries/ }).click();
 const ajuste = page.getByRole('dialog');
 await ajuste.getByRole('button', { name: 'Mais séries', exact: true }).click();
 await ajuste.getByRole('radio', { name: 'RIR 1', exact: true }).click();
 const [series, reps] = (await ajuste.locator('.v2-contador-valor').allTextContents()).map(s => s.trim());
 await ajuste.getByRole('button', { name: 'Pronto', exact: true }).click();
 await page.getByRole('button', { name: /^Supino inclinado, .*mais opções$/ }).click();
 await page.getByRole('dialog').getByRole('button', { name: 'Mover para cima', exact: true }).click();
 await expect(page.locator('.mo-nome')).toHaveText(['Supino inclinado', 'Supino reto', 'Crucifixo', 'Face pull']);

 // Treino B ainda vazio: a Revisão avisa e não deixa salvar até ele ganhar um exercício.
 await page.getByRole('link', { name: 'Próximo: Treino B', exact: true }).click();
 await page.getByRole('link', { name: 'Próximo: Core', exact: true }).click();
 await page.getByRole('link', { name: 'Escolher os dias', exact: true }).click();
 await page.getByRole('link', { name: 'Revisar plano', exact: true }).click();
 await expect(page.getByText('Treino B ainda não tem exercícios.')).toBeVisible();
 await expect(page.getByRole('button', { name: 'Salvar plano', exact: true })).toBeDisabled();
 await page.getByRole('link', { name: 'Adicionar exercícios', exact: true }).click();
 await expect(page).toHaveURL(/#treino\/montar\/1$/);
 await page.getByRole('link', { name: '+ Adicionar exercício', exact: true }).click();
 await page.getByRole('button', { name: 'Barra fixa', exact: true }).click();
 await page.getByRole('button', { name: 'Adicionar 1', exact: true }).click();
 await expect(page.locator('.mo-nome')).toHaveText(['Barra fixa']);
 await page.goto('#treino/revisar');
 await salvarComSeguranca(page);
 await expect(page).toHaveURL(/#treino$/);
 await expect(nomesDosCartoes(page)).toHaveText(['Peito', 'Treino B', 'Core']);
 await cartao(page, 'Peito').click();
 await expect(page.locator('.td-nome')).toHaveText(['Supino inclinado', 'Supino reto', 'Crucifixo', 'Face pull']);
 await expect(page.locator('.td-linha').nth(1).locator('.td-presc')).toHaveText(`${series} × ${reps!.replace('–', ' a ')} · RIR 1`);
});

test('3. editar um treino salvo: trocar (a alternativa do JSON primeiro), remover, salvar; o Detalhe muda', async ({ page }) => {
 test.setTimeout(120_000);
 await semear(page);
 await aplicar(page, ULE);
 await cartao(page, 'Lower A').click();
 await page.getByRole('link', { name: 'Editar', exact: true }).click();
 await expect(page.getByLabel('Nome do treino')).toHaveValue('Lower A');
 await page.getByRole('button', { name: 'Leg press: mais opções', exact: true }).click();
 await page.getByRole('dialog').getByRole('button', { name: 'Trocar exercício', exact: true }).click();
 const troca = page.getByRole('dialog', { name: 'Trocar Leg press' });
 await expect(troca.locator('.ft-nome').first()).toHaveText('Hack squat');
 await troca.locator('.ft-opcao').first().click();
 await page.getByRole('button', { name: 'Remover Cadeira extensora', exact: true }).click();
 await page.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(page.getByRole('heading', { name: 'Lower A', exact: true })).toBeVisible();
 await expect(page.locator('.td-nome').first()).toHaveText('Hack squat');
 await expect(page.locator('.td-nome').filter({ hasText: exato('Leg press') })).toHaveCount(0);
 await expect(page.locator('.td-nome').filter({ hasText: exato('Cadeira extensora') })).toHaveCount(0);
});

test('4. duplicar e apagar um treino; o histórico continua', async ({ page }) => {
 await semear(page);
 await page.getByRole('button', { name: 'Mais opções de Superior A', exact: true }).click();
 await page.getByRole('dialog').getByRole('button', { name: 'Duplicar', exact: true }).click();
 await expect(cartao(page, 'Superior A (cópia)')).toBeVisible();
 await page.getByRole('button', { name: 'Mais opções de Superior A (cópia)', exact: true }).click();
 await page.getByRole('dialog').getByRole('button', { name: 'Apagar', exact: true }).click();
 await page.getByRole('button', { name: 'Apagar treino', exact: true }).click();
 await expect(cartao(page, 'Superior A (cópia)')).toHaveCount(0);
 await page.getByRole('button', { name: 'Mais opções de Superior A', exact: true }).click();
 await page.getByRole('dialog').getByRole('button', { name: 'Apagar', exact: true }).click();
 await page.getByRole('button', { name: 'Apagar treino', exact: true }).click();
 await expect(cartao(page, 'Superior A')).toHaveCount(0);
 await expect(nomesDosCartoes(page)).toHaveText(['Pernas A', 'Pernas B', 'Superior B']);
 const db = await readDb(page);
 expect(db.catalog.plan.sess.SA).toBeUndefined();
 expect(db.history.days['2026-11-30'].workouts.SA.status).toBe('done');
});

test('5. criar um exercício novo na Biblioteca e usá-lo num treino', async ({ page }) => {
 await semear(page);
 await page.goto('#treino/PA/editar');
 await expect(page.getByLabel('Nome do treino')).toHaveValue('Pernas A');
 await page.getByRole('link', { name: '+ Adicionar exercício', exact: true }).click();
 await expect(page.getByRole('heading', { name: 'Adicionar ao Pernas A', exact: true })).toBeVisible();
 await page.getByRole('button', { name: 'Criar exercício', exact: true }).click();
 const folha = page.getByRole('dialog', { name: 'Criar exercício' });
 await folha.getByLabel('Nome do exercício').fill('Abdominal no banco');
 await folha.getByRole('radio', { name: 'Core', exact: true }).click();
 await folha.getByRole('button', { name: 'Criar e marcar', exact: true }).click();
 await page.getByRole('button', { name: 'Adicionar 1', exact: true }).click();
 await expect(page.getByRole('button', { name: 'Abdominal no banco: mais opções', exact: true })).toBeVisible();
 await page.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(page.getByRole('heading', { name: 'Pernas A', exact: true })).toBeVisible();
 await expect(page.locator('.td-nome').last()).toHaveText('Abdominal no banco');
 const db = await readDb(page);
 const novo = Object.values(db.catalog.plan.ex as Record<string, { n: string; g?: string }>).find(e => e.n === 'Abdominal no banco');
 expect(novo?.g).toBe('core');
});

test('6. folha de segurança: "Nenhuma dessas" salva; "Estou grávida" segue o bloqueio de hoje', async ({ page }) => {
 await semear(page);
 await ateRevisao(page, ULE);
 await page.getByRole('button', { name: 'Salvar plano', exact: true }).click();
 const folha = page.getByRole('dialog');
 await folha.getByLabel('Estou grávida', { exact: true }).check();
 await expect(folha.getByRole('alert')).toContainText('Ainda não dá para montar seu plano');
 await expect(folha.getByRole('button', { name: 'Salvar plano', exact: true })).toBeDisabled();
 await folha.getByRole('button', { name: 'Cancelar', exact: true }).click();
 expect((await readDb(page)).catalog.plan.sess.PA.name).toBe('Pernas A');
 await salvarComSeguranca(page);
 await expect(page).toHaveURL(/#treino$/);
 await expect(nomesDosCartoes(page)).toHaveText(ULE.treinos.map(t => t.nome));
});

test('7. desfazer depois de salvar restaura o plano anterior', async ({ page }) => {
 await semear(page);
 await aplicar(page, ULE);
 await page.getByRole('button', { name: 'Desfazer', exact: true }).click();
 await expect(page.getByText('Plano anterior restaurado.').first()).toBeVisible();
 await expect(nomesDosCartoes(page)).toHaveText(['Pernas A', 'Superior A', 'Pernas B', 'Superior B']);
 expect(Object.keys((await readDb(page)).catalog.plan.sess).sort()).toEqual(['PA', 'PB', 'SA', 'SB']);
});

test('8. "voltar" do navegador e as abas funcionam em todas as telas da rodada', async ({ page }) => {
 await semear(page);
 const url = (re: RegExp) => expect(page).toHaveURL(re);
 await page.getByRole('link', { name: /Divisões prontas/ }).click(); await url(/#treino\/divisoes$/);
 await page.getByRole('link', { name: 'Ver os treinos de Upper / Lower', exact: true }).click(); await url(/#treino\/divisoes\/upper-lower$/);
 await page.goBack(); await url(/#treino\/divisoes$/);
 await page.getByRole('button', { name: `Usar ${ULE.nome}`, exact: true }).click(); await url(/#treino\/montar\/0$/);
 await page.getByRole('link', { name: 'Próximo: Lower A', exact: true }).click(); await url(/#treino\/montar\/1$/);
 await page.getByRole('link', { name: '+ Adicionar exercício', exact: true }).click(); await url(/#treino\/biblioteca\/1$/);
 await page.getByRole('link', { name: 'Fechar', exact: true }).click(); await url(/#treino\/montar\/1$/);
 await page.goBack(); await url(/#treino\/montar\/0$/);
 await page.goBack(); await url(/#treino\/divisoes$/);
 await page.goto('#treino/semana'); await expect(page.getByRole('heading', { name: 'Quando você treina?' })).toBeVisible();
 await page.getByRole('link', { name: 'Revisar plano', exact: true }).click(); await url(/#treino\/revisar$/);
 await page.goBack(); await url(/#treino\/semana$/);
 await page.goto('#treino'); await expect(page.getByRole('heading', { name: 'Treino', exact: true })).toBeVisible();
 await page.getByRole('link', { name: 'Criar minha divisão', exact: true }).click(); await url(/#treino\/criar$/);
 await page.goBack(); await url(/#treino$/);
 await cartao(page, 'Pernas A').click(); await url(/#treino\/PA$/);
 await page.getByRole('link', { name: 'Editar', exact: true }).click(); await url(/#treino\/PA\/editar$/);
 await page.getByRole('link', { name: '+ Adicionar exercício', exact: true }).click(); await url(/#treino\/PA\/biblioteca$/);
 await page.goBack(); await url(/#treino\/PA\/editar$/);
 await page.goBack(); await url(/#treino\/PA$/);
 await page.goBack(); await url(/#treino$/);
 await page.getByRole('link', { name: 'Dieta' }).first().click(); await url(/#dieta/);
 await page.goBack(); await url(/#treino$/);
 await expect(nomesDosCartoes(page).first()).toHaveText('Pernas A');
});

test('9. a execução de um treino da divisão mostra o RIR do exercício e a nota do joelho', async ({ page }) => {
 await semear(page);
 await aplicar(page, ULE);
 await cartao(page, 'Lower B').click();
 await page.getByRole('link', { name: 'Começar treino', exact: true }).click();
 await expect(page).toHaveURL(new RegExp(`executar\\?dia=${HOJE}$`));
 await page.getByRole('button', { name: 'Ver lista do treino', exact: true }).click();
 await page.getByRole('button', { name: /^Step-up baixo/ }).click();
 await expect(page.getByRole('heading', { name: 'Step-up baixo', exact: true })).toBeVisible();
 await expect(page.locator('.r1-nota')).toHaveText('só se o joelho estiver confortável');
 // T2 (R2 seção 0.3): as dicas saíram da tela e moram na folha "Como fazer", seção "Dicas do exercício".
 await page.getByRole('button', { name: 'Como fazer' }).click();
 await expect(page.getByRole('region', { name: 'Dicas do exercício' }).getByText(/2–3 .*ainda sobrando/)).toBeVisible();
});

// ---------- T1.1: correções do dono ----------
test('10. T1.1 a: a Semana mostra o jiu-jitsu das respostas ao lado do dia', async ({ page }) => {
 await semear(page);
 await page.goto('#treino/divisoes');
 await page.getByRole('button', { name: `Usar ${ULE.nome}`, exact: true }).click();
 await page.goto('#treino/semana');
 await expect(page.getByRole('heading', { name: 'Quando você treina?' })).toBeVisible();
 // As respostas do desenho têm jiu-jitsu na quarta e no sábado (índices 2 e 5).
 const dia = (nome: string) => page.locator('.se-dia').filter({ has: page.locator('.se-nome', { hasText: new RegExp(`^${nome}`) }) });
 await expect(dia('Quarta').locator('.se-ativ')).toHaveText('Jiu-jitsu');
 await expect(dia('Sábado').locator('.se-ativ')).toHaveText('Jiu-jitsu');
 await expect(page.locator('.se-ativ')).toHaveCount(2);
 await expect(dia('Segunda').locator('.se-ativ')).toHaveCount(0);
});

test('11. T1.1 b: marcar uma opção da folha de segurança não salva sozinho; "Salvar plano" fica no rodapé da folha', async ({ page }) => {
 await semear(page);
 await ateRevisao(page, ULE);
 await page.getByRole('button', { name: 'Salvar plano', exact: true }).click();
 const folha = page.getByRole('dialog');
 const salvar = folha.getByRole('button', { name: 'Salvar plano', exact: true });
 await expect(salvar).toBeDisabled();
 await folha.getByLabel('Nenhuma dessas', { exact: true }).check();
 await page.waitForTimeout(400);
 await expect(page).toHaveURL(/#treino\/revisar$/);
 await expect(folha).toBeVisible();
 expect((await readDb(page)).catalog.plan.sess.PA?.name).toBe('Pernas A');
 await expect(salvar).toBeEnabled();
 await salvar.click();
 await expect(page).toHaveURL(/#treino$/);
 await expect(nomesDosCartoes(page)).toHaveText(ULE.treinos.map(t => t.nome));
});

test('12. T1.1 c: no Editar, o nome e o RIR ficam separados por espaço ("Supino reto · RIR 2")', async ({ page }) => {
 await semear(page);
 await aplicar(page, ULE);
 await cartao(page, ULE.treinos[0]!.nome).click();
 await page.getByRole('link', { name: 'Editar', exact: true }).click();
 const nome = page.locator('.ve-nome').filter({ hasText: /^Supino reto/ }).first();
 await expect(nome).toHaveText(/^Supino reto\s· RIR \d/);
 // O nome e o RIR são itens de uma linha flex: espaço comum no começo do RIR some na tela; o espaço duro fica.
 expect(await nome.evaluate(e => e.textContent)).toMatch(/^Supino reto · RIR \d/);
 const [fimNome, inicioPonto] = await nome.evaluate(e => {
  const r = document.createRange(), t = e.firstChild!; r.setStart(t, 0); r.setEnd(t, t.textContent!.length);
  const ponto = document.createRange(), s = e.querySelector('.ve-rir')!.firstChild!; ponto.setStart(s, 1); ponto.setEnd(s, 2);
  return [r.getBoundingClientRect().right, ponto.getBoundingClientRect().left];
 });
 expect(inicioPonto - fimNome).toBeGreaterThan(2);
});

test('13. resposta 5: treino de hoje já feito → o botão principal do Detalhe vira "Refazer hoje" e abre a execução', async ({ page }) => {
 const b = JSON.parse(backupDesenho());
 const dias = b.state.history.days;
 dias[HOJE] = { acts: { gym: true }, workouts: { PA: dias['2026-11-26'].workouts.PA }, log: {} };
 await semear(page, JSON.stringify(b));
 await cartao(page, 'Pernas A').click();
 await expect(page.getByRole('link', { name: 'Começar treino', exact: true })).toHaveCount(0);
 await page.getByRole('link', { name: 'Refazer hoje', exact: true }).click();
 await expect(page).toHaveURL(new RegExp(`#treino/PA/executar\\?dia=${HOJE}$`));
});

test('14. resposta 7: tocar num exercício da Biblioteca da aba Treino abre "Como fazer"', async ({ page }) => {
 await semear(page);
 await page.getByRole('button', { name: 'Biblioteca', exact: true }).click();
 await page.getByRole('searchbox').fill('Supino reto');
 await page.getByRole('button', { name: /^Supino reto/ }).first().click();
 const folha = page.getByRole('dialog', { name: 'Como fazer' });
 await expect(folha).toBeVisible();
 await expect(folha).toContainText('Supino reto');
});
