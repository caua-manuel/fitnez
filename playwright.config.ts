import { defineConfig } from '@playwright/test';
import { resolveBasePath } from './scripts/base-path.ts';

// Mesma base do build/preview (VITE_BASE_PATH; padrão /Projeto-Treino/).
const base = resolveBasePath({ VITE_BASE_PATH: process.env.VITE_BASE_PATH });
const port = process.env.E2E_PORT ?? '4173';
const url = `http://127.0.0.1:${port}${base}`;
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

export default defineConfig({
 fullyParallel: false, workers: 1,
 // e2e: os testes de ponta a ponta; visual: a conferência com o desenho do redesenho v2 (ADR 022).
 projects: [{ name: 'e2e', testDir: './tests/e2e' }, { name: 'visual', testDir: './tests/visual' }],
 // No CI uma falha é repetida uma vez; se passar na repetição o teste sai como "flaky" (visível no log e no relatório).
 // O trace e o screenshot da primeira tentativa que falhou ficam em test-results (retain-on-failure).
 retries: process.env.CI ? 1 : 0,
 timeout: 45000, expect: { timeout: 10000 },
 reporter: [['list'], ['html', { open: 'never' }]],
 // Os testes da execução foram escritos para o "série por série"; a lista (issue #27) tem os dela em v2-lista.spec.ts.
 use: { storageState: { cookies: [], origins: [{ origin: new URL(url).origin, localStorage: [{ name: 'treino12:modo-treino', value: 'serie' }, { name: 'treino12:demo:modo-treino', value: 'serie' }] }] }, baseURL: url, browserName: 'chromium', locale: 'pt-BR', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
 webServer: { command: `${npm} run preview -- --port ${port}`, url, reuseExistingServer: true },
});
