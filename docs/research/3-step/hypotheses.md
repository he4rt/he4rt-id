# Protocolo experimental

[Requisitos](../1-step/requirements-matrix.md) · [Opções e evidência estática](../2-step/reuse-matrix.md) · [Ordem de investigação](../2-step/conclusions.md)

Critérios fixados antes das novas execuções. IMPL-001 é o candidato à primeira integração. IMPL-002 é o controle para verificar o quanto as primitivas já permitem. IMPL-003 é a contingência em serviço separado. Uma opção sem o mesmo ensaio fica sem resultado, sem herdar a nota de outra. Estes testes usam somente identidades fictícias.

| Ensaio | REQ | IMPL | Resultado esperado | Falha e consequência |
| --- | --- | --- | --- | --- |
| EXP-001 · Contratos | 004–012, 014 | 001 e 002 | Reproduzir os três testes, preservar nonce, confirmar assinatura fora do Rust e verificar minimização inclusive em objetos internos. | Acesso obrigatório a API privada ou exposição de atributos exige rever a composição da identidade. |
| EXP-002 · PostgreSQL | 006, 008–011 | 001 | Dois processos com o mesmo store e código. Um sucesso e um invalid_grant. Repetir após reinício sem nova emissão. | Mais de uma emissão impede adoção. Falha de integração do store exige outro adaptador. |
| EXP-003 · Navegador | 001–008, 011–012, 014–018 | 001 + HOST | Dois clientes via Discovery e JWKS, login sem equipe, MFA por tentativa, SSO, consentimento e roles locais independentes. Rejeitar URI, escopo, audiência, prazo e verificador inválidos. | Não confirmar o piloto se depender de autenticação simulada ou não isolar clientes. |
| EXP-004 · Rotação e sessões | 012–015, 018–019 | 001 | Chaves antiga e nova válidas na sobreposição para RPs e access tokens vigentes em UserInfo. Validar em réplicas. Medir o tempo após retirada de acesso. | Rejeição prematura exige adaptação ou política de reautenticação. Acesso sem limite bloqueia operação. |
| EXP-005 · Dependências | 020–021 | 001 e 002 | Compilar com HOST, identificar caminhos de dependência, obrigações e avisos. Testar novamente com o adaptador. | Incompatibilidade, aviso sem tratamento ou licença não resolvida impede a liberação aplicável. |
| EXP-006 · Conformidade | 003–018, 021 | 001 | Config OP e Basic OP locais com perfis e clientes compatíveis. Avaliar todos os resultados da suíte, inclusive revisões e itens pulados. | Ausência de execução ou falha impede afirmar conformidade. |

A mesma exigência vale se outro motor for promovido. Registrar versões e cenários em cada experimento. Diferenciar falha observada, hipótese não exercitada e limitação do ambiente. Manter rastreabilidade de cada correção e retestar o caso afetado.
