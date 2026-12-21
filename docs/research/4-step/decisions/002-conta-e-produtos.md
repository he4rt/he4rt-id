# ADR-002 · identidade central, autorização por produto

**Estado após o [EXP-008](../../3-step/experiments/EXP-008/README.md)** — Identity Only implementado localmente em quatro origens HTTPS. Domínios públicos ainda propostos.

## Problema

O mesmo cadastro deve funcionar para a Academy e a Conf. Cada produto precisa decidir se alguém pode publicar conteúdo. A criação obrigatória de equipe impediria uma conta global independente. [REQ-001–002, 005, 007, 014 e 018](../../1-step/requirements-matrix.md).

## Alternativas e evidências

Centralizar papéis acopla mudanças de permissão ao emissor e viola o [escopo](../../1-step/scope.md). Compartilhar um cookie entre subdomínios impede isolar os ciclos de sessão pretendidos. Reutilizar diretamente a navegação do [HOST](../../2-step/implementations/sycorax.md) leva a equipes após MFA, como mostram os [testes do painel](../../3-step/experiments/EXP-003/host/README.md). Os [clientes independentes](../../3-step/experiments/EXP-003/rp/README.md) já demonstraram isolamento com identidade sintética.

## Recomendação

Cadastro e recuperação em `id.he4rt.dev`, com credenciais em accounts. Separar a tentativa de autorização da sessão central. Retomar por referência opaca vinculada ao navegador e à conta autenticada, após conferir validade e fatores. Permitir cadastro direto sem equipe. Cada produto recebe seu próprio código, mantém sessão restrita ao host e usa a chave única `(iss, sub)` para localizar o usuário local. As equipes, roles e decisões de acesso ficam no produto.

Cadastrar clientes internos manualmente. Separar depois o cadastro de aplicações em `developers.he4rt.dev`. Um publicador controla seu cadastro de cliente, sem acesso à administração do ID. Aprovar explicitamente os escopos antes de disponibilizar dados a terceiros.

## Consequências, reversão e revisão

A saída central preserva sessões dos produtos. Suspensão exige outro mecanismo de propagação. O sujeito público permite correlação no piloto interno. Decidir sobre identificadores por setor antes de abrir o console. Domínio e sujeito tornam-se caros de migrar assim que houver vínculos reais. Congelar o emissor antes da adesão real e conservar vínculos verificáveis numa migração. Reverter o cliente ao login anterior se o retorno após MFA falhar. Nunca fundir contas apenas por e-mail.
