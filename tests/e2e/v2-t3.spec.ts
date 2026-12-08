// T3 do redesenho v2 (docs/redesenho-v2/T3-primeiro-acesso.md e R6): as 8 perguntas e o Plano pronto com as divisões do dono.
// O primeiro teste é o que falhou na primeira tentativa: 4 dias + jiu-jitsu → "Upper / Lower + esporte", com os números do JSON.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { DATA_T3, responderT3 } from '../fixtures/desenho/t3';

test.use({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });

interface ExJson { nome: string; series: string; reps: string | null; rir: string | null }
const divisoes = JSON.parse(readFileSync(new URL('../../src/data/divisoes-padrao.json', import.meta.url), 'utf8')) as { divisoes: { id: string; nome: string; treinos: { nome: string; ex: ExJson[] }[] }[] };
const ULE = divisoes.divisoes.find(d => d.id === 'upper-lower-esporte')!;
/** O texto do Detalhe para séries e repetições do JSON ("2 × 5 a 8 · RIR 2"). */
const prescricao = (e: ExJson) => `${e.reps ? `${e.series} × ${e.reps.replace(/(\d)\s*[–-]\s*(\d)/, '$1 a $2')}` : `${e.series} séries`}${e.rir ? ` · RIR ${e.rir}` : ''}`;

const continuar = (page: Page) => page.getByRole('button', { name: 'Continuar', exact: true }).click();
const titulo = (page: Page, t: string) => expect(page.getByRole('heading', { level: 1, name: t, exact: true })).toBeVisible();

async function abrir(page: Page) {
 await page.clock.install({ time: DATA_T3 });
 await page.goto('./');
 await page.getByRole('button', { name: /^Montar meu plano/ }).click();
 await titulo(page, 'Qual é o seu objetivo?');
}

/** Caminho curto: responde cada pergunta com o mínimo, com os ajustes de `op`; termina pulando a Q8. */
async function responder(page: Page, op: { dias?: string; jiu?: string | null; local?: string; idade?: string; seguranca?: string[]; aparelho?: string; dores?: 'pular' | 'nao' } = {}) {
 await page.getByRole('radio', { name: /^Recomposição/ }).click(); await continuar(page);
 await page.getByRole('radio', { name: /^Intermediário/ }).click(); await continuar(page);
 await page.getByRole('button', { name: op.dias ?? '4 dias', exact: true }).click();
 await page.getByRole('button', { name: '45–60 min', exact: true }).click();
 const jiu = op.jiu === undefined ? 'quarta' : op.jiu;
 if (jiu) {
  await page.getByRole('button', { name: 'Jiu-jitsu', exact: true }).click();
  await page.getByRole('group', { name: 'Dias de Jiu-jitsu' }).getByRole('button', { name: jiu, exact: true }).click();
 } else await page.getByRole('button', { name: 'Nenhuma', exact: true }).click();
 await continuar(page);
 await page.getByRole('radio', { name: new RegExp(`^${op.local ?? 'Academia'}`) }).click();
 if (op.aparelho) await page.getByRole('button', { name: op.aparelho, exact: true }).click();
 await continuar(page);
 await page.getByLabel('Idade').fill(op.idade ?? '27');
 await page.getByLabel('Peso').fill('71,2');
 await page.getByLabel('Altura').fill('1,78');
 await continuar(page);
 await titulo(page, 'Alguma dessas se aplica a você?');
 for (const s of op.seguranca ?? ['Nenhuma dessas']) await page.getByRole('checkbox', { name: new RegExp(`^${s}`) }).click();
 await continuar(page);
 await titulo(page, 'Sente dor em algum lugar?');
 if (op.dores === 'pular') await page.getByRole('button', { name: 'Pular', exact: true }).click();
 else { await page.getByRole('checkbox', { name: 'Não sinto dor' }).click(); await continuar(page); }
 await titulo(page, 'E a dieta?');
 await page.getByRole('button', { name: 'Pular', exact: true }).click();
}

