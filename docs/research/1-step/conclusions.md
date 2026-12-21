# O que elimina uma alternativa

[Escopo](scope.md) · [Fluxos](authentication-flows.md) · [Matriz completa](requirements-matrix.md)

**Conclusão.** A unidade de comparação é o fluxo completo, da tentativa iniciada pelo cliente até uma sessão autorizada localmente. Uma biblioteca pode deixar um controle com o integrador. Nesse caso a fase 2 precisa identificar a interface que permite exercê-lo e a fase 3 precisa testar a composição.

| IDs | Critério para um piloto integrado | O que procurar nas implementações |
| --- | --- | --- |
| REQ-001 a REQ-002 | Cadastro sem equipe e autenticação concluída na transação correta | Ponto de retomada depois da regeneração da sessão e do segundo fator |
| REQ-003 a REQ-007 | Emissor confiável, retorno exato, correlação, S256 e autorização prévia | Quem valida o pedido, controla o consentimento e decide se pode redirecionar |
| REQ-008 a REQ-010 | Troca autenticada, ligada ao pedido e consumida uma vez | Contrato de persistência, expiração, comportamento sob concorrência e reuso |
| REQ-011 a REQ-015 | Identidade verificável e isolada do negócio | Caminho do nonce, validação da audiência, rotação, vínculo local e minimização |
| REQ-016 a REQ-018 | Interação, tempo da autenticação e sessões independentes | Prova recente, retorno sem tela e distinção entre saída do ID e do produto |
| REQ-020 | Licença compatível com a forma de integração | Origem, versão, titulares e obrigações de distribuição |

**Operação real.** REQ-019 e REQ-021 exigem validar suspensão, acesso residual, dependências e conformidade. A abertura a terceiros também ativa a parte externa de REQ-007 e REQ-019. Um teste sintético pode prosseguir com pendências registradas. Uma alternativa incompatível sem adaptação razoável deve sair da seleção. Uma lacuna de evidência deixa a escolha pendente.

**Perguntas para a He4rt.** Qual o limite tolerável para acesso residual por produto? Terceiros poderão correlacionar a mesma identidade entre si? Qual equipe responde por atualizações e rotação de chaves? A medição precede uma promessa de prazo. A proposta do piloto não resolve essas decisões.

## Revisão independente

O revisor rastreou o primeiro login da Academy de REQ-001 a REQ-014. Para a recusa, distinguiu dois efeitos de REQ-004, REQ-005 e REQ-007. URI divergente termina no ID. Recusa em pedido válido retorna `access_denied` e o mesmo `state` quando enviado à URI validada. A revisão corrigiu REQ-012 segundo [Core §15.1](https://openid.net/specs/openid-connect-core-1_0.html#ServerMTI). O perfil escolhido exige suporte a RS256. Exigir sua validação em toda troca direta é uma escolha do piloto. REQ-018 agora identifica explicitamente o dono da sessão central.
