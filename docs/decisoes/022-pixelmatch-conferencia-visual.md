# 022. pixelmatch na conferência visual do redesenho v2

05/12/2026. Branch `redesenho-v2`, rodada T1.

## Decisão

- Entra `pixelmatch` 7.2.0 como dependência de desenvolvimento (versão fixa). Licença ISC. Traz `pngjs` 7.0.0 (MIT), que o teste não usa. Nada disso vai para o app: só o teste `tests/visual/*.spec.ts` usa o pixelmatch.
- O teste visual abre cada tela com o estado de `tests/fixtures/desenho/<rodada>.ts` (Playwright, 390 de largura, escala 2, tema claro), compara a captura com `docs/redesenho/telas/rN/<tela>.webp` e falha acima de 8% de pixels diferentes (limiar de cor 0,1 do pixelmatch). A imagem de diferença fica em `docs/handoffs/v2/diff/`.
- A referência WebP é decodificada no próprio Chromium (canvas), para não precisar de outra biblioteca de imagem. A imagem de diferença também é gravada pelo canvas, em PNG.

## Alternativas

- `toHaveScreenshot` do Playwright: compara com capturas do próprio app, não com o desenho.
- Ler as imagens com `pngjs` ou `sharp`: o `pngjs` não lê WebP, e o `sharp` é uma dependência nativa pesada. O Chromium do teste já lê WebP.
