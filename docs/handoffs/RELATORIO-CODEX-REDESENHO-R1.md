# R1 · Treino em andamento

A R0 segue disponível na tag `redesenho-r0-ok`. A R1 inclui Execução, menu das séries, Lista, Descanso, confirmação e cancelamento, Concluído e a barra para retomar o treino. Os campos opcionais e a compatibilidade de backup estão na [ADR 019](../decisoes/019-redesenho-v2-treino-em-andamento.md).

## Conferência visual

Conferi no Chromium em 390×844 a 2x, em tema claro e escuro. Cada imagem mostra a referência aprovada à esquerda e o app à direita, com dados sintéticos. O script [capturas-redesenho-r1.cjs](../../scripts/capturas-redesenho-r1.cjs) reproduz as capturas com o preview aberto. A captura também testa rolagem horizontal e o retorno de foco ao fechar a Lista com Escape.

| Tela | Claro | Escuro |
| --- | --- | --- |
| Execução | [comparação](capturas-redesenho/r1/light-01-Main.png) | [comparação](capturas-redesenho/r1/dark-01-Main.png) |
| Descanso | [comparação](capturas-redesenho/r1/light-02-Descanso.png) | [comparação](capturas-redesenho/r1/dark-02-Descanso.png) |
| Lista | [comparação](capturas-redesenho/r1/light-03-ListaTreino.png) | [comparação](capturas-redesenho/r1/dark-03-ListaTreino.png) |
| Concluir | [comparação](capturas-redesenho/r1/light-04-ConcluirTreino.png) | [comparação](capturas-redesenho/r1/dark-04-ConcluirTreino.png) |
| Concluído | [comparação](capturas-redesenho/r1/light-05-Concluido.png) | [comparação](capturas-redesenho/r1/dark-05-Concluido.png) |
| Barra | [comparação](capturas-redesenho/r1/light-06-BarraAndamento.png) | [comparação](capturas-redesenho/r1/dark-06-BarraAndamento.png) |

A comparação identificou e levou à correção da sobreposição no rodapé da Execução e de um aviso de gravação no Concluído. O build anterior à consolidação está em `.frontend-checks/r1-antes-css/` para comparação local.

As referências fornecidas têm tema claro. Nas comparações do tema escuro, a estrutura foi conferida com a mesma referência e as cores seguem os tokens desse tema. Diferenças que permanecem incluem os casos abaixo.

- **Execução e Lista.** As áreas de toque usam pelo menos 48 px, conforme a especificação, e algumas medidas do HTML eram menores. O cartão ilustrado usa raio de 24 px, conforme o texto da rodada. “Trocar só hoje” some após a primeira série feita, e a Lista inclui o menu de mais opções.
- **Descanso e Concluir.** No Descanso, a próxima série usa os valores sugeridos pelo app. Na confirmação, “Concluir assim mesmo” é a ação principal, como pede a especificação, com o foco inicial em “Voltar e terminar”. Os motivos vêm do registro da sessão.
- **Concluído.** O mascote é o da pose de recorde e os cartões exibem os resultados do treino de exemplo. A faixa exibe o progresso semanal. A ofensiva diária pertence à R2. O nome do treino leva ao detalhe e mantém o estilo do subtítulo.
- **Barra.** O cartão usa o fundo escuro da especificação. O Início e a barra de abas ao redor seguem o desenho da R0. O novo Início faz parte da R2.

## Decidi sozinho

- `entrega-a-executar.spec.ts` e `adr011-academia.spec.ts`. Os testes alcançam Concluir pela Lista e conferem os controles do Descanso em sua tela. Foram mantidas as checagens de foco, alcance, ausência de rolagem horizontal, campos editáveis e persistência. O limite antigo de 25% do rodapé foi retirado com autorização.
- `adr011-academia.spec.ts`. O teste de histórico prepara o rascunho antes de iniciar o descanso e abre o histórico pelo menu da Lista. Confere as cinco sessões, o timer, o retorno de foco e os valores digitados ao voltar à Execução.
- `ondas-hevy.spec.ts`. Os testes consultam o menu da Lista ou da série. Quando há só um recorde, o nome acessível do cartão preserva “Recordes de hoje” e o teste confere o exercício e a carga no cartão visível.
- `hoje-livre-atalhos.spec.ts` e `pendencias-hoje.spec.ts`. A preparação abre o Perfil diretamente para importar os dados sintéticos. Assim, o assistente de primeira abertura não interfere na preparação. O teste do próprio assistente continua abrindo o Início.
- `rascunho-executar.spec.ts`. Abrir a Execução e digitar preservam o rascunho sem gravar uma série. Ao minimizar, a barra recebe os metadados do treino parcial e os valores digitados continuam no rascunho.

## CSS removido

A busca em arquivos `.ts` e `.tsx` do `src` incluiu classes de template strings. Foram preservados os seletores compartilhados ou de uso incerto. O plano geral passou a exigir a mesma limpeza a cada rodada.

| Arquivo fonte | Remoção | Gzip antes | Gzip depois |
| --- | --- | ---: | ---: |
| `src/features/treino/treino.css` | 189 regras e 3 animações sem referência | 7.842 B | 5.422 B |
| `src/ui/styles.css` | 3 seletores de regras agrupadas | 10.918 B | 10.903 B |

A limpeza e a consolidação chegaram a 32.781 bytes. O limite foi atualizado pelo dono para 36.864 bytes, com revisão ao fim da R4 na [ADR 020](../decisoes/020-orcamento-css-redesenho.md). O build final também incorporou os estilos da execução ao módulo de Treino, como antes da R1, e totalizou 31.780 bytes gzip.

| CSS do build | Gzip |
| --- | ---: |
| `index-CM0Hmb7C.css` | 22.737 B |
| `evolucao-DhYaMxkW.css` | 2.740 B |
| `Perfil-BV9-Whz1.css` | 2.090 B |
| `Assistente-BFZB-6vo.css` | 1.327 B |
| `ResumoSemana-B4VMj59Y.css` | 826 B |
| `ManualPlan-Ddi8Njvv.css` | 817 B |
| `Compartilhar-DKniyaXj.css` | 692 B |
| `ComoFazer-DjkrqkVY.css` | 551 B |
| **Total** | **31.780 B** |

## Verificações

- `npm run check`. Configuração (21 testes), TypeScript e Vitest (1.477 testes) passaram. No Worker, 7 passaram e o teste de observabilidade falhou no CRLF de `server/wrangler.toml`, já registrado na R0.
- `npm run build` separado passou. Gzip inicial de 181,8/205 KB de JS e 22,2/26 KB de CSS. Total de 283,5/300 KB de JS e 31,0/36 KB de CSS.
- Playwright passou nos 90 testes das nove suítes de treino verificadas, incluindo os cinco e2e pedidos para a limpeza de CSS e o caso que confere o exercício marcado como “Agora” na Lista durante o descanso.

## Para o dono apagar

Nenhum arquivo novo da R1. A lista dos três arquivos da Figtree está no [relatório da R0](RELATORIO-CODEX-REDESENHO-R0.md).
