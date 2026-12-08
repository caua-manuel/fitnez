# Relatório da T5.3 (acabamento)

Branch `redesenho-v2`, a partir da tag `v2-t5.2-ok`. A tag desta rodada, `v2-t5.3-ok`, existe só neste computador. Nada foi enviado: sem push, sem publicação, sem merge na `main`.

## Resumo

As 4 respostas e os 3 acabamentos estão feitos, e cada item tem teste.

| Verificação | Resultado |
|---|---|
| Unidade | 1.613 passam |
| Playwright inteiro (ponta a ponta e visual) | Tudo passa. Os 3 pulados são os mesmos de antes, os lembretes. Os 6 testes que quebraram com as regras novas foram reescritos e passam (tabela abaixo) |
| `npm run test:v2` | 94 passam |
| Diferença visual | As 31 telas abaixo de 8%. A maior é a Pergunta 8, com 7,1% |
| Peso do app | Todos dentro do limite, e nenhum limite mudou |

## O que mudou, item por item

| Item | Como ficou | Testes |
|---|---|---|
| 1. Semana sem domingo | Com 4 dias, jiu-jitsu na quarta e vôlei no sábado: seg Lower A, ter Upper A, qui Lower B, sex Upper B. A divisão escolhe os dias livres primeiro e a ordem A/B se ajusta dentro de cada tipo. Tirei a regra da T5.2 que forçava começar pelo Upper A. A fonte única continua em `src/domain/divisoes.ts` | `t53Acabamento.test.ts` (1) e `v2-t5-3.spec.ts` (teste 1) |
| 2. Meta ajustada | Quando o treino feito muda a meta do dia, a Dieta mostra, embaixo do dia, "Meta ajustada: você fez Lower hoje". Num dia passado, a linha diz "neste dia". Fazer o próprio treino do dia, ou outro do mesmo tipo, não mostra a linha | `t53Acabamento.test.ts` (2) e `v2-t5-3.spec.ts` (testes 1 e 2) |
| 3. Pergunta 8 | "Uma sugestão por refeição, que você pode trocar quando quiser" | `v2-t5-3.spec.ts` (teste 3) |
| 4. O plano começa hoje | Em qualquer dia da semana, "Começa em" mostra "Hoje, dd/mm". "Mudar" ainda oferece "Na próxima segunda" e "Outra data". A data gravada é a segunda desta semana, porque as semanas do plano contam a partir dela. É a mesma regra que o "Começar treino" do Início já usava | `t53Acabamento.test.ts` (4) e `v2-t5-3.spec.ts` (testes 1 e 4) |
| Foto da refeição | A foto só aparece quando combina com o prato. Cada uma das 6 fotos de `public/img/meal` tem a lista do que mostra, conferida foto a foto. O prato precisa ter o alimento principal da foto, e os alimentos principais do prato precisam estar nela. Sem foto que combine, aparece o Frango da refeição. O Lanche de sardinha agora mostra o Frango | `t53Acabamento.test.ts` (acabamentos) e `v2-t5-3.spec.ts` (todas as refeições do cardápio gerado) |
| "Ainda estão em revisão" | "Os valores ainda estão em revisão." | os mesmos |
| "Comi isso" | Com uma opção só, o botão diz "Comi isso". "Comi esta opção" fica só quando há mais de uma | `v2-t5-3.spec.ts` (os dois testes de acabamento) |

### Uma correção a mais, ligada ao item 1

Ao voltar para a regra "dias livres primeiro", reapareceu um caso antigo, que a T5.2 escondia. Com Full body em 3 dias e jiu-jitsu na quarta, o distribuidor punha Full body na segunda e na terça, dois treinos com pernas seguidos.

Agora, quando a semana montada quebra alguma regra de pernas, o app procura outra semana nos dias livres. Entre as que respeitam as regras, ele prefere, nesta ordem:
1. sem treino no domingo;
2. os mesmos dias;
3. o mesmo treino em cada dia;
4. começar mais cedo.

Quando a semana montada já está certa, como no caso do item 1, nada muda. Com Full body, a semana fica seg, qui e sáb.

## Testes antigos reescritos (regra d)

As regras novas mudaram o que alguns testes esperavam. Cada um continua com a mesma verificação:

