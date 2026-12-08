# Relatório da T5.6

Branch `redesenho-v2`, a partir da tag `v2-t5.5-ok`. A tag desta rodada, `v2-t5.6-ok`, existe só neste computador. Nada foi enviado: sem push, sem publicação, sem merge na `main`.

Jornada completa em `docs/handoffs/v2/jornada-t5.6/` (35 telas). Ela começa com o armazenamento vazio, na raiz `/Projeto-Treino/`, sem hash e sem abrir nenhuma rota direto. O teste confere isso antes da primeira captura.

## 1. App vazio abria no Início com o plano de exemplo (erro principal)

**O que acontecia:** as Boas-vindas só apareciam **uma vez por sessão**, e só na rota do Início. O app guardava uma marca de "já ofereci" na sessão do navegador. Por isso o app caía no Início com o plano de exemplo ("Lower" 90 min, Jiu seg/qui, "Lower B (opcional)", "Meta de exemplo" no Perfil) quando:
- a pessoa recarregava a página;
- apagava os dados e continuava na mesma aba;
- abria outra rota (Perfil, Treino, Dieta).

Antes da T5.5, a tela "Instale o app primeiro" ficava na frente e escondia isso. Ela saiu na T5.5, e o erro apareceu.

**Agora:** enquanto não houver plano, o app abre nas Boas-vindas ("Oi! Eu sou o Frango"):
- em qualquer rota;
- a cada abertura, inclusive depois de recarregar ou de apagar os dados;
- já no primeiro quadro, sem o Início piscar antes.

A marca de sessão saiu. "Montar meu plano" segue para as 8 perguntas. "Eu mesmo monto" abre as Divisões prontas. Só as telas de montagem (divisões, criar, montar, biblioteca, semana e revisão) aparecem sem plano; voltar ao Início traz as Boas-vindas de novo.

**O plano de exemplo:** nenhum plano de exemplo é mostrado nem confirmado para quem ainda não montou o plano. Por dentro, o app ainda guarda o catálogo de fábrica no primeiro acesso, porque é dele que saem a biblioteca de exercícios e as divisões prontas. Esse catálogo nunca aparece na tela e é trocado pelo plano da pessoa quando ela termina as perguntas ou a montagem.

**Testes:** `tests/e2e/v2-t5-6.spec.ts`:
- armazenamento vazio, raiz sem hash: Boas-vindas, com foco no título, e "Montar meu plano" leva a "1 de 8";
- as Boas-vindas voltam ao recarregar e em `#inicio`, `#perfil`, `#dieta`, `#evolucao` e `#treino`, mesmo com a marca de sessão antiga;
- "Eu mesmo monto" abre as Divisões, e voltar ao Início traz as Boas-vindas de novo;
- com o plano montado, o app abre no Início.

## Duas coisas que entraram junto, por causa da regra nova

Com as Boas-vindas na frente de tudo, duas situações reais ficariam presas. Corrigi as duas.

1. **Restaurar um backup.** Quem troca de celular, ou instala o app no iPhone (que não vê os dados do Safari), restaurava o backup pelo Perfil. Sem plano, o Perfil não abre mais. As Boas-vindas ganharam, no rodapé, o link **"Já tenho um backup"**. Ele abre uma folha com a mesma prévia e o mesmo "Confirmar importação" do Perfil. Depois de restaurar, o app abre no Início.
2. **Quem já tem dados não fica preso.** Quem usou o app antigo e tocou "Decidir depois" tem histórico, mas a data de início nunca foi confirmada. Pela regra nova, essa pessoa cairia nas Boas-vindas com os próprios dados escondidos. Agora, quem tem qualquer dado (treinos, refeições, medidas, nome ou plano editado) nunca é tratado como "sem plano".

Nenhum formato de dado mudou nesta rodada. Os dois casos têm teste em `v2-t5-6.spec.ts`.

## 3. iPhone: a linha para instalar

Só no Safari do iPhone, fora do app instalado e fora da demonstração, as Boas-vindas mostram, acima do rodapé:

> No iPhone, instale antes de montar o plano para não perder nada · **Ver o passo a passo**

"Ver o passo a passo" abre a mesma folha do Perfil, com os 3 passos do Safari. A linha não bloqueia: "Montar meu plano" continua indo direto para as perguntas. No computador, no Android e no app instalado, a linha não aparece. Os três casos têm teste em `v2-t5-6.spec.ts`.

## Respostas da T5.5

- **2. Data de início:** fica o campo do dia real do começo, como você aprovou.
- **4. "1 série = exercício feito":** fica, como você aprovou.
- **5. Referência da pergunta 6:** atualizei o desenho `docs/redesenho/html/r6/06-Q6Saude.html` (versão para Masculino, sem "Estou grávida" e "Estou amamentando") e gerei de novo a imagem `docs/redesenho/telas/r6/06-Q6Saude.webp`.
  - Para conferir o método, gerei também a imagem do desenho antigo pelo mesmo caminho: ela ficou a 0,6% da imagem original.
  - Pixelmatch da pergunta 6: de **6,2% para 5,0%**.

## Para você decidir

