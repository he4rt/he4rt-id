# He4rt ID · recomendação ao fim da pesquisa

> **Registro histórico.** Para a situação em 22/12/2026, consulte o [plano das fases 4 a 8](roadmap.md) e as [evidências do piloto](review-rounds.md).

> **Atualização após a pesquisa.** O [EXP-008](../3-step/experiments/EXP-008/README.md) usa Authkestra em processo separado, com duas aplicações e cache HTTPS real em UserInfo. O [guia](../../../apps/id/README.md) explica como reproduzir. O restante do documento preserva a recomendação original.

[Índice](../README.md) · [Comparação](decision-matrix.md) · [Arquitetura](architecture.md) · [Plano de implementação](implementation-plan.md)

**Manter uma conta central e a autorização dentro de cada produto. Adiar a escolha do motor.** O próximo investimento recomendado é um ensaio curto de rotação em UserInfo com Authkestra 0.16.1. Se passar, testar o cadastro iniciado pela Academy em uma cópia do Sycorax só com PostgreSQL. Nenhuma solução atingiu os critérios de piloto integrado ou operação com usuários reais.

## O que está decidido

O He4rt ID autentica e registra quais dados a pessoa pode compartilhar. A Academy e a Conf reconhecem a pessoa por emissor e sujeito, criam suas próprias sessões e resolvem equipes, papéis e permissões localmente. O cadastro pessoal em `id.he4rt.dev` deve funcionar sem equipe. O cadastro de aplicações em `developers.he4rt.dev` fica para depois dos clientes internos. Ambos os endereços são propostas. Ver [ADR-002](decisions/002-conta-e-produtos.md).

## Por que começar por esse ensaio

| Constatação | Confiança e consequência |
| --- | --- |
| [Dois processos disputaram cada código](../3-step/experiments/EXP-002/README.md) em cinco rodadas. Cada uma teve uma emissão, inclusive com recusa de reuso após reinício no último caso. | Alta no adaptador isolado. Já temos uma prova repetível para controlar regressões de persistência. |
| [Clientes independentes](../3-step/experiments/EXP-003/README.md) validaram tokens, mantiveram sessões separadas e isolaram roles. Login e MFA foram simulados no navegador. | Moderada para a integração. Os 33 testes reais do painel confirmam que a jornada atual ainda encaminha a pessoa à criação de equipe. |
| [A configuração atual do starter](../3-step/experiments/EXP-005/README.md) não resolve o adaptador SQLx. A cópia PostgreSQL passou pelo cargo check. | Alta quanto ao conflito observado. A viabilidade do binário e das migrações no derivado permanece aberta. |
| [Os RPs verificaram ambas as assinaturas, mas UserInfo divergiu](../3-step/experiments/EXP-004/README.md). | Alta no cenário reproduzido. A correção pode mudar o custo de manter esse motor. Atacar esse problema primeiro. |
| [Config OP](../3-step/experiments/EXP-006/README.md) passou em documentos ajustados. O plano Basic OP completo segue pendente. | Evidência parcial. Nenhuma declaração de certificação ou de conformidade do produto. |

**Confiança moderada na ordem dos testes.** Os experimentos existentes tornam barato refutar a próxima hipótese. A confiança é insuficiente para apontar o menor custo total. A [matriz](decision-matrix.md) preserva o desconhecido e testa a sensibilidade dos pesos sem produzir uma classificação artificial.

## Melhor objeção e alternativa

Um motor embarcado perde parte da vantagem se a He4rt tiver de manter o armazenamento, a validação dos tokens e as correções de segurança. Por isso a primeira prova deve aceitar access tokens vigentes das duas gerações em ambas as réplicas e recusar os destinados a outro recurso. Exigir interfaces públicas e separação do material de assinatura. Ver [ADR-003](decisions/003-chaves-e-revogacao.md).

Se falhar, priorizar o [Hydra](../2-step/implementations/hydra.md) com login e consentimento no Sycorax. Essa opção separa o protocolo do workspace Rust. O custo adicional inclui operar o serviço, proteger a API administrativa e conciliar sessões. A comparação só muda com evidência equivalente de interação, concorrência, rotação e manutenção. Se operar um serviço à parte for inviável, a [composição Rust](../2-step/implementations/composition.md) é o caminho restante, condicionado à implementação e manutenção da orquestração OIDC. Ver [ADR-001](decisions/001-motor-oidc.md).

Reutilizar pacotes publicados, contratos e testes de comportamento. Evitar importar um servidor por cherry-pick. Para qualquer trecho indispensável, registrar SHA, licença, titular, alterações, testes de regressão e quem acompanha correções. A escolha depende do [inventário da versão adotada](../2-step/repositories.md).

## Pendências e responsáveis propostos

| Antes de | Quem | Decisão que falta e evidência para fechar |
| --- | --- | --- |
| Integrar a Academy | Plataforma e Segurança | Demonstrar sobreposição e audiência em UserInfo. Confirmar a possibilidade de derivado só PostgreSQL, com build, migrations e testes de conta. |
| Aprovar o piloto | Contas, Academy, Conf e Distribuição | Provar MFA real, retorno por aba, consentimento, SSO, erros, rotação e licenças no mesmo conjunto. Validar domínio, origem de passkeys e estratégia de migração dos vínculos. |
| Operar com pessoas reais | Operações, Segurança e produtos | Definir limite de acesso residual, medir suspensão e revogação reais, atribuir plantão, fechar alertas RustSec e esclarecer o perfil de conformidade. |
| Abrir o console | Produto e Privacidade | Decidir correlação por setor, revisão de publicadores, escopos, retirada de acesso e retenção de dados. |

A [primeira entrega](implementation-plan.md) é uma proposta de implementação separada. A pesquisa termina com os testes isolados, os bloqueios e as condições explícitas para reabrir a escolha.
