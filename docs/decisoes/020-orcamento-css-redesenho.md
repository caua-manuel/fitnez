# ADR 020 · Orçamento de CSS durante o redesenho

## Decisão

O limite de CSS total passa de 32 KB (32.768 bytes gzip) para 36 KB (36.864 bytes gzip). O CSS inicial segue com limite de 26 KB. Os limites de JavaScript e por chunk continuam os do ADR 011.

Durante o redesenho convivem os estilos das telas novas e os das telas que ainda usam o desenho anterior. A R0 usava 30,6 KB de CSS total. A R1 chegou a 34,4 KB antes da remoção do CSS substituído e ficou em 32.781 bytes após a limpeza e a consolidação. Esse valor ultrapassa o limite anterior em 13 bytes e fica 4.083 bytes abaixo do novo. O CSS inicial da R1 ficou em 20,2 KB nessa medição.

## Revisão

Ao terminar a R4, medir novamente o CSS total do build em gzip. Se o total estiver abaixo de 32 KB, voltar o limite para 32 KB no script e no teste. Cada rodada remove o CSS substituído que deixou de ser usado, seguindo a regra de busca no plano geral.

## Revisão da T1 do redesenho v2 (05/12/2026)

Os limites totais passam para JavaScript 340 KB e CSS 40 KB (gzip). Os limites da carga inicial (205 KB e 26 KB) e por chunk (20 KB e 4 KB) não mudam.

Motivo: as telas novas da aba Treino (src/features/v2/treino e src/ui/v2) entram como chunks sob demanda enquanto as telas antigas continuam no repositório, porque nesta fase nenhum arquivo é apagado. O fluxo de montar o plano (Divisão até Revisão) e a Biblioteca ficaram num chunk próprio para respeitar o limite de 4 KB de CSS por chunk; dividir custa um pouco de compressão no total.

Medição do build da T1: carga inicial JS 182,8 KB e CSS 22,0 KB; total JS 315,9 KB e CSS 36,8 KB.

Revisão: quando a remoção das telas antigas for autorizada, medir de novo e voltar os totais para 300 KB e 36 KB se couber.

## Medição da T5 do redesenho v2 (07/12/2026)

Medição do build com a T5 (Evolução, Evolução do Frango, Recordes e Perfil novos): carga inicial JS 165,0 KB e CSS 16,6 KB; total JS 319,1 KB e CSS 39,3 KB (gzip). Todos dentro dos limites da revisão da T1 (205/26 e 340/40). O maior CSS sob demanda é o do Perfil v2, abaixo de 4 KB.

O CSS total está a 0,7 KB do limite porque as telas antigas ainda vão no build: a Evolução antiga virou "Mais dados da Evolução" (`#evolucao/mais`) e o Perfil antigo virou a seção "Mais" do Perfil novo, até o dono decidir o destino dessas funções (RELATORIO-T5, "Funções sem lugar").

Decisão: os limites não mudam. Próxima revisão: quando o dono decidir sobre "Mais dados da Evolução" e a seção "Mais", tirar o CSS que deixar de ser usado e medir de novo; se o total ficar abaixo de 36 KB, voltar o limite para 36 KB no script e no teste.
