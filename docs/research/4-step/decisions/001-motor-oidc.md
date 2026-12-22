# ADR-001 · qual motor testar na próxima integração?

> **Atualização do [EXP-007](../../3-step/experiments/EXP-007/README.md).** A prova passou com authkestra-resource, JWKS público e um recurso próprio restrito a openid. Não foi necessário fork. O ensaio manteve o motor em processos auxiliares. Antes da escolha, reavaliar a integração definitiva, a compatibilidade do Basic e a segunda aplicação.

**Estado após o [EXP-008](../../3-step/experiments/EXP-008/README.md)** — Authkestra 0.16.1 em workspace próprio para uso local. Seleção definitiva pendente da revisão de segurança e operação.

## Problema e evidência

Precisamos conservar o controle da conta e garantir no máximo uma troca bem-sucedida por código mesmo em duas instâncias. [REQ-002, 008–010, 013, 015 e 020–021](../../1-step/requirements-matrix.md) exigem reavaliar o conjunto ao mudar persistência ou chaves.

[IMPL-001](../../2-step/implementations/authkestra.md) oferece handlers e um adaptador publicado. O [UPDATE condicional](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-store-sqlx/src/lib.rs#L1076) explica por que a disputa do [EXP-002](../../3-step/experiments/EXP-002/README.md) teve um vencedor por rodada. O [EXP-005](../../3-step/experiments/EXP-005/README.md) eliminou a instalação direta com SQLite. O [EXP-004](../../3-step/experiments/EXP-004/README.md) revelou perda de continuidade no recurso.

## Recomendação e alternativas

Testar authkestra-op e store-sqlx 0.16.1 como dependências em um derivado descartável somente PostgreSQL. Conservar os controles de uso único e rotação como condições de parada. Antes do MFA, verificar se uma integração via APIs públicas consegue manter a continuidade em UserInfo sem concentrar as chaves privadas no recurso. Se passar, combinar a prova com o cadastro e o MFA.

O [Hydra](../../2-step/implementations/hydra.md) é a alternativa se precisarmos assumir persistência e validação próprias. Exige operar outro serviço e conciliar sessões. A [composição](../../2-step/implementations/composition.md) atende à preferência Rust quando se aceita manter a orquestração do OP. Só a prova sintética de contrato está disponível. A [matriz](../decision-matrix.md) mantém ambas pendentes.

## Consequências e revisão

O derivado perde o caminho SQLite. Testar migrations e fluxos do host em PostgreSQL antes de ampliar a integração. Se preservar SQLite for requisito, se depender de API privada ou se a rotação exigir um fork, interromper essa combinação e executar controles equivalentes no Hydra. Considerar um store nativo somente com orçamento de manutenção e nova prova de concorrência.

Separar vínculo do sujeito e cadastro de clientes dos identificadores do motor para permitir saída. Descartar chaves, dados e ambiente sintéticos ao encerrar o ensaio. Uma migração futura exige preservar emissor e sujeitos, invalidar códigos pendentes e respeitar concessões retiradas.