1. **"Já tenho um backup" nas Boas-vindas.** É um link pequeno no rodapé, fora do desenho (o pixelmatch das Boas-vindas foi de 1,7% para 2,0%). Sem ele, quem tem backup não conseguiria restaurar antes de montar um plano novo. Fica assim?
2. **Plano recebido de um amigo.** "Compartilhar plano" fica no Perfil. Sem plano, ele também fica atrás das Boas-vindas, porque a tela mostraria o plano de exemplo para enviar. Quem recebe um plano precisa montar o próprio plano antes de importar. Quer que eu ponha "Tenho um plano de um amigo" nas Boas-vindas, como fiz com o backup?

## Verificações

| Verificação | Resultado |
|---|---|
| Playwright inteiro (ponta a ponta e visual) | **369 passaram, 3 pulados** (os lembretes, como antes), 0 falhas. Na primeira rodada inteira, 86 falharam: eram testes antigos que dependiam do Início ou do Perfil sem plano. Depois de reescritos, rodei a suíte inteira de novo |
| `test:v2` | 112 passam (inclui os 9 novos da T5.6). Antes, um teste da T5.5 falhou duas vezes ali: ele preenchia a carga antes de a série aparecer na tela. Agora espera a série; depois disso passou sozinho e no `test:v2` inteiro |
| Unidade | 1.629 passam |
| Pixelmatch | As 31 telas abaixo de 8% (a maior, 5,9%). Mudaram só a pergunta 6 (6,2% → 5,0%) e as Boas-vindas (1,7% → 2,0%) |
| Peso do app | Carga inicial JS 165,7 de 205 KB e CSS 16,8 de 26 KB. Total JS 323,3 de 340 KB e CSS 38,7 de 40 KB |
| `npm run check` | Para no teste do servidor de notificações (`server/test/worker.test.ts`), como na T5.5: o `server/wrangler.toml` está com quebra de linha do Windows neste computador. Não mexi. Build, unidade e `test:v2` rodei em separado |
| Telas | 390 × 844, claro e escuro: Boas-vindas, linha do iPhone, passo a passo e a folha "Restaurar um backup" |

### Testes antigos reescritos para a regra nova

Nenhum foi apagado ou pulado. Cada um confere o mesmo de antes, pelo caminho que existe agora.

- **Sementes de dados:** 22 arquivos de ponta a ponta, mais `base-ui` e os visuais `t1`, `t2`, `t4` e `t5`, importavam um backup sintético pelo Perfil, a partir do app vazio. Agora usam um ajudante comum, `tests/e2e/support/importacao.ts`: no app vazio, restaura pelo "Já tenho um backup" das Boas-vindas; com dados, pelo Perfil, como antes. O `importBackup` de `support/adr011.ts` também passou a usar esse ajudante.
  - Os 22 arquivos: `dieta-confirma-troca`, `entrega-a-editor`, `entrega-a-evolucao`, `entrega-a-executar`, `entrega-a-inicio`, `entrega-a-treino`, `entrega-b-dieta`, `escala-instalar`, `hoje-livre-atalhos`, `metas-dieta`, `ondas-hevy`, `pendencias-hoje`, `rascunho-executar`, `redesenho-r1`, `resumo-semana`, `v2-t1`, `v2-t2`, `v2-t4`, `v2-t5`, `v2-t5-1`, `v2-t5-2` e `v2-t5-3`.
- **Testes do Perfil e da instalação:** antes abriam o Perfil no app vazio; agora restauram antes um plano sintético sem dados da pessoa.
  - Arquivos: `fase1` (22 testes), `escala-instalar` (7), `instalar-inicio` (6), `instalar-primeiro` (2), `lembretes-push` (1), `adr011-lembrete` (1), `ilustracoes` (4) e o aviso de backup em `recuperacao-erro`.
- **`publicacao.spec.ts`:** os três testes de "Primeira abertura" diziam o contrário da regra nova ("na mesma sessão as Boas-vindas não voltam" e "o plano de exemplo mantém a segunda-feira"). Agora conferem que as Boas-vindas voltam e que o plano de exemplo não aparece nem é confirmado. "Apagar todos os dados" confere o caso desta rodada: depois de apagar, na mesma aba, o Início e o Perfil ficam atrás das Boas-vindas.
- **`recuperacao-erro.spec.ts`:** depois de "Apagar tudo e recomeçar", o Perfil fica atrás das Boas-vindas.
- **`adr011-demo.spec.ts`:**
  - a base do banco real é lida nas Boas-vindas (antes, o teste trocava o tema no Perfil);
  - a espera do modo offline pergunta ao service worker;
  - "com dados, sem demonstração" restaura um backup.
- **`hoje-livre-atalhos.spec.ts`:** as Boas-vindas já vêm na primeira abertura, então o teste recarrega offline e confere que elas e as perguntas abrem a partir do cache.
- **`plano-manual.spec.ts`:** "Criar minha divisão" é tocado nas Divisões prontas (sem plano, a lista do Treino fica atrás das Boas-vindas).
- **`v2-jornada.spec.ts`:** começa na raiz, sem hash, e confere que o armazenamento está vazio.
