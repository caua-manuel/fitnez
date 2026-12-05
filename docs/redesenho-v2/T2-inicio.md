# T2 · Início e correções da R1

Pré-requisito: `v2-t1-ok` aprovado pelo dono.

Telas: `r2/01-Inicio`, `r2/02-InicioDescanso` e `r2/03-BoasVindas`. Método do `PLANO.md`: cada uma nasce do HTML. A tela antiga do Início **sai inteira**.

## 1. Correções da R1 vistas no navegador do dono

Siga a seção 0 de `docs/redesenho/R2-inicio-e-treino.md`, os itens 1 a 4:
1. a barra do treino aberto cobria conteúdo;
2. o Início e a barra se contradiziam;
3. textos que saíram do desenho na Execução;
4. o botão "Concluir série" fixo no rodapé.

Cada item ganha um teste e2e.

## 2. Ofensiva

Siga a seção 1 da R2 antiga (regras, escudo e testes). Pode consultar `git show codex/redesenho:src/domain/ofensiva.ts`, mas reescreva com os testes listados lá.

## 3. Início, dia de treino (`r2/01-Inicio`)

Igual ao HTML, e **só o que está no HTML**:
- data;
- "Bora, <nome>";
- pílula da ofensiva;
- faixa "Atualização disponível" (sempre visível enquanto houver atualização; sem "Agora não");
- semana em bolinhas com os estados da ofensiva;
- cartão Hoje: nome, "N exercícios · cerca de N min", grupos trabalhados, **3 ilustrações reais**, "Começar treino" ou "Continuar treino";
- cartões Peso, Água (+ 500 ml) e Calorias.

Detalhes do comportamento: seção 2 da R2 antiga.

**Saem, e vão para "Funções sem lugar" (pergunte ao dono):**
- a segunda faixa de semana;
- "Próxima refeição" (o cartão Calorias já leva à Dieta);
- o logo no topo;
- "Seu plano começa em N dias";
- "Adicionar à tela de início";
- os outros itens antigos.

Dia de atividade fixa: o cartão Hoje mostra a atividade e "Fiz a aula" (com a sensação do jiu-jitsu que já existe), no mesmo estilo de cartão.

Antes da data de início do plano, o cartão Hoje mostra o primeiro treino com "Começar o plano hoje". Como o desenho não tem esse caso, use o mesmo cartão e mude só o texto do botão.

## 4. Início, dia de descanso (`r2/02-InicioDescanso`)

Igual ao HTML, com o texto "Recuperar também faz parte do plano. Sua ofensiva continua." (decisão do dono). Sem o botão "Alongar 10 min". O botão "Treinar hoje" abre a escolha de treino.

## 5. Boas-vindas (`r2/03-BoasVindas`)

Igual ao HTML: Frango acenando, as frases e **3 cartões de opção com ícone e subtítulo**: "Montar meu plano" (T3), "Eu mesmo monto" (abre `#treino/divisoes`, da T1) e "Ver plano de exemplo" (a demonstração). Sem "Usar o plano padrão" e sem "Decidir depois": liste em "Funções sem lugar". Nenhum texto pode ficar cortado.

## 6. Barra de abas

A barra flutuante do HTML vale para o app inteiro: cartão branco, raio de 32px, item ativo em `brand-soft` e os ícones do desenho.

## 7. Dados de teste e conferência

Use `tests/fixtures/desenho/t2.ts`: Cauã, quinta-feira 4 de dezembro, ofensiva 12, Pernas A, peso 70,0 kg, água 1,4 de 2,5 L, 1.180 de 2.300 kcal, e um sábado de descanso com ofensiva 13. Rode o teste visual das 3 telas.

Tag: `v2-t2-ok`. **Pare e espere o dono.**
