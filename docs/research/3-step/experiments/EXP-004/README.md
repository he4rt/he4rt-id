# EXP-004 · rotação e prazo residual

[Hipótese](../../hypotheses.md) · [IMPL-001](../../../2-step/implementations/authkestra.md) · [REQ-012 a REQ-019](../../../1-step/requirements-matrix.md)

**Continuidade refutada na configuração ensaiada.** Publicar duas chaves no JWKS manteve as assinaturas verificáveis nos clientes. Cada réplica de UserInfo aceitou apenas o access token correspondente à sua chave ativa.

## Como repetir

Ambiente e limpeza do [EXP-003](../EXP-003/README.md), sem npm, navegador ou starter. Execute em sequência com a porta 19443 livre.

```bash
cd docs/research/3-step/experiments/EXP-003
env -u CARGO_TARGET_DIR bash run.sh rotation
env -u CARGO_TARGET_DIR bash run.sh residual
```

O [ensaio](rotation.mjs) usa Discovery, token e JWKS por HTTPS. Envia autorização e UserInfo diretamente a dois [processos Rust](../EXP-003/src/main.rs) via pipes. Ambos usam authkestra-op 0.16.1 e os mesmos arquivos temporários de chave. Cada processo tem seu próprio TokenManager. Antes da emissão normal, prompt=login e max_age=0, enviados separadamente, exigiram interação. Falta verificar a retomada depois da nova prova e auth_time no RP.

## Duas réplicas em 21/12/2026

As duas assinaturas RS256 dos ID tokens foram verificadas com os respectivos kid, emissor, sujeito, audiência e prazo. A tabela mostra o resultado esperado e observado para **access tokens** de 300 segundos ainda vigentes.

| Momento | Esperado por réplica | UserInfo A | UserInfo B |
| --- | --- | --- | --- |
| Antes de girar A | Antigo aceito | Aceito | Aceito |
| A atualizada, B anterior | Ambos aceitos | Só novo | Só antigo |
| Ambas atualizadas | Ambos aceitos | Só novo | Só novo |

Saída zero confirma a coleta. Leia a linha de continuidade. A revisão reexecutou os dois modos em ambientes Cargo vazios e confirmou a mesma divergência. Exigir validação consistente de chaves vigentes nas réplicas antes do piloto. Repetir com pré-publicação, cache real, retirada da chave antiga e rollback. A bancada não mede propagação de cache ou custódia das chaves.

## Controle com expiração curta

O modo residual impede nova emissão numa variável do controlador e consulta o UserInfo a cada 200 ms, com TTL de 5 s e tolerância de relógio zero. Tempo contado após a emissão. A precisão em segundos e o intervalo de sondagem afetam a medição.

| Execução | Último aceite A/B em ms | Primeira recusa A/B em ms |
| --- | --- | --- |
| Inicial | 5254 / 5254 | 5456 / 5456 |
| Revisão independente | 5451 / 5452 | 5653 / 5653 |
| Repetição final | 4640 / 4641 | 4842 / 4842 |

As duas réplicas continuaram atendendo durante parte do prazo. O ensaio mede expiração após suspensão simulada no emissor. Revogação distribuída, suspensão de conta real, encerramento de sessões e prazo operacional seguem sem demonstração. Confrontar com o [reuso do código no PostgreSQL](../EXP-002/README.md).
