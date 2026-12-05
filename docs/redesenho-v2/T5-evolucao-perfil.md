# T5 · Evolução, Frango, Recordes e Perfil

Pré-requisito: `v2-t4-ok` aprovado pelo dono.

Telas: `r4/01-Evolucao`, `r4/02-EvolucaoFrango`, `r4/03-Recordes` e `r4/04-Perfil`. **Quatro telas novas a partir do HTML.** As telas antigas saem.

## Comportamento

Siga `docs/redesenho/R4-evolucao-perfil.md`, com estas mudanças:
- **Estágios do Frango e ofensiva:** use `frango.ts` (reescrito com teste) e `ofensiva.ts` (T2).
- **Evolução:** só o que está no HTML. Medidas, outros gráficos e volume vão para "Funções sem lugar". O dono decide se entram numa tela "Mais dados".
- **Perfil:** igual ao HTML, de ponta a ponta: cabeçalho com Frango e ofensiva, Plano, Lembretes, Aparência, Seus dados e o texto de privacidade. "Eu mesmo monto" e "Refazer meu plano" levam às telas da T1 e da T3. O que não estiver no HTML (data de início, instalar, metas, demonstração, versão) vai para "Funções sem lugar".
- Ao fim, meça o CSS e atualize a ADR 020.

## Dados de teste e conferência

Use `tests/fixtures/desenho/t5.ts` com os números do HTML: 70,0 kg com −1,2 kg em 30 dias, Frango focado na semana 3, ofensiva 12 (maior 21) e os recordes da lista. Rode o teste visual das 4 telas (o Perfil inteiro, 390×1230).

## e2e

Use os testes da R4 antiga, em `v2-t5.spec.ts`.

Tag: `v2-t5-ok`. **Pare e espere o dono.**

## Depois da T5

Escreva `docs/handoffs/v2/RELATORIO-FINAL.md` com:
- as tags;
- o orçamento;
- a diferença visual de cada tela;
- a lista consolidada de "Funções sem lugar" e as respostas do dono;
- como testar (`npm run build` e `npm run preview`).
