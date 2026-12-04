# R0 · Base visual — aguardando decisão

O ponto de retorno `ponto-seguro-antes-redesenho` aponta para a `main`. O commit `73f0ec2`, em `codex/redesenho`, contém as especificações e referências visuais. R0 e R1 seguem pendentes. A conferência das seis referências da R1 foi feita. As capturas de antes e depois do app ficam pendentes.

## Plano da R0

1. Capturar Início, treino aberto, Dieta e Perfil em 390×844 nos dois temas e conferir foco por teclado.
2. Escrever e rodar os testes da paleta e das 24 poses do Frango.
3. Aplicar a paleta e as formas aprovadas, instalar a Nunito local e atualizar a marca e os ícones.
4. Implementar o Frango, conferir o precache e documentar a base visual em `DESIGN.md`.
5. Repetir as capturas, rodar `npm run check` e registrar o resultado no commit e na tag da R0.

## Decisão necessária

A R0 manda usar `flame` (`#FF8A00`) em `accent-brasa` no claro. A verificação existente de ícones exige pelo menos 3:1. Com a função `contrast()` do app, a mesma checagem falhou em ambos os fundos.

| Fundo claro | Contraste de `#FF8A00` | Mínimo do teste |
| --- | ---: | ---: |
| Página `#F7F6FD` | 2,20:1 | 3:1 |
| Cartão `#FFFFFF` | 2,36:1 | 3:1 |

**Recomendação.** Manter `flame` nos detalhes decorativos e usar o par de âmbar já previsto para `on-warning-soft` nos ícones que precisam de contraste. Os valores são `#7A4300` no claro (7,43:1 na página e 7,98:1 no cartão) e `#FFC98A` no escuro (12,16:1 e 11,09:1). A verificação antiga de formas também exige botão sem pílula e raios do desenho anterior. Recomendo atualizar somente os valores esperados de formas para os da R0, preservando a checagem de cada propriedade.

**Aprova o âmbar de maior contraste nesses ícones e a atualização das expectativas de forma para a R0?**

## Verificações da base atual

- `npm.cmd run check` passou em configuração (21 testes), TypeScript e Vitest (1.457 testes). No Worker, passaram 7 de 8. A verificação de observabilidade procura uma quebra LF em `server/wrangler.toml`, que está com CRLF nesta cópia. A execução parou antes do build. `server/` segue idêntico à `main` no Git.
- `npm.cmd run build` passou separadamente. Carga inicial gzip de 176,4/205 KB de JS e 21,6/26 KB de CSS. Total de 278,2/300 KB de JS e 30,4/32 KB de CSS.
- `git diff --stat main..codex/redesenho` antes deste relatório mostrou 113 arquivos e 4.461 inserções, referentes à documentação e aos recursos do desenho.

## Para o dono apagar

Nenhum item nesta entrega. Os três arquivos da Figtree seguem em uso até a troca de fonte.
