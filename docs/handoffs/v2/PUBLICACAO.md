# Publicação do redesenho v2

O redesenho v2 está publicado no GitHub Pages: **https://caua-manuel.github.io/fitnez/**

| | |
| --- | --- |
| Commit publicado | `d21af5839dba6db497ffbabeed4c0c5fd9d56ee4` (d21af58, tag `v2-t5.9-ok`) |
| Execução | **48885000487**, "Verificações e GitHub Pages": https://github.com/caua-manuel/fitnez/actions/runs/48885000487 |
| Resultado | `verificar-e-construir`: sucesso · `publicar`: sucesso (11/12/2026, 22h01 a 22h26 UTC) |
| Caminho de deploy | O mesmo de sempre: `.github/workflows/pages.yml`, push na `main` |

## Caminho até aqui

| Execução | Commit | Resultado |
| --- | --- | --- |
| 48159354479 | b12da28 (merge do redesenho v2) | Falhou: o `npm run check` rodava o `test:v2` antes de o Chromium ser instalado. |
| 48166732781 | 36a911c (Chromium antes do check) | Falhou: PreviaDivisao 10,6% (quebra de linha diferente no Linux) e folha "Concluir o treino?" a 375 × 667. Ver `RELATORIO-T5.8.md`. |
| 48852378974 | 7df55e2 (T5.8) | Falhou: `v2-t3-1` media o rodapé de Divisões enquanto Montar ainda carregava. Ver `RELATORIO-T5.9.md`. |
| **48885000487** | **d21af58 (T5.9)** | **Passou e publicou.** |

## Conferência do endereço publicado

Feita num Chromium limpo, em 390 × 844, logo depois da publicação.

O pacote servido (`assets/index-BPfsrQjP.js`) é o mesmo da build local de d21af58, com base `/fitnez/`.

1. **Armazenamento vazio → Boas-vindas.** O endereço abre sem `#` e mostra:
   - "Oi! Eu sou o Frango.";
   - "Montar meu plano", "Eu mesmo monto" e "Ver plano de exemplo";
   - o rodapé "Seus dados ficam só neste aparelho." com "Já tenho um backup".

   Nenhum plano de exemplo aparece.

   ![Boas-vindas com o armazenamento vazio](publicacao/boas-vindas-vazio.png)

2. **Com dados de um backup → Início, sem pedir plano.**
   - O backup de teste (`tests/fixtures/desenho/t1.ts`, dados fictícios) foi importado por "Já tenho um backup" → "Confirmar importação" ("Backup importado…").
   - Ao abrir o endereço de novo, e de novo depois de recarregar, o app vai direto para o Início: "Bora!", o treino de hoje (Superior B), a água e as calorias.
   - Em nenhum momento aparece "Montar meu plano".

   ![Início com os dados do backup](publicacao/inicio-com-backup.png)

## Fora dos commits

Ficaram fora, como pedido:
- `docs/handoffs/RELATORIO-CODEX-PUSH.md`;
- os PNGs de `docs/antes-depois/depois/`;
- os `docs/handoffs/v2/diff/*-resultado.json`. Mudou a quebra de linha e, no `t1` e no `t5`, também um número regenerado pelos testes. No `t1`, a PreviaDivisao foi de 1,6% para 1,7% depois da correção da T5.8; no `t5`, o Perfil foi de 5,9% para 5,6%, com a build `/fitnez/` e a configuração de push;
- o `docs/handoffs/v2/diff/t5-Perfil.png`, regenerado pelo teste com a build `/fitnez/`.

## T5.10: o Frango no Início e também sem internet (15/12/2026)

- Commit `b6576a5`, tag `v2-t5.10-ok`.
- Execução 49636721093 do GitHub Actions: https://github.com/caua-manuel/fitnez/actions/runs/49636721093. Os jobs "verificar-e-construir" e "publicar" passaram.
- Relatório: [RELATORIO-T5.10.md](RELATORIO-T5.10.md).

Conferência no endereço publicado, https://caua-manuel.github.io/fitnez/, num navegador limpo:

- O arquivo principal no ar (`assets/index-BtQrvaCM.js`) é o mesmo da build local.
- O `sw.js` publicado inclui as poses do Frango no precache.
- Com o backup de teste importado, o cartão "Hoje" do Início mostra o `frango-estagio-2`, carregado.
- Sem internet, depois de recarregar, o Frango continua no cartão, vindo do cache.

![Início publicado](publicacao/t5.10-inicio.png)
