# Resultados por hipótese

> O [EXP-008](experiments/EXP-008/README.md) acompanha a implementação posterior à pesquisa e relaciona a evidência atual aos 21 requisitos.

> **Evidência posterior à fase 3.** O [EXP-007](experiments/EXP-007/README.md) integra IMPL-001 e HOST para a primeira entrega. O relatório cobre REQ-001–015 no recorte de um cliente. A matriz abaixo preserva os resultados originais.

[Protocolo anterior aos testes](hypotheses.md) · [Critérios de aceite](../1-step/requirements-matrix.md) · [Versões e SHA](../2-step/repositories.md) · [Conclusões](conclusions.md)

Execuções locais em Linux x86_64, Rust 1.99, 21/12/2026. Cada linha delimita a afirmação testada. Os números nas colunas REQ e IMPL usam os prefixos da pesquisa.

| EXP | REQ e IMPL | Ambiente e versão | Esperado | Observado e evidência | Conclusão | Impacto da lacuna |
| --- | --- | --- | --- | --- | --- | --- |
| [001](experiments/EXP-001/README.md) | 006, 011–012, 014 · 002 | oxide-auth 0.6.1 + openidconnect 4.1.0 | Preservar nonce com S256 via APIs públicas | Dois testes e verificação externa passaram com concessão sintética | Confirmado no contrato | Falta todo o caminho persistente antes da escolha |
| [001](experiments/EXP-001/README.md) | 004, 006–012, 014 · 001 | Authkestra 0.16.1 em memória | Recusar URI, plain e escopo incompatíveis, emitir uma vez | Um teste com duas tarefas e validação em Node passou | Confirmado nos handlers testados | Falta autorização de negócio pelo painel |
| [002](experiments/EXP-002/README.md) | 006, 008–011 · 001 | SQLx 0.8.6, PostgreSQL 17.12 | Uma emissão por código e persistência da recusa | 5/5 disputas com sucesso único, recusa após reinício, erro de verifier ou URI consome código, senha errada preserva, expirado falha | Confirmado no adaptador | Repetir com dois client_id válidos e store final antes do piloto |
| [002](experiments/EXP-002/README.md) | 010, 019 · 001 | Mesmo banco | Medir revogação após reuso | UserInfo aceitou o token anterior inclusive após reinício | Revogação imediata refutada | Definir resposta e testar antes de operação real |
| [003](experiments/EXP-003/host/README.md) | 001–002 · HOST | Sycorax 8c6790c | Cadastro e retorno após MFA sem equipe | 33 testes passam com fluxo atual, que direciona a equipes | Reuso direto refutado | Mudar retomada antes de validar qualquer opção |
| [003](experiments/EXP-003/README.md) | 001–008, 011–012, 014–018 · 001 | Chromium 159 e openid-client 6.9.1 | Dois RPs, recusa e isolamento com MFA real | SSO, roles locais, duas abas e recusas passaram. Provas de conta e decisão simuladas | Inconclusivo no produto | Bloqueia piloto integrado |
| [004](experiments/EXP-004/README.md) | 012–015 · 001 | Duas réplicas 0.16.1 | Aceitar chaves sobrepostas | Dois ID tokens verificáveis. UserInfo diverge entre réplicas | Continuidade refutada | Rever validação interna antes da escolha |
| [004](experiments/EXP-004/README.md) | 016–019 · 001 | Mesmo motor, controle de TTL 5 s | Reautenticar e medir suspensão | Interação solicitada, primeira recusa entre 4,842 e 5,653 s nas amostras | Inconclusivo | Falta completar reautenticação no piloto e medir suspensão real antes de operação |
| [005](experiments/EXP-005/README.md) | 020–021 · 001 e 002 | HOST + panel-app | Resolver com o starter | Ambos em memória compilam. Adaptador SQLx falha com SQLite, passa no controle só PostgreSQL | Coexistência refutada | Decidir persistência antes de promover 001 |
| [005](experiments/EXP-005/README.md) | 020–021 · 001 e 002 | Quatro locks, RustSec fixado no relatório | Rastrear dependências | Audit acusa rsa e alerta chrono. SQLite adicional no lock 002. Bans e sources passam | Rastreio confirmado, liberação inconclusiva | Fechar licenças para piloto, manutenção para operação |
| [006](experiments/EXP-006/README.md) | 003, 013, 021 · 001 | Config OP, runner bddc277 | Validar Discovery e JWKS | Um módulo passou, três verificações condicionais omitidas | Confirmado na fixture ajustada | Repetir no servidor integrado |
| [006](experiments/EXP-006/basic.md) | 003–018, 021 · 001 | Basic OP, mesma revisão | Executar perfil contra OP completo | Faltam interação real e perfil equivalente. Quatro controles locais confirmam divergências | Inconclusivo | Sem afirmação de conformidade ou liberação real |

**Sem cobertura equivalente.** IMPL-003 ficou na [inspeção de código](../2-step/implementations/hydra.md). IMPL-002 não passou pelos ensaios 002–004 e 006. Nenhum candidato demonstrou cadastro de terceiros, recuperação após perda de resposta ou revogação distribuída.