async function treinoDaAba(page: Page, nome: string) {
 await page.goto('#treino');
 await page.locator('.tm-card-link').filter({ hasText: nome }).first().click();
 await expect(page.locator('.td-nome').first()).toBeVisible();
}

test('1. 4 dias + jiu-jitsu → "Upper / Lower + esporte"; a aba Treino mostra os treinos da divisão com os números do JSON', async ({ page }) => {
 test.setTimeout(120_000);
 await abrir(page);
 await responderT3(page);
 await expect(page.getByText(ULE.nome, { exact: true })).toBeVisible();
 await expect(page.getByText('4 treinos · 45–60 min', { exact: true })).toBeVisible();
 await expect(page.getByRole('listitem', { name: 'quarta: Jiu' })).toBeVisible();
 await expect(page.getByRole('listitem', { name: 'sábado: Vôlei' })).toBeVisible();
 await expect(page.getByText('Jiu-jitsu e vôlei entram na semana e contam para a ofensiva.', { exact: true })).toBeVisible();
 await expect(page.getByRole('img', { name: 'Frango comemorando' })).toBeVisible();
 await expect(page.getByText(/^4 refeições por dia$/)).toBeVisible();
 // T5.3: o plano começa hoje por padrão; a aba Treino antes do início mostra só os números do JSON (depois do início, a semana do plano completa o RIR), então escolhe a próxima segunda.
 await page.getByRole('button', { name: /^Começa em/ }).click();
 await page.getByRole('radio', { name: /^Na próxima segunda/ }).click();
 await page.getByRole('button', { name: 'Pronto', exact: true }).click();
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 await expect(page.getByText('Plano pronto. Bom treino.').first()).toBeVisible();
 await page.goto('#treino');
 await expect(page.locator('.tm-card-nome')).toHaveText([...ULE.treinos.map(t => t.nome), 'Divisões prontas']);
 for (const t of ULE.treinos) {
  await treinoDaAba(page, t.nome);
  await expect(page.locator('.td-nome')).toHaveText(t.ex.map(e => e.nome));
  await expect(page.locator('.td-presc')).toHaveText(t.ex.map(prescricao));
 }
 // "Ajustar a divisão" (R5) recomenda a mesma divisão, pelas respostas guardadas.
 await page.goto('#treino/divisoes');
 const recomendada = page.getByRole('radio', { name: `${ULE.nome}, ${'4 dias'}` });
 await expect(recomendada).toHaveAttribute('aria-checked', 'true');
 await expect(recomendada.getByText('Combina com suas respostas')).toBeVisible();
});

