import type { OnboardingWarning, SafetyAnswer } from '../../domain/onboarding';

/** Perguntas de segurança (mesmos textos no assistente e na folha "Salvar plano" da aba Treino). */
export const SAFETY_TITLE = 'Alguma destas situações vale para você?';
export const SAFETY_HELP = 'Marque todas as que valerem. Essa resposta só ajusta o plano e não é guardada.';
export const SAFETY_OPTIONS: [SafetyAnswer, string][] = [['menor18', 'Tenho menos de 18 anos'], ['gestacao', 'Estou grávida'], ['amamentacao', 'Estou amamentando'], ['condicao', 'Tenho uma condição de saúde (coração, pressão alta, diabetes, rins, lesão ou cirurgia recente, ou outra em acompanhamento)'], ['transtorno', 'Tenho ou já tive transtorno alimentar'], ['nenhum', 'Nenhuma dessas']];

/** T5.5: "Estou grávida" e "Estou amamentando" só aparecem quando o sexo escolhido não é Masculino. */
const SO_SEM_MASCULINO: readonly SafetyAnswer[] = ['gestacao', 'amamentacao'];
export function opcoesDeSaude(sex: unknown): [SafetyAnswer, string][] {
 return sex === 'm' ? SAFETY_OPTIONS.filter(([k]) => !SO_SEM_MASCULINO.includes(k)) : SAFETY_OPTIONS;
}
/** Ao escolher Masculino, tira grávida e amamentando das respostas (marcadas antes, ao voltar uma pergunta). */
export function saudeParaOSexo(selected: SafetyAnswer[], sex: unknown): SafetyAnswer[] {
 return sex === 'm' ? selected.filter(k => !SO_SEM_MASCULINO.includes(k)) : selected;
}

export function toggleSafetyAnswer(selected: SafetyAnswer[], option: SafetyAnswer): SafetyAnswer[] {
 const has = selected.includes(option);
 if (option === 'nenhum') return has ? [] : ['nenhum'];
 return has ? selected.filter(value => value !== option) : [...selected.filter(value => value !== 'nenhum'), option];
}

export const WARN: Record<OnboardingWarning, string> = {
 menor18: 'Para quem tem menos de 18 anos, o app monta só um treino leve e não calcula metas de dieta. Converse com um médico ou nutricionista, e treine com orientação de um educador físico.',
 gestacao: 'Na gravidez e na amamentação, o app não calcula metas de dieta. Peça ao seu médico liberação para o treino e procure um nutricionista.',
 // ADR 012: textos aprovados em conteudo-revisao-10-perfis.md (seção 4) e conteudo-adr-012-textos.md (item 2).
 amamentacao: 'Durante a amamentação, o app monta um começo leve e não calcula metas de dieta, porque a amamentação muda quanto você precisa comer e beber. Antes de começar, peça liberação ao seu médico, principalmente nos primeiros meses depois do parto, e procure um nutricionista. Beba água antes e depois do treino.',
 condicao: 'Com uma condição de saúde, o app monta um começo leve, com esforço longe do limite, e não calcula metas de dieta. Antes de começar, peça liberação ao seu médico e procure um nutricionista. Durante o esforço, não prenda a respiração.',
 transtorno: 'O app não vai calcular calorias nem sugerir déficit. Se quiser apoio com alimentação, procure um nutricionista ou psicólogo.',
 // Textos aprovados em docs/handoffs/conteudo-revisao-10-perfis.md, seção 4.
 idade60: 'A partir dos 60 anos, o app monta um começo mais leve, com exercícios mais estáveis. Se tiver alguma condição de saúde ou estiver parado há muito tempo, converse com seu médico antes de começar.',
 'duracao-reduzida': 'Para quem está começando, o app montou treinos de 45 a 60 minutos. Depois de algumas semanas, você pode acrescentar exercícios em Treinos.',
 'sem-dados': 'Sem idade, altura e peso, usamos metas de exemplo. Você pode informar depois em Perfil.',
 'imc-baixo': 'Seu peso já está baixo para sua altura, então o app não sugere déficit de calorias. Converse com um nutricionista.',
 'imc-alto-massa': 'O app sugere manter as calorias por enquanto. Um nutricionista pode ajustar sua meta.',
 'semana-cheia': 'Sua semana já tem muita atividade. O app montou 2 treinos curtos de musculação, que ficam em Treinos, fora da rotina, para quando der. Descanse pelo menos 1 dia.',
 // ADR 015: sugestão, não bloqueia.
 'tres-dias': 'Com 2 dias por semana o volume fica no mínimo para quem já treina. Se der, um terceiro dia melhora o resultado; você pode refazer o assistente quando quiser.',
};
// ADR 012: plano não gerado. Gestação: conteudo-revisao-10-perfis.md (seção 4); menos de 14 anos: conteudo-adr-012-textos.md (item 1).
export const BLOCKED_TITLE = 'Ainda não dá para montar seu plano';
export const BLOCKED: Record<'gestacao' | 'menor14', string> = {
 gestacao: 'Na gravidez, o treino muda a cada fase e precisa de acompanhamento. Por isso o app não monta um plano nem calcula metas de dieta. Converse com seu médico e, com a liberação dele, procure um educador físico. O plano de exemplo do app também não foi feito para a gravidez.',
 menor14: 'Abaixo dos 14 anos, o treino precisa de orientação de perto, de um adulto e de um professor de educação física. Por isso o app não monta um plano nem calcula metas de dieta. Converse com seus pais ou responsáveis antes de começar a treinar.',
};
export const CLEARANCE_TEXT = 'Meu médico me liberou para fazer musculação.';
// Textos: docs/handoffs/conteudo-assistente-inicio.md, seção 10 (iguais aos do assistente antigo; o primeiro acesso v2 usa os mesmos).
export const AVISO_FIXO = 'As metas são estimativas e o plano é uma sugestão geral. O app não substitui nutricionista, médico ou educador físico.';
export const DOR = 'Dor acima de 4 em 10, que dura mais de 2 semanas ou vem com formigamento ou perda de força: pare o exercício e procure um fisioterapeuta ou médico.';
