# Fitnez: diagnóstico de hábito (Fase 3 da V2)

22/12/2026. Base: [auditoria](fitnez-auditoria.md), entrevista com o dono e leitura do código. Agentes: behavioral-nudge-engine, ux-researcher e personal-growth-mentor.

## Em duas frases

- **Por que não virou hábito:** o Fitnez cobra um plano fixo de quem decide na hora, pede cerca de 70 toques por treino e, quando a vida muda, devolve um zero em vez de ajuda.
- **O único comportamento diário:** abrir a Semana e responder "E hoje?" com 1 toque: **fiz, vou fazer ou hoje não**.

"Hoje não" é resposta completa. Por isso o hábito também existe em dia sem treino.

**Alternativa rejeitada:** registrar refeições. Também é diário, mas vira contagem e cobrança. A comida entra como consulta: o que dá para comer agora.

## O que a entrevista mostrou (ux-researcher)

| Tema | Resposta | Consequência |
| --- | --- | --- |
| Por que parou | O plano não batia, não lembrou, dava trabalho e não ganhava nada | São quatro causas; um lembrete sozinho não resolve |
| Celular no treino | No banco, por perto | Tela para olhar de longe e tocar pouco |
| Quando falta | Decide na hora: cansaço, treino parado há mais tempo e tempo disponível | O app sugere, não agenda |
| Centro do app | A semana inteira, com todas as atividades | A unidade deixa de ser o dia |
| Registro aceito | 1 toque por exercício | Série por série vira opção |
| Comida | Ver as opções da próxima refeição | Calorias saem do Início |
| Medida de 90 dias | 5 atividades por semana, de qualquer tipo, em 9 de cada 12 semanas | Uma conta só, que não zera |
| Lembretes | Antes de treinar, antes de comer e resumo semanal; texto genérico irrita | Sem dado específico, não avisar |

## Ciclo do hábito

| | Dia fora de casa | Dia em casa |
| --- | --- | --- |
| **Gatilho** | Antes da janela de treino que já existe | Na véspera, ao encerrar o dia |
| **Ação mínima** | Aceitar o treino sugerido | Escolher a aula de amanhã ou "amanhã não" |
| **Recompensa** | O que o registro revelou: carga frente à última vez, treino que saiu do atraso | A semana muda na hora e a próxima sugestão se ajusta |
| **Investimento** | Corrigir só o que mudou deixa a próxima carga melhor | Dizer como o corpo está deixa a próxima sugestão melhor |

**A recompensa varia porque os dados variam**, nunca por sorteio. Sem novidade, o app diz só "Anotado".

**O dia em casa é o elo fraco.** Fora de casa o treino já acontece, e o app só precisa não atrapalhar. Em casa, o lembrete não cria horário: a aula precisa estar combinada antes.

## Diagnóstico do mentor (personal-growth-mentor)

- **Meta declarada:** 5 atividades por semana.
- **Gargalo:** o dia em casa. Os dias fora não bastam para chegar a 5.
- **Suposição escondida:** que falta lembrar. Pode ser que falte sono ou espaço no expediente, e aí notificação não resolve.
- **Alavanca:** combinar **uma** aula por semana em dia de casa, na véspera. Só depois pensar na segunda.

## Manter, cortar, esconder, criar

| Manter | Cortar | Esconder | Criar |
| --- | --- | --- | --- |
| "Começar treino" em 1 toque | Ofensiva que zera | Calorias e macros (ficam na Dieta) | Semana com 5 marcas |
| Carga sugerida | "Faltam o café, o almoço…" | Série por série (vira opção) | "E hoje?" com sugestão e motivo |
| Uso sem internet e retomada | "Comi fora" como 0 kcal | Seis caminhos de montar treino (viram um) | 1 toque por exercício |
| Frango, que cresce com semanas cumpridas | "Você completou as 12 semanas" para quem não treinou | Exportar e compartilhar (já no Perfil) | Marcar atividade de ontem |
| Perguntas de segurança | Descanso que toma a tela no modo rápido | | Opções da próxima refeição no Início |

## Semana ruim e volta

- A conta é de **semanas alcançadas nas últimas 12**. Semana de 2 mostra 2. Nada zera.
- Treino perdido vira o primeiro candidato da próxima sugestão, nunca dívida.
- Depois de sumir: "Bom te ver. O último foi Upper A. Quer retomar por ele?" Sem contar os dias fora.
- Ajuste de carga após pausa longa é regra de treino. Fica com quem cuida do conteúdo e com a aprovação do dono.

## Riscos e proteções

| Risco | Proteção |
| --- | --- |
| Treinar exausto ou com dor para fechar 5 | "Hoje não" sempre à vista; cansaço muda a sugestão; nunca exibir "falta só 1" |
| Empilhar atividades num dia para completar | Contar no máximo 1 por dia para a meta e registrar todas (decisão do dono) |
| Passar de 5 | Em 5, encerra: "Semana feita". Sem recorde nem bônus |
| Marcar sem ter feito | "Hoje não" tem o mesmo peso visual de "Fiz" |
| Compensar comida com treino | Nunca juntar os dois na mesma mensagem |
| Reforço de restrição alimentar | Sem calorias no Início; comer fora fica "sem estimativa"; nunca elogiar comer menos ou pular refeição |
| Dormir menos por causa da aula cedo | Só lembrar se foi escolhida na véspera; sem insistência de manhã |

## O que o código impõe

1. **Um toque sozinho não faz a carga subir.** Simulação com `suggestNext` e `placeholderFor`: aceitando sempre a sugestão, 40 kg × 7 se repetiu por 6 sessões. A regra só sobe a carga quando as repetições chegam ao topo da faixa, e a sugestão repete as da última vez. O registro rápido precisa de um "fiz mais" fácil.
2. **O lembrete fica genérico para quem some.** O texto usa dados gravados na última abertura do app. No aviso de comida, se o dia mudou, sobra "Hora de anotar a comida".
3. **O aviso não sabe que você já treinou.** O servidor manda no horário, e o iPhone exige mostrar algo a cada envio. Silenciar precisa acontecer no servidor.
4. **Defeito: o lembrete morre em 60 dias.** O servidor apaga inscrições sem atualização, e o app só atualiza quando a configuração muda. Constatado no código, não reproduzido.

## Contradições

1. **Meta × rotina.** 5 por semana depende de um hábito que ainda não existe. Vale como destino; as 2 primeiras semanas servem para medir o ponto de partida.
2. **Qualquer mistura × cansaço.** A meta premia quantidade, e a decisão é pelo corpo. No conflito, o corpo ganha.
3. **Três lembretes × texto genérico.** Quanto mais avisos, mais difícil manter todos específicos. Começar por um.

## Maior incerteza

Se o que falta em casa é **lembrar** ou **ter horário**. Dá para descobrir antes de programar, com uma nota no celular por 7 noites: "Amanhã: academia, jiu-jitsu, vôlei ou nada?" No dia seguinte, "fui" ou o motivo numa palavra.

- "Esqueci" na maioria: o lembrete vale a construção.
- "Sono" ou "trabalho" na maioria: rever horário e meta primeiro.