test('2. 3 dias → Full body', async ({ page }) => {
 test.setTimeout(90_000);
 await abrir(page);
 await responder(page, { dias: '3 dias', jiu: null });
 await titulo(page, 'Seu plano está pronto!');
 await expect(page.getByText('Full body', { exact: true })).toBeVisible();
 await expect(page.getByText('3 treinos · 45–60 min', { exact: true })).toBeVisible();
 await page.getByRole('button', { name: 'Ajustar a divisão', exact: true }).click();
 await expect(page).toHaveURL(/#treino\/divisoes$/);
});

test('3. condição de saúde → o motor de hoje, com os avisos de hoje, a liberação médica e sem o Frango', async ({ page }) => {
 test.setTimeout(90_000);
 await abrir(page);
 await responder(page, { seguranca: ['Tenho uma condição de saúde'] });
 await titulo(page, 'Seu plano está pronto!');
 await expect(page.getByText(/Com uma condição de saúde, o app monta um começo leve/)).toBeVisible();
 await expect(page.getByText('O app não calcula metas de dieta para você. A Dieta mostra valores de exemplo.')).toBeVisible();
 await expect(page.getByText(ULE.nome, { exact: true })).toHaveCount(0);
 await expect(page.getByRole('img', { name: 'Frango comemorando' })).toHaveCount(0);
 await expect(page.getByText('Calorias por dia')).toHaveCount(0);
 const comecar = page.getByRole('button', { name: 'Começar', exact: true });
 await expect(comecar).toBeDisabled();
 await page.getByRole('checkbox', { name: 'Meu médico me liberou para fazer musculação.' }).click();
 await expect(comecar).toBeEnabled();
 await comecar.click();
 await expect(page).toHaveURL(/#inicio$/);
});

test('4. menor de 18 marcado: plano leve com o aviso de hoje; gestação e menos de 14 anos seguem bloqueados', async ({ page }) => {
 test.setTimeout(150_000);
 await abrir(page);
 await responder(page, { seguranca: ['Tenho menos de 18 anos'], idade: '16' });
 await titulo(page, 'Seu plano está pronto!');
 await expect(page.getByText(/Para quem tem menos de 18 anos, o app monta só um treino leve/)).toBeVisible();
 await expect(page.getByText('Calorias por dia')).toHaveCount(0);
 // Volta às perguntas pelo voltar do sistema e troca para gestação.
 await page.goBack();
 await titulo(page, 'E a dieta?');
 await page.getByRole('button', { name: 'Voltar', exact: true }).click();
 await page.getByRole('button', { name: 'Voltar', exact: true }).click();
 await titulo(page, 'Alguma dessas se aplica a você?');
 await page.getByRole('checkbox', { name: /^Tenho menos de 18 anos/ }).click();
 await page.getByRole('checkbox', { name: /^Estou grávida/ }).click();
 await continuar(page);
 await page.getByRole('button', { name: 'Pular', exact: true }).click();
 await page.getByRole('button', { name: 'Pular', exact: true }).click();
 await titulo(page, 'Ainda não dá para montar seu plano');
 await expect(page.getByText(/Na gravidez, o treino muda a cada fase/)).toBeVisible();
 await expect(page.getByRole('button', { name: 'Começar', exact: true })).toHaveCount(0);
 await page.getByRole('button', { name: 'Voltar', exact: true }).click();
 await titulo(page, 'Alguma dessas se aplica a você?');
 await page.getByRole('checkbox', { name: /^Estou grávida/ }).click();
 await page.getByRole('checkbox', { name: 'Nenhuma dessas' }).click();
 await page.getByRole('button', { name: 'Voltar', exact: true }).click();
 await page.getByLabel('Idade').fill('13');
 await continuar(page); await continuar(page);
 await page.getByRole('button', { name: 'Pular', exact: true }).click();
 await page.getByRole('button', { name: 'Pular', exact: true }).click();
 await titulo(page, 'Ainda não dá para montar seu plano');
 await expect(page.getByText(/Abaixo dos 14 anos/)).toBeVisible();
});

test('5. Pular em Q7 e Q8: sem dores e sem cardápio (só as metas de calorias e proteína)', async ({ page }) => {
 test.setTimeout(90_000);
 await abrir(page);
 await responder(page, { dores: 'pular' });
 await titulo(page, 'Seu plano está pronto!');
 await expect(page.getByText('Calorias por dia')).toBeVisible();
 await expect(page.getByText('por dia', { exact: true })).toBeVisible();
 await expect(page.getByText(/refeições, A, B e C/)).toHaveCount(0);
 await expect(page.getByRole('img', { name: 'Frango comemorando' })).toBeVisible();
});

test('6. retomar no meio: fechar o app na Q3 e voltar abre na mesma pergunta, com as respostas', async ({ page }) => {
 test.setTimeout(90_000);
 await abrir(page);
 await page.getByRole('radio', { name: /^Ganhar massa/ }).click(); await continuar(page);
 await page.getByRole('radio', { name: /^Iniciante/ }).click(); await continuar(page);
 await page.getByRole('button', { name: '5 dias', exact: true }).click();
 // Fechar o app = sessão nova (as Boas-vindas só abrem uma vez por sessão).
 await page.evaluate(() => sessionStorage.clear());
 await page.reload();
 await titulo(page, 'Quanto tempo você tem?');
 await expect(page.getByRole('button', { name: '5 dias', exact: true })).toHaveAttribute('aria-pressed', 'true');
 await page.getByRole('button', { name: 'Voltar', exact: true }).click();
 await expect(page.getByRole('radio', { name: /^Iniciante/ })).toHaveAttribute('aria-checked', 'true');
 await page.getByRole('button', { name: 'Voltar', exact: true }).click();
 await expect(page.getByRole('radio', { name: /^Ganhar massa/ })).toHaveAttribute('aria-checked', 'true');
});

test('7. "evitar Leg press" troca o leg press pela alternativa (Hack squat), com os mesmos números', async ({ page }) => {
 test.setTimeout(120_000);
 await abrir(page);
 await responder(page, { aparelho: 'Leg press' });
 await titulo(page, 'Seu plano está pronto!');
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 const lowerA = ULE.treinos.find(t => t.nome === 'Lower A')!;
 await treinoDaAba(page, 'Lower A');
 await expect(page.locator('.td-nome')).toHaveText(lowerA.ex.map(e => (e.nome === 'Leg press' ? 'Hack squat' : e.nome)));
 await expect(page.locator('.td-presc').first()).toHaveText(prescricao(lowerA.ex[0]));
 await treinoDaAba(page, 'Lower B');
 await expect(page.locator('.td-nome').filter({ hasText: /^Leg press$/ })).toHaveCount(0);
});

test('8. Continuar só habilita com a resposta; Q6 "Nenhuma dessas" é exclusiva; Q7 sem Frango', async ({ page }) => {
 test.setTimeout(90_000);
 await abrir(page);
 const botao = page.getByRole('button', { name: 'Continuar', exact: true });
 await expect(botao).toHaveAttribute('aria-disabled', 'true');
 await botao.click({ force: true });
 await expect(page.getByRole('alert')).toHaveText('Escolha um objetivo para continuar.');
 await page.getByRole('radio', { name: /^Perder gordura/ }).click();
 await expect(botao).not.toHaveAttribute('aria-disabled', 'true');
 await expect(page.getByText('1 de 8')).toBeVisible();
 await continuar(page);
 await page.getByRole('radio', { name: /^Nunca treinei/ }).click(); await continuar(page);
 await page.getByRole('button', { name: '2 dias', exact: true }).click();
 await page.getByRole('button', { name: '30–45 min', exact: true }).click();
 await page.getByRole('button', { name: 'Corrida', exact: true }).click();
 await continuar(page);
 await expect(page.getByRole('alert')).toHaveText('Escolha em quais dias faz cada atividade.');
 await page.getByRole('group', { name: 'Dias de Corrida' }).getByRole('button', { name: 'domingo', exact: true }).click();
 await continuar(page);
 await page.getByRole('radio', { name: /^Em casa, sem nada/ }).click(); await continuar(page);
 await page.getByLabel('Idade').fill('30'); await page.getByLabel('Peso').fill('80'); await page.getByLabel('Altura').fill('1,80');
 await continuar(page);
 await page.getByRole('checkbox', { name: /^Estou amamentando/ }).click();
 await page.getByRole('checkbox', { name: 'Nenhuma dessas' }).click();
 await expect(page.getByRole('checkbox', { name: /^Estou amamentando/ })).toHaveAttribute('aria-checked', 'false');
 await expect(page.getByText('Marque todas as que valerem. Essa resposta só ajusta o plano e não é guardada.')).toBeVisible();
 await continuar(page);
 await titulo(page, 'Sente dor em algum lugar?');
 await expect(page.locator('.pa-frango')).toHaveCount(0);
});
