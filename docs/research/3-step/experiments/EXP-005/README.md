# EXP-005 · o adaptador cabe no starter?

[Hipótese](../../hypotheses.md) · [Proveniência e licenças](../../../2-step/repositories.md) · [HOST](../../../2-step/implementations/sycorax.md)

**Resultado de 21/12/2026.** O adaptador PostgreSQL pertence ao conjunto que falha na resolução do starter atual. A troca da feature SQLite pela PostgreSQL em uma cópia do starter removeu o conflito. Nenhuma alteração foi aplicada à aplicação.

## Controle de compilação

Linux x86_64, Rust 1.99.0, Git, Bash, GNU sed, tar, Python 3.11+ e pré-requisitos de compilação do starter. Use a raiz com o mesmo código de aplicação de `8c6790c`. A partir dela rode

```bash
cd docs/research/3-step/experiments
bash EXP-005/workspace.sh "$(git rev-parse --show-toplevel)"
```

O [script](workspace.sh) acrescenta a raiz com feature postgres e panel-app como dependências em cópias temporárias dos manifests experimentais. Começa com o lock do starter e permite resolução, pois este ainda não inclui os candidatos. Usa cargo check --tests e apaga os temporários na saída. O código de saída é o número de falhas, **1** nesta execução. O controle final extrai o commit inteiro em separado e substitui database-sqlite por database-postgres.

| Manifesto e combinação | Resultado |
| --- | --- |
| EXP-002 com HOST e SQLite mantido | FAIL antes da compilação |
| EXP-001 com HOST | PASS |
| EXP-001/alternativa com HOST | PASS |
| EXP-003 com HOST | PASS |
| EXP-002 com HOST somente PostgreSQL | PASS |

O esperado era coexistência inclusive com persistência. No erro, laravel-rust-database 0.4.0 → rusqlite 0.43.0 → libsqlite3-sys 0.40.0 conflita com sqlx 0.8.0 → sqlx-sqlite 0.8.0 → libsqlite3-sys 0.28.0. O [lock isolado do EXP-002](../EXP-002/Cargo.lock) resolve SQLx 0.8.6 e libsqlite3-sys 0.30.1. As duas versões incompatíveis disputam o mesmo [links do Cargo](https://doc.rust-lang.org/cargo/reference/resolver.html#links). Isso afeta a resolução mesmo sem SQLite na árvore ativa do laboratório PostgreSQL.

Esses testes não montam o binário final, não exercitam migrations do starter em PostgreSQL e não dizem se a suíte inteira funciona sem SQLite. Repetir depois de qualquer mudança de driver, adaptador ou feature. Se SQLite precisar coexistir, avaliar outra integração de persistência e repetir [EXP-002](../EXP-002/README.md) do zero.

## Dependências e manutenção

Ainda em experiments, com cargo-audit 0.22.1 e cargo-deny 0.19.2, execute em shell sem interrupção automática nos alertas. Os comandos leem os locks isolados. Os bancos de avisos e caches das ferramentas ficam no perfil local.

```bash
for lab in EXP-001 EXP-001/alternativa EXP-002 EXP-003; do
  (
    cd "$lab" || exit 1
    cargo tree --locked -i rsa@0.9.10
    cargo tree --locked -i chrono
    cargo audit --json
    cargo deny --locked check bans sources
  )
done
(cd EXP-002 && cargo tree --locked -i libsqlite3-sys)
```

RustSec em `068bac9e95e91bee1954a626d600301380d8cbe2`. Para comparar outra execução, registre database.last-commit. Houve alerta impeditivo no audit dos quatro locks. Bans e sources passaram nos quatro com avisos. Esses dois checks não verificam licenças. Fechar o inventário transitivo e os avisos de atribuição do artefato final antes da distribuição.

| Evidência | Interpretação e providência |
| --- | --- |
| [RUSTSEC-2023-0071](https://rustsec.org/advisories/RUSTSEC-2023-0071.html) em rsa 0.9.10, via openidconnect 4.1.0 ou authkestra-engine 0.16.1 | Dependência presente nos dois caminhos. O alerta envolve operações privadas de desencriptação. A bancada usa assinatura RS256. Segurança precisa mapear operações alcançáveis no binário final, revisar atualização ou substituição e documentar o risco residual antes de liberar. |
| [RUSTSEC-2026-0543](https://rustsec.org/advisories/RUSTSEC-2026-0543.html) em chrono 0.4.46 nos quatro locks | Aviso de manutenção. Acompanhar releases das duas árvores e preparar migração. Uma alteração no branch upstream só conta após verificar o pacote adotado. |
| [RUSTSEC-2026-0459](https://rustsec.org/advisories/RUSTSEC-2026-0459.html) em libsqlite3-sys 0.30.1, só EXP-002 | O lock contém a versão. A consulta inversa do build PostgreSQL não encontrou caminho ativo. Conferir target, features e vinculação antes de concluir exposição ou dispensar o alerta. |

As verificações de compilação e comportamento isolado estão em [EXP-001](../EXP-001/README.md), [EXP-002](../EXP-002/README.md) e [EXP-003](../EXP-003/README.md). Não extrapolar para o serviço separado ou o produto.
