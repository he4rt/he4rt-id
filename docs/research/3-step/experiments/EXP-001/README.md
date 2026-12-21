# EXP-001 · reexecução das APIs públicas

[Hipóteses](../../hypotheses.md) · [Composição](../../../2-step/implementations/composition.md) · [OP embarcado](../../../2-step/implementations/authkestra.md)

Os dois laboratórios preliminares foram inspecionados e trazidos para diretórios Cargo independentes com seus lockfiles. Adicionamos `[workspace]` para isolar a resolução e verificações de atributos aninhados ao script Node. Os READMEs da pesquisa são suficientes para reproduzir as provas sem o ZIP original.

No Linux x86_64 com Rust/Cargo 1.99.0, Node 26.13.1 e OpenSSL 4.1.1, execute neste diretório. Os comandos usam chaves geradas em memória. Os identificadores e valores fixos representam apenas dados de teste.

```bash
for manifest in Cargo.toml alternativa/Cargo.toml; do
  cargo test --manifest-path "$manifest" --locked
  cargo clippy --manifest-path "$manifest" --locked --tests -- -D warnings
done
```

| Prova em 21/12/2026 | Resultado | Limite |
| --- | --- | --- |
| [PKCE e troca sintética](tests/contrato.rs) | Dois testes passaram. S256 obrigatório e provas negativas. A máquina de estados chega a Issue, conserva o nonce e permite construir uma resposta tipada sem fork. | A aplicação injeta o cliente autenticado, a concessão e o access token fictício. Não exercita persistência. |
| [Handlers do Authkestra](alternativa/tests/fluxo.rs) | Um teste passou. URI divergente gera erro direto. Método plain e escopo excedente falham sem código. Com o mesmo código, duas tarefas retornam uma emissão e um invalid_grant. | Cliente confidencial em memória, uma instância. |
| [Verificador externo](tests/conferir.mjs) | Nos dois caminhos, Node validou assinatura com a chave pública, algoritmo, emissão, audiência, prazo, nonce e sujeito. Não encontrou o e-mail sintético nem valores de roles ou permissões nos campos observados. | Ausência na amostra não assegura filtragem de qualquer chave customizada. Fornecer uma identidade mínima ao motor. |

Clippy passou nas duas árvores. Executar os testes usa o diretório Cargo padrão local, excluído pelo Git. `cargo clean` em cada raiz remove os respectivos artefatos. Para evitar caches prévios defina CARGO_HOME e CARGO_TARGET_DIR em diretórios temporários vazios.
