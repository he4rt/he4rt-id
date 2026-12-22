# Dependências do gateway, emissor e UserInfo

## Revisão de 22/12/2026

O piloto atual fixa os pacotes Authkestra em 0.16.3. No build Linux x86_64, a árvore de dependências normais e de compilação inclui `rsa 0.10.0`. A [CI](../../.github/workflows/ci.yml) falha se encontrar `rsa 0.9.x`, `sqlx-mysql`, `sqlx-sqlite` ou `libsqlite3-sys` nessa árvore. O importador de instalações antigas usa o executável externo `sqlite3`.

O `cargo audit` do emissor continua apontando [RUSTSEC-2023-0071](https://rustsec.org/advisories/RUSTSEC-2023-0071.html) e [RUSTSEC-2026-0459](https://rustsec.org/advisories/RUSTSEC-2026-0459.html). O lock inclui `rsa 0.9.10` e `libsqlite3-sys 0.30.1` pelas opções de drivers do SQLx 0.8.6. Ambos ficam fora da árvore ativa verificada. O workspace principal teve zero vulnerabilidades reportadas. Os dois receberam o aviso de manutenção do `chrono`. Os avisos permanecem visíveis. Reavalie antes de alterar features, plataforma ou perfil de distribuição.

Execute na raiz para reproduzir a distinção entre o lock completo e a árvore ativa.

```bash
cargo audit
cd apps/issuer
cargo tree --locked -e normal,build --prefix none | sort -u | grep -E '^(authkestra-|rsa |sqlx-|libsqlite3-sys )'
cargo audit
```

A revisão cobre a execução local. A validação de licenças e os avisos para distribuição precisam ser atualizados para os três binários. A análise abaixo corresponde à [versão anterior](https://github.com/he4rt/he4rt-id/tree/86feb78f8c69f7a02292200d882356f99c8a35d6/apps/issuer).

## Histórico de 21/12/2026

**Revisão de 21/12/2026. Recomendo manter o uso restrito ao ambiente local.** O build contém `rsa 0.9.10` com alerta de segurança em aberto. O outro alerta de vulnerabilidade corresponde ao SQLite, ausente dos artefatos examinados. A análise de licenças passou com uma lista experimental de permissões. Falta preparar os avisos de distribuição.

Esta revisão cobre os dois binários privados do [workspace do emissor](Cargo.toml), conforme o [plano de implementação](../../docs/research/4-step/implementation-plan.md) e a separação de dependências do [EXP-005](../../docs/research/3-step/experiments/EXP-005/README.md). Não cobre as aplicações Node, o starter, a imagem do sistema operacional ou outros perfis de compilação.

### Evidência de compilação

Usamos Rust e Cargo 1.99.0, perfil `dev`, target nativo `x86_64-unknown-linux-gnu` e features padrão do pacote local. O SHA-256 do [Cargo.lock](Cargo.lock) permaneceu `e5ba831d04fca16c1e30912a63674afa6efc9e18a0a8566f58f6b26f34436ac0`.

| Observação | Quantidade | Interpretação |
| --- | ---: | --- |
| Pacotes no lock, segundo cargo-audit | 355 | Inclui opções e plataformas fora deste build. |
| Pacotes em cargo metadata para Linux x86_64 | 286 | Inclui 18 pacotes sem artefato neste build. |
| IDs únicos em eventos compiler-artifact | 268 | Crate local e 267 pacotes de crates.io. Inclui macros e scripts de build. A contagem agrupa os dois binários. |

O Cargo unifica features pedidas por dependências diferentes. A tabela mostra as relevantes observadas nos artefatos, inclusive algumas que o manifesto local não pede diretamente.

| Pacote | Features observadas |
| --- | --- |
| authkestra-engine 0.16.1 | default, memory, rustls-aws-lc-rs |
| authkestra-op e authkestra-resource 0.16.1 | default, rustls-aws-lc-rs |
| authkestra-store-sqlx 0.16.1 | default, postgres, rustls-aws-lc-rs |
| sqlx 0.8.6 | default, any, postgres, chrono, macros, migrate, json, runtime-tokio, tls-rustls-aws-lc-rs |
| jsonwebtoken 12.0.0 | default, rust_crypto, use_pem |
| reqwest 0.13.5 | rustls, json, http2 |

### Segurança e manutenção

`cargo audit --json` com cargo-audit 0.22.1 retornou código 1. A base RustSec tinha 1.673 avisos na revisão `068bac9e95e91bee1954a626d600301380d8cbe2`. Houve dois alertas de vulnerabilidade e um de manutenção.

| Aviso | Alcance observado e decisão recomendada |
| --- | --- |
| [RUSTSEC-2023-0071](https://rustsec.org/advisories/RUSTSEC-2023-0071.html) | `authkestra-engine 0.16.1` traz `rsa 0.9.10`. A presença simultânea de `rsa 0.10.0` via `jsonwebtoken` mantém a versão antiga ativa. O [emissor](src/bin/issuer.rs) usa assinatura RS256 e o [UserInfo](src/bin/userinfo.rs) verifica tokens. A interface privada não oferece operação de decifragem RSA. Essa observação sozinha é insuficiente para descartar exposição transitiva. Antes da produção, buscar uma versão compatível do motor que remova a dependência afetada ou use `rsa >=0.10.0`, conferir a árvore e repetir a auditoria e os testes. |
| [RUSTSEC-2026-0459](https://rustsec.org/advisories/RUSTSEC-2026-0459.html) | `libsqlite3-sys 0.30.1` consta no lock e nos metadados filtrados. A árvore inversa ficou vazia. Nenhum artefato de `libsqlite3-sys`, `sqlx-sqlite` ou `sqlx-mysql` foi compilado. Também não apareceu SQLite dinâmico em `ldd`. O adaptador usa PostgreSQL. Repetir a verificação na entrega real e exigir uma versão corrigida (`>=0.39.0`) se SQLite for ativado. A evidência local não justifica ignorar o aviso globalmente. |
| [RUSTSEC-2026-0543](https://rustsec.org/advisories/RUSTSEC-2026-0543.html) | Aviso de manutenção de `chrono 0.4.46`, usado por Authkestra e `sqlx-core 0.8.6`. A base consultada não indica versão corrigida. Acompanhar a migração dos dois projetos e conferir os testes de expiração, relógio e `auth_time` após atualizar. |

### Licenças e origens

Com cargo-deny 0.19.2, `check bans sources` passou e alertou sobre 21 nomes com versões duplicadas. Sem uma política local de permissões, `check licenses` rejeitou os 268 pacotes por padrão, com código 4. A execução com a lista experimental abaixo passou com código 0, sem exceções por pacote. A crate local declara MIT, conforme a [licença da raiz](../../LICENSE.md). Os resultados não substituem a revisão da redistribuição.

Dos 267 pacotes externos, 262 continham arquivos com prefixo `LICEN` na raiz do pacote. Os cinco restantes eram `authkestra-crypto-util`, `authkestra-engine`, `authkestra-op`, `authkestra-resource` e `authkestra-store-sqlx`, todos 0.16.1 com expressão `MIT OR Apache-2.0`. O `.cargo_vcs_info.json` de cada pacote apontou para a mesma revisão `1d5d1c71a720de8001884666f5522ef39d035945`. Os textos [MIT](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/LICENSE-MIT) e [Apache 2.0](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/LICENSE-APACHE) estão no repositório nessa revisão. Recomendo escolher MIT para esses cinco pacotes e distribuir o texto completo com o aviso `Copyright (c) 2026 authkestra contributors`.

Antes de distribuir, registrar a opção escolhida nas expressões `OR` e cumprir os termos cumulativos das expressões `AND`, conforme a [especificação SPDX](https://spdx.github.io/spdx-spec/v2.3/SPDX-license-expressions/). Revisar especialmente `aws-lc-rs`, `aws-lc-sys`, `encoding_rs`, `unicode-ident`, `unicode-normalization` e `unicode-properties`. Conferir os componentes nativos incorporados e incluir os textos, atribuições e avisos aplicáveis, inclusive os previstos na [MIT](https://opensource.org/license/mit) e na [seção 4 da Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0#redistribution).

### Reprodução

Executar em Bash nesta pasta, na plataforma indicada. O primeiro teste de licenças e a auditoria retornaram erro nesta revisão. A segunda configuração de licenças só vale durante o comando.

```bash
sha256sum Cargo.lock
cargo audit --json
target=x86_64-unknown-linux-gnu
cargo deny --locked --target "$target" check bans sources
cargo deny --locked --target "$target" list --format tsv
cargo deny --locked --target "$target" check licenses
cargo deny --locked --target "$target" check licenses -c <(printf '%s\n' \
  '[licenses]' 'allow=["MIT","Apache-2.0","BSD-3-Clause","ISC","Unicode-3.0","CDLA-Permissive-2.0","Zlib"]')
for package in rsa@0.9.10 rsa@0.10.0 libsqlite3-sys chrono; do
  cargo tree --locked -i "$package"
done
```

Para separar pacotes resolvidos de artefatos usados, o trecho a seguir agrega as features por ID do Cargo.

```bash
python3 - <<'PY'
import json, subprocess
from collections import defaultdict

meta = json.loads(subprocess.check_output(
    "cargo metadata --locked --format-version 1 --filter-platform x86_64-unknown-linux-gnu".split()))
build = subprocess.check_output("cargo build --locked --bins --message-format=json".split())
features = defaultdict(set)
for event in map(json.loads, build.splitlines()):
    if event["reason"] == "compiler-artifact":
        features[event["package_id"]].update(event["features"])
print(len(meta["packages"]), len(features))
for p in meta["packages"]:
    if p["id"] in features:
        print(p["name"], p["version"], p["license"], p["source"], sorted(features[p["id"]]))
PY
ldd target/debug/{issuer,userinfo}
```

Para liberar uma versão, repetir a coleta com o target, perfil `release` e features da entrega, guardar o inventário de componentes e licenças junto aos binários, resolver o alerta de RSA e reavaliar os demais avisos com a base atualizada. Executar novamente `cargo test --locked` e o [fluxo integrado](tests/flow.mjs) com PostgreSQL e JWKS HTTPS.
