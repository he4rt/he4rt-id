# Inventário de fontes e linha de base

[Registro](README.md) · [Requisitos](../1-step/requirements-matrix.md)

Consulta de 21/12/2026. Os números de versão em Rust correspondem aos pacotes públicos da exploração inicial. Conferimos a última entrada do índice de cada crate principal, o manifesto normalizado e o SHA em `.cargo_vcs_info.json`. Na consulta, nenhuma dessas versões constava como retirada. A comparação usa as revisões fixadas. As fichas registram divergências com a linha de desenvolvimento.

| ID | Revisão estudada | Data e plataforma | Recorte |
| --- | --- | --- | --- |
| IMPL-001 | [Authkestra](https://github.com/Authkestra/authkestra/tree/1d5d1c71a720de8001884666f5522ef39d035945), tags authkestra-op-v0.16.1 e authkestra-engine-v0.16.1 | 17/12/2026, edition 2021, Rust mínimo ausente nos manifestos dos pacotes | MIT ou Apache-2.0. Engine com memory e rustls-aws-lc-rs. Avaliar separadamente [store-sqlx](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-store-sqlx/Cargo.toml) com postgres e SQLx 0.8. |
| IMPL-002 | [oxide-auth v0.6.1](https://github.com/197g/oxide-auth/tree/16393da3456f7102fd71a8feb056d1ee3a2ebeaf) e oxide-auth-async 0.2.1, mesmo SHA | 02/06/2024, edition 2018, Rust mínimo ausente nos pacotes | MIT ou Apache-2.0. Máquina OAuth e traits de armazenamento. |
| IMPL-002 | [openidconnect 4.1.0](https://github.com/ramosbugs/openidconnect-rs/tree/e20ddbb01ca68356f2979bc125f5613ab45b4e7e) e [oauth2 5.0.0](https://github.com/ramosbugs/oauth2-rs/tree/f3424b4b2190c83c6d031fdc71eed2351d49e0df) | 31/10/2026 e 21/01/2025. Rust 1.88 e 1.65 | MIT e MIT ou Apache-2.0, respectivamente. Tipos OIDC, assinatura e PKCE. As features HTTP padrão estão desligadas. |
| IMPL-003 | [Hydra v2.3.0](https://github.com/ory/hydra/tree/ee8c339ddada3a42529c0416897abc32bad03bbb) | Commit de 17/01/2025. Go 1.22, toolchain 1.22.5 | Serviço separado. Conferir licença da edição, artefato e atualizações antes de implantar. A tag serve de referência estável de código. |
| HOST | Sycorax `8c6790cf92895c27dca6522e22971f305c22d94a` | 21/12/2026, Rust 1.99, Laravel Rust 0.4.0 | [Manifesto](../../../Cargo.toml), [licença MIT](../../../LICENSE.md). A branch de pesquisa acrescenta documentação e ensaios isolados. |

Com `cargo metadata --locked --offline --format-version 1 --filter-platform x86_64-unknown-linux-gnu` nos manifestos preliminares, contei 241 pacotes para o ensaio inicial do Authkestra e 175 para a composição. Incluem o laboratório e suas dependências de teste. A contagem varia por plataforma e feature. Não mede qualidade, superfície efetivamente executada nem esforço de manutenção. `cargo tree -i rsa@0.9.10` mostrou caminhos distintos por authkestra-engine e openidconnect. O perfil com banco precisa de nova resolução.

## Referências secundárias e exclusões

- [rust-oidc-provider e9090ee](https://github.com/bruno-ortiz/rust-oidc-provider/blob/e9090ee078653d4f17385002857e4d2ba86dc63c/README.md) declara desenvolvimento interrompido e aprovação parcial nos testes que o autor executou. Estudar [complete_login e confirm_consent](https://github.com/bruno-ortiz/rust-oidc-provider/blob/e9090ee078653d4f17385002857e4d2ba86dc63c/core/src/services/interaction.rs). Evitar trazer a camada administrativa e a manutenção de um servidor incompleto.
- [NazoAuth 0.4.1](https://github.com/nazozero/NazoAuth/blob/a5e84c5618023f470bb5380530626a5f174061b3/Cargo.toml) exige Rust 1.100.0. Estudar a [separação de estado temporário](https://github.com/nazozero/NazoAuth/blob/a5e84c5618023f470bb5380530626a5f174061b3/crates/authorization-server/src/ports/transient_state.rs). AGPL-3.0-or-later e [termos alternativos](https://github.com/nazozero/NazoAuth/blob/a5e84c5618023f470bb5380530626a5f174061b3/COMMERCIAL-LICENSE.md) precisam de análise antes de distribuir trechos no projeto MIT. A [certificação](https://openid.net/certification/certified-openid-connect-implementations-2/) de outra versão não se transfere para a composição.
- [Rauthy 0.38.4](https://github.com/sebadob/rauthy/tree/4badadbce76043b12dd2ca658af7009242af4fb2), Apache-2.0. Resolve também administração e armazenamento de identidades. O piloto preserva essa função em accounts. Reavaliar se mudar o dono da conta. A integração consumidora sozinha não transforma o Sycorax em emissor.

## Procedência e manutenção

As versões e licenças acima descrevem o componente principal. Antes de uma distribuição, gerar inventário transitivo por target, preservar titulares, avisos, licenças e condições de redistribuição aplicáveis. Conferir [MIT](https://opensource.org/license/mit) e [Apache 2.0 §4](https://www.apache.org/licenses/LICENSE-2.0#redistribution). Registrar alterações e NOTICE quando exigido. A equipe que escolher um fork assume a sincronização das correções. A preferência inicial é dependência publicada, adaptador local e correções upstream. Não há decisão de incorporar fonte de terceiros.