| Teste | Antes | Agora |
|---|---|---|
| `t52Correcoes.test.ts`, item 1 (3 testes) | Semana começando pelo Upper A. Teste da `semanaNaOrdem` (a função saiu) | Semana seg Lower A, ter Upper A, qui Lower B, sex Upper B. Em cada tipo, o A vem antes do B. As regras de pernas valem nas divisões que o app recomenda. Nenhum treino no domingo |
| `onboarding.test.ts`, "início padrão" | Próxima segunda | A segunda desta semana: o plano começa hoje |
| `v2-t5-2.spec.ts`, teste 1/2/3 | Upper A na segunda | Lower A na segunda. Todas as telas dizem o mesmo treino, e sem "Meta ajustada" ao fazer o treino do dia |
| `v2-t5-1.spec.ts` a e b | "Comi esta opção" com uma opção só | "Comi isso" |
| `v2-t5-1.spec.ts` f e `v2-t3.spec.ts` 1 | Contavam com o plano começando na segunda seguinte | Escolhem "Na próxima segunda" em "Mudar", para continuar testando o plano antes do início |
| `v2-jornada.spec.ts` | "Comi esta opção" | "Comi isso" com uma opção, "Comi esta opção" com mais de uma |

## Diferença visual (limite 8%)

Só duas telas mudaram:
- **Pergunta 8: de 3,9% para 7,1%.** O texto novo ocupa duas linhas, e o desenho ainda diz "Opções A, B e C".
- **Refeição: de 6,4% para 5,0%.**

As outras 29 telas têm os mesmos números da T5.2. As imagens estão em `diff/`.

## Peso do app (gzip)

| Medida | Agora | Limite |
|---|---|---|
| Carga inicial, JS | 165,3 KB | 205 KB |
| Carga inicial, CSS | 16,7 KB | 26 KB |
| Total, JS | 321,8 KB | 340 KB |
| Total, CSS | 38,5 KB | 40 KB |
| Maior pedaço sob demanda | JS 15,3 KB, CSS 3,0 KB | JS 20 KB, CSS 4 KB |

**`npm run check`:** passa na configuração, nos tipos e nos testes de unidade. Para no teste do `server/` ("Worker sem console, logs ou traces"), o mesmo problema de fim de linha do Windows das rodadas anteriores. A pasta `server/` não pode ser mexida. Rodei o build e o `test:v2` à parte, e os dois passaram.

## Jornada do app vazio (`jornada-t5.3/`, 33 fotos)

Mesmo caminho da T5.2. Telas para conferir:

| Foto | O que mostra |
|---|---|
| `09-pergunta-8-dieta.png` | O texto novo da pergunta 8 |
| `10-plano-pronto.png` | seg Lower A, ter Upper A, qui Lower B, sex Upper B, domingo livre, "Começa em Hoje" |
| `11-inicio.png` e `18-treino-concluido.png` | O plano já valendo hoje, com o Lower A |
| `21-refeicao-lanche.png` | "Sardinha com aveia" com o Frango no lugar da foto, "Comi isso" e "ainda estão em revisão" |

## Perguntas para o dono

1. **RIR do Pallof press.** No JSON, o Pallof press (Lower B) não tem RIR. Depois que o plano começa, a aba Treino completa com o RIR da semana: "2 × 10 a 15 · RIR 3". Como agora o plano começa hoje, isso aparece desde o primeiro dia. Não mexi, porque é número de treino. Deixo assim, ou o Pallof fica sem RIR?
2. **Desenho da pergunta 8.** O desenho de referência (html/r2) ainda mostra "Opções A, B e C". Atualizo o desenho de referência para o texto novo?

## Como testar

1. `npm run build` e `npm run preview`. Abra o endereço numa janela anônima estreita ou no celular.
2. Responda as perguntas com 4 dias, jiu-jitsu na quarta e vôlei no sábado. Na pergunta 8, confira o texto novo.
3. No Plano pronto, confira:
   - a semana: seg Lower A, ter Upper A, qui Lower B, sex Upper B;
   - o domingo, livre;
   - "Começa em: Hoje".
4. Toque em "Mudar". A primeira opção é "Hoje"; também aparecem "Na próxima segunda" e "Outra data".
5. Toque em "Começar". Na aba Treino, abra um treino que não é o de hoje (por exemplo, o Upper A numa segunda), faça uma série e conclua.
6. Na Dieta, aparece "Meta ajustada: você fez Upper hoje".
7. Abra o Lanche e confira:
   - sem foto que combine, aparece o Frango;
   - o botão diz "Comi isso";
   - o texto final diz "Os valores ainda estão em revisão."
