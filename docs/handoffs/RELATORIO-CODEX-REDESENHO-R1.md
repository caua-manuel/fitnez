# R1 · Treino em andamento — aguardando decisão

A R0 está concluída na tag `redesenho-r0-ok`. A implementação da R1 está pausada antes de alterar o domínio ou as telas. As seis referências visuais foram conferidas.

## Plano da R1

1. Escrever os testes vermelhos e implementar as funções puras da sessão.
2. Registrar a ADR 019 e validar os campos opcionais, os backups e os cálculos existentes.
3. Implementar Execução, menu da série, Lista, Descanso, Concluir, Cancelar, Concluído e a barra de treino aberto.
4. Cobrir os fluxos no Playwright, conferir 390×844 nos dois temas e comparar com as seis referências.
5. Rodar as verificações, registrar as diferenças e criar a tag da R1.

## Decisões necessárias

- **Teste do rodapé.** `entrega-a-executar.spec.ts:213` exige que o descanso ocupe um rodapé de até 25% da altura e que os campos e Adicionar série permaneçam acessíveis na mesma tela. Esse teste passou na R0. A seção 9 da R1 põe o Descanso em tela inteira. Recomendo verificar os mesmos alvos de toque, rolagem horizontal, foco e acesso aos campos e à ação de adicionar série, distribuindo essas verificações entre Descanso e Execução. A restrição de 25% perde o sentido quando a faixa deixa de existir.
- **Descanso sem tempo definido.** Hoje o app oferece o campo de segundos com Iniciar e Pular. A R1 define 90 s para esse caso e não localiza o campo. Recomendo usar os 90 s como valor inicial na tela de Descanso e manter ali a opção de editar os segundos.
- **Fim do descanso.** A seção 5 diz que o fim do tempo abre a Execução. A seção 9 diz que o anel chega a `0:00` e a pessoa decide quando voltar. Recomendo a regra da seção 9. O próximo exercício fica preparado e abre quando a pessoa tocar em Começar série agora.

**Aprova adaptar o teste às duas telas, manter a edição de segundos no Descanso e deixar a pessoa avançar ao tocar no botão após o cronômetro zerar?**

## Para o dono apagar

Nenhum arquivo da R1 nesta etapa.
